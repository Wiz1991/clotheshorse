// The whole state is fetched once and again whenever the server says it changed, so phone, laptop and tablet always agree.
import {
  createContext,
  type ReactNode,
  type RefObject,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import type { Changed, Item, State } from '../../../shared/types.ts';
import { ServerDown } from '../components/ServerDown.tsx';
import { type ApiFail, api, whose } from './api.ts';
import { applyChange, applyChanges, isEveryday, type Method } from './offline/everyday-changes.ts';
import { keepPictures } from './offline/keep-pictures.ts';
import { readKeptAnswer } from './offline/kept-answer.ts';
import {
  addToOutbox,
  createKey,
  dropFromOutbox,
  hasUnsent,
  isUnreachable,
  keepSending,
  listSentKeys,
  listWaiting,
  SHORT_WAIT,
  sendChange,
  takeBack,
  type WaitingChange,
  watchOutbox,
} from './offline/outbox.ts';

const MINUTE = 60_000;
const RECONNECT_AFTER = 4000;
/** How often it looks for the server while there is no connection. */
const LOOK_AGAIN_AFTER = 8000;
/** Out of reach, a VPN that is off for example, a request would hang for minutes. After this long it is worth finding out. */
const SLOW_AFTER = 4000;
/** The undo of a change the server does not have yet. */
const LOCAL = 'local:';

interface Toast {
  text: string;
  undo?: string;
  bad?: boolean;
  /** Another one each time, so that the same text twice is said twice. */
  n: number;
}

interface Dresser {
  s: State;
  byId: (id: string) => Item | undefined;
  offline: boolean;
  /** How many changes wait for a connection. */
  waiting: number;
  /** Send a change, show `text` with Undo, refresh. Errors are shown for you; resolves to undefined when it failed. Without a connection an everyday change is kept and sent later. */
  act: <T = unknown>(
    method: Method,
    url: string,
    body?: unknown,
    text?: string,
  ) => Promise<Changed<T> | undefined>;
  say: (text: string, options?: { undo?: string; bad?: boolean }) => void;
  toast: Toast | null;
  dismiss: () => void;
  undo: () => void;
  refresh: () => Promise<void>;
}

const DresserContext = createContext<Dresser | null>(null);

export function useApp() {
  const dresser = useContext(DresserContext);
  if (!dresser) {
    throw new Error('useApp outside AppProvider');
  }
  return dresser;
}

function isOfSomebodyElse(state: State) {
  return !!state.who && !!whose() && state.who !== whose();
}

/** The state as the server last gave it, and how to ask for it again. */
function useServerState() {
  const [state, setState] = useState<State | null>(null);
  const [isOffline, setIsOffline] = useState(false);
  const [problem, setProblem] = useState('');
  const revision = useRef(-1);
  /** Whether the last question to the server got no answer. */
  const isAway = useRef(false);

  /** The last known state, until the server has answered. */
  const showKept = async () => {
    const kept = await readKeptAnswer<State>('/api/state');
    if (kept && !isOfSomebodyElse(kept) && revision.current < 0) {
      setState(current => current ?? { ...kept, outfits: kept.outfits ?? [], now: Date.now() });
    }
  };
  const load = async () => {
    const sentKeys = listSentKeys();
    try {
      const next = await api<State>('GET', '/api/state');
      if (isOfSomebodyElse(next)) {
        // somebody else now: nothing on this page is theirs
        dispatchEvent(new CustomEvent('dresser:who', { detail: next }));
        return false;
      }
      revision.current = next.rev;
      // what was kept from before the update, for when there is no connection, has no outfits
      setState({ ...next, outfits: next.outfits ?? [] });
      isAway.current = !!next.stale;
      setIsOffline(isAway.current);
      setProblem('');
      if (!next.stale) {
        dropFromOutbox(sentKeys);
      }
    } catch (error) {
      const { code, message } = error as ApiFail;
      if (code !== 'signed_out') {
        isAway.current = true;
        setIsOffline(true);
        setProblem(message);
      }
    }
    return true;
  };

  /** One request at a time. Whoever asks during one gets another after it, which holds their change. */
  const running = useRef<Promise<void> | null>(null);
  const isAskedAgain = useRef(false);
  const refresh = useCallback(async () => {
    if (running.current) {
      isAskedAgain.current = true;
      return running.current;
    }
    const loadUntilCurrent = async () => {
      let isOurs = true;
      do {
        isAskedAgain.current = false;
        isOurs = await load();
      } while (isOurs && isAskedAgain.current);
    };
    running.current = loadUntilCurrent();
    await running.current;
    running.current = null;
  }, []);
  useEffect(() => {
    showKept();
  }, []);
  return { state, isOffline, setIsOffline, isAway, problem, revision, refresh };
}

/** What waits for a connection, and sending it once there is one. */
function useOutbox(isOffline: boolean, refresh: () => Promise<void>, say: Dresser['say']) {
  const [waiting, setWaiting] = useState(listWaiting);
  useEffect(() => watchOutbox(setWaiting), []);
  const unsentCount = waiting.filter(change => !change.isSent).length;
  const isReady = !isOffline && unsentCount > 0;
  // also with every new one: it goes at once, and so does what got stuck before it
  useEffect(() => {
    if (!isReady) {
      return;
    }
    const tell = ({ text, isUndo }: WaitingChange) => {
      const saved = text ? `Not saved: ${text}` : 'Not saved';
      say(isUndo ? 'Could not undo' : saved, { bad: true });
    };
    return keepSending(tell, refresh);
  }, [isReady, unsentCount, refresh, say]);
  return { waiting, unsentCount };
}

interface ServerEvents {
  refresh: () => Promise<void>;
  /** Of the state on the screen. */
  revision: RefObject<number>;
  setIsOffline: (isOffline: boolean) => void;
}

/** Listens to the server, which says the number of its latest state. */
function listenToServer({ refresh, revision, setIsOffline }: ServerEvents) {
  let source: EventSource | null = null;
  let timer = 0;
  let isHeard = false;
  const open = () => {
    source = new EventSource('/api/events');
    source.onmessage = ({ data }) => {
      isHeard = true;
      setIsOffline(false);
      if (Number(data) !== revision.current) {
        refresh();
      }
    };
    source.onerror = () => {
      isHeard = false;
      setIsOffline(true);
      if (source?.readyState === EventSource.CLOSED) {
        source.close();
        // turned away: signed out, or the server is starting
        refresh();
        timer = window.setTimeout(open, RECONNECT_AFTER);
      }
    };
  };
  const stop = () => {
    source?.close();
    clearTimeout(timer);
  };
  open();
  return {
    stop,
    /** The connection is gone, although the browser may not have noticed. */
    lose: () => {
      isHeard = false;
    },
    /** There is a server again. */
    resume: () => {
      if (!isHeard) {
        stop();
        open();
      }
    },
  };
}

/** Keeps the state current: when the server says so, every minute, and when somebody comes back to the page. */
function useServerEvents({ refresh, revision, setIsOffline }: ServerEvents, isOffline: boolean) {
  const listening = useRef<ReturnType<typeof listenToServer> | null>(null);
  const wasOffline = useRef(false);
  const refreshIfSeen = useCallback(() => {
    if (!document.hidden) {
      refresh();
    }
  }, [refresh]);
  useEffect(() => {
    refresh();
    listening.current = listenToServer({ refresh, revision, setIsOffline });
    document.addEventListener('visibilitychange', refreshIfSeen);
    window.addEventListener('online', refreshIfSeen);
    window.addEventListener('dresser:fresh', refresh);
    return () => {
      listening.current?.stop();
      document.removeEventListener('visibilitychange', refreshIfSeen);
      window.removeEventListener('online', refreshIfSeen);
      window.removeEventListener('dresser:fresh', refresh);
    };
  }, [refresh]);
  useEffect(() => {
    if (isOffline) {
      listening.current?.lose();
    } else if (wasOffline.current) {
      listening.current?.resume();
    }
    wasOffline.current = isOffline;
    const timer = setInterval(refreshIfSeen, isOffline ? LOOK_AGAIN_AFTER : MINUTE);
    return () => clearInterval(timer);
  }, [isOffline, refreshIfSeen]);
}

function chooseDuration({ undo, bad }: Toast) {
  if (undo) {
    return 9000;
  }
  return bad ? 7000 : 4000;
}

/** One line at a time, which goes away by itself. */
function useToast() {
  const [toast, setToast] = useState<Toast | null>(null);
  useEffect(() => {
    if (!toast) {
      return;
    }
    const timer = setTimeout(() => setToast(null), chooseDuration(toast));
    return () => clearTimeout(timer);
  }, [toast]);
  const say = useCallback<Dresser['say']>(
    (text, options) => setToast({ text, ...options, n: Date.now() }),
    [],
  );
  const dismiss = useCallback(() => setToast(null), []);
  return { toast, say, dismiss };
}

interface AppProviderProps {
  children: ReactNode;
  /** Shown until the first state is there. */
  loading: ReactNode;
}

export function AppProvider({ children, loading }: AppProviderProps) {
  const { state, isOffline, setIsOffline, isAway, problem, revision, refresh } = useServerState();
  const { toast, say, dismiss } = useToast();
  useServerEvents({ refresh, revision, setIsOffline }, isOffline);

  const { waiting, unsentCount } = useOutbox(isOffline, refresh, say);
  const shown = useMemo(() => state && applyChanges(state, waiting), [state, waiting]);
  /** As they are now, for a tap that comes before the next drawing. */
  const now = useRef({ shown, isOffline });
  now.current = { shown, isOffline };

  /** Sends one, and shows what came of it. */
  const send = useCallback(
    async <T,>(request: () => Promise<Changed<T>>, text?: string) => {
      const result = await request();
      await refresh();
      if (text) {
        say(text, { undo: result?.undo });
      }
      return result;
    },
    [refresh, say],
  );
  /** For work that may take a while. It is only given up when the server turns out to be out of reach. */
  const askPatiently = useCallback(
    async <T,>(method: Method, url: string, body: unknown) => {
      const stop = new AbortController();
      const timer = setTimeout(async () => {
        await refresh();
        if (isAway.current) {
          stop.abort(new DOMException('No answer', 'TimeoutError'));
        }
      }, SLOW_AFTER);
      try {
        return await api<T>(method, url, body, stop.signal);
      } finally {
        clearTimeout(timer);
      }
    },
    [refresh, isAway],
  );
  /** Shows the change at once and keeps it until there is a connection. */
  const keep = useCallback(
    <T,>(change: WaitingChange, text?: string): Changed<T> => {
      const { data } = applyChange(now.current.shown!, change);
      addToOutbox({ ...change, text });
      if (text) {
        say(text, { undo: LOCAL + change.key });
      }
      return { ok: true, rev: revision.current, data: data as T };
    },
    [revision, say],
  );

  const act = useCallback(
    async <T,>(...[method, url, body, text]: Parameters<Dresser['act']>) => {
      if (text) {
        // or a quick tap on Undo takes back the change before this one
        dismiss();
      }
      try {
        if (!isEveryday(method, url)) {
          return await send(() => askPatiently<Changed<T>>(method, url, body), text);
        }
        const change = { key: createKey(), at: Date.now(), method, url, body };
        // what waits goes first
        if (now.current.isOffline || hasUnsent()) {
          return keep<T>(change, text);
        }
        try {
          return await send(() => sendChange<Changed<T>>(change, SHORT_WAIT), text);
        } catch (error) {
          if (!isUnreachable(error)) {
            throw error;
          }
          setIsOffline(true);
          return keep<T>({ ...change, isMaybeSent: true }, text);
        }
      } catch (error) {
        say((error as Error).message, { bad: true });
        return undefined;
      }
    },
    [send, askPatiently, keep, say, dismiss, setIsOffline],
  );
  const undo = useCallback(async () => {
    const isLocal = toast?.undo?.startsWith(LOCAL);
    dismiss();
    const undoId = isLocal ? await takeBack(toast!.undo!.slice(LOCAL.length)) : toast?.undo;
    if (undoId) {
      await act('POST', `/api/undo/${undoId}`, undefined, 'Undone');
    }
  }, [toast, act]);

  const itemsById = useMemo(() => new Map(shown?.items.map(item => [item.id, item])), [shown]);
  useEffect(() => {
    if (state && !isOffline) {
      keepPictures(state);
    }
  }, [state, isOffline]);
  if (!shown) {
    return <>{problem ? <ServerDown onRetry={refresh} /> : loading}</>;
  }
  const dresser: Dresser = {
    s: shown,
    byId: id => itemsById.get(id),
    offline: isOffline,
    waiting: unsentCount,
    act,
    say,
    toast,
    dismiss,
    undo,
    refresh,
  };
  return <DresserContext.Provider value={dresser}>{children}</DresserContext.Provider>;
}

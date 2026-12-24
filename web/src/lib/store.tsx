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

const MINUTE = 60_000;
const RECONNECT_AFTER = 4000;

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
  /** Send a change, show `text` with Undo, refresh. Errors are shown for you; resolves to undefined when it failed. */
  act: <T = unknown>(
    method: 'POST' | 'PATCH' | 'PUT' | 'DELETE',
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

  const load = async () => {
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
      setIsOffline(!!next.stale);
      setProblem('');
    } catch (error) {
      const { code, message } = error as ApiFail;
      if (code !== 'signed_out') {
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
  return { state, isOffline, setIsOffline, problem, revision, refresh };
}

interface ServerEvents {
  refresh: () => Promise<void>;
  /** Of the state on the screen. */
  revision: RefObject<number>;
  setIsOffline: (isOffline: boolean) => void;
}

/** Listens to the server, which says the number of its latest state. Stops when the answer is called. */
function listenToServer({ refresh, revision, setIsOffline }: ServerEvents) {
  let source: EventSource | null = null;
  let timer = 0;
  const open = () => {
    source = new EventSource('/api/events');
    source.onmessage = ({ data }) => {
      setIsOffline(false);
      if (Number(data) !== revision.current) {
        refresh();
      }
    };
    source.onerror = () => {
      setIsOffline(true);
      if (source?.readyState === EventSource.CLOSED) {
        source.close();
        // turned away: signed out, or the server is starting
        refresh();
        timer = window.setTimeout(open, RECONNECT_AFTER);
      }
    };
  };
  open();
  return () => {
    source?.close();
    clearTimeout(timer);
  };
}

/** Keeps the state current: when the server says so, every minute, and when somebody comes back to the page. */
function useServerEvents({ refresh, revision, setIsOffline }: ServerEvents) {
  useEffect(() => {
    refresh();
    const stopListening = listenToServer({ refresh, revision, setIsOffline });
    const refreshIfSeen = () => {
      if (!document.hidden) {
        refresh();
      }
    };
    const timer = setInterval(refreshIfSeen, MINUTE);
    document.addEventListener('visibilitychange', refreshIfSeen);
    window.addEventListener('online', refreshIfSeen);
    window.addEventListener('dresser:fresh', refresh);
    return () => {
      stopListening();
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refreshIfSeen);
      window.removeEventListener('online', refreshIfSeen);
      window.removeEventListener('dresser:fresh', refresh);
    };
  }, [refresh]);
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
  const { state, isOffline, setIsOffline, problem, revision, refresh } = useServerState();
  const { toast, say, dismiss } = useToast();
  useServerEvents({ refresh, revision, setIsOffline });

  const act = useCallback(
    async <T,>(...[method, url, body, text]: Parameters<Dresser['act']>) => {
      if (text) {
        // or a quick tap on Undo takes back the change before this one
        dismiss();
      }
      try {
        const result = await api<Changed<T>>(method, url, body);
        await refresh();
        if (text) {
          say(text, { undo: result?.undo });
        }
        return result;
      } catch (error) {
        say((error as Error).message, { bad: true });
        return undefined;
      }
    },
    [refresh, say],
  );
  const undo = useCallback(async () => {
    const undoId = toast?.undo;
    dismiss();
    if (undoId) {
      await act('POST', `/api/undo/${undoId}`, undefined, 'Undone');
    }
  }, [toast, act]);

  const itemsById = useMemo(() => new Map(state?.items.map(item => [item.id, item])), [state]);
  if (!state) {
    return <>{problem ? <ServerDown onRetry={refresh} /> : loading}</>;
  }
  const dresser: Dresser = {
    s: state,
    byId: id => itemsById.get(id),
    offline: isOffline,
    act,
    say,
    toast,
    dismiss,
    undo,
    refresh,
  };
  return <DresserContext.Provider value={dresser}>{children}</DresserContext.Provider>;
}

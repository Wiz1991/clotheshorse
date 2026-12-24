import { useEffect, useRef, useState } from 'react';
import { TYPES } from '../../../../shared/logic.ts';
import type { GarmentType } from '../../../../shared/types.ts';
import type { ApiFail } from '../../lib/api.ts';
import { pickSizes, type Sized } from '../../lib/fitcheck/index.ts';
import { completeLink, looksLikeLink } from '../../lib/shop-link.ts';
import { useApp } from '../../lib/store.tsx';
import {
  type CheckDraft,
  type CheckedPage,
  createDraft,
  findUsualSize,
  getKeptDraft,
  keepDraft,
} from './check-draft.ts';
import { readDraft } from './read-shop-sizes.ts';

export interface CheckError {
  text: string;
  code?: string;
}
type Change = Partial<CheckDraft>;
export type ShopCheckState = ReturnType<typeof useShopCheck>;

const isAbort = (error: unknown) => (error as Error).name === 'AbortError';

function findMissingInput({ mode, url, chart }: CheckDraft) {
  if (mode === 'link' && !looksLikeLink(url)) {
    return 'Paste a product link';
  }
  return mode === 'chart' && !/\d/.test(chart) ? 'Paste the size chart' : null;
}

/** The page that belongs to the link in the field, when it was read already. */
function getCheckedPage({ mode, url, page }: CheckDraft): CheckedPage | null {
  return mode === 'link' && page?.url === completeLink(url) ? page : null;
}

/** The result stands under the form, out of sight on a phone. */
function scrollTo(element: HTMLElement | null) {
  const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  element?.scrollIntoView({ behavior: isCalm ? 'auto' : 'smooth', block: 'nearest' });
}

function useCheckDraft() {
  const { s: state } = useApp();
  const [draft, setDraft] = useState(() => getKeptDraft() ?? createDraft(state));
  const change = (changes: Change) => setDraft(current => keepDraft({ ...current, ...changes }));
  return { state, draft, change };
}

/** Everything behind Check: what is typed, and reading it at the shop. */
export function useShopCheck() {
  const { state, draft, change } = useCheckDraft();
  /** What is being read right now, for next to the spinner. */
  const [progress, setProgress] = useState('');
  const [error, setError] = useState<CheckError | null>(null);
  const running = useRef<AbortController | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  useEffect(() => () => running.current?.abort(), []);
  useEffect(() => setError(null), [draft.mode]);

  const isLink = draft.mode === 'link';
  const url = completeLink(draft.url);
  const page = getCheckedPage(draft);
  const isTypeKnown = !isLink || !!page?.type;

  const showResult = (readFits: Sized[]) => {
    change({ readFits, selectedIndex: null });
    setTimeout(() => scrollTo(resultRef.current), 60);
  };

  const check = async (changes: Change = {}) => {
    const next = { ...draft, ...changes };
    const missing = findMissingInput(next);
    if (missing) {
      setError({ text: missing });
      return;
    }
    running.current?.abort();
    const controller = new AbortController();
    running.current = controller;
    setError(null);
    change({ ...changes, readFits: null });
    try {
      const result = await readDraft(next, {
        state,
        signal: controller.signal,
        onProgress: setProgress,
        onChange: change,
      });
      if (typeof result === 'string') {
        setError({ text: result });
      } else {
        showResult(result);
      }
    } catch (failure) {
      if (!isAbort(failure)) {
        setError({ text: (failure as Error).message, code: (failure as ApiFail).code });
      }
    } finally {
      if (running.current === controller) {
        setProgress('');
      }
    }
  };

  const changeType = (type: GarmentType) => {
    const isOtherPart = !isTypeKnown || TYPES[type].slot !== TYPES[draft.type].slot;
    const usualSize = findUsualSize(state, type);
    const changes: Change = {
      type,
      typedFits: {},
      readFits: null,
      selectedIndex: null,
      ...(isOtherPart && { sizes: pickSizes(usualSize, page?.sizes ?? []).join(', ') }),
      ...(page && { page: { ...page, type } }),
    };
    if (page) {
      check(changes);
    } else {
      change(changes);
    }
  };

  return { draft, change, check, changeType, url, page, isTypeKnown, progress, error, resultRef };
}

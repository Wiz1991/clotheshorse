import { useEffect, useMemo } from 'react';
import {
  look,
  type Outfit,
  type Planned,
  pieces,
  upcoming,
  wday,
} from '../../../../shared/logic.ts';
import type { Slot, State } from '../../../../shared/types.ts';
import { api } from '../../lib/api.ts';
import { listSlotIds, type Suggestion, suggest } from './suggestion.ts';
import { pinOutfit, type Session, updateSession, useSession } from './suggestion-session.ts';

export interface CurrentSuggestion extends Suggestion {
  session: Session;
  /** The plans of the next days. */
  coming: Planned[];
}

export function useSuggestion(state: State): CurrentSuggestion {
  const session = useSession(wday(state.now));
  const coming = useMemo(() => upcoming(state), [state]);
  const suggestion = useMemo(() => suggest(state, coming, session), [state, coming, session]);
  useEffect(() => {
    const { outfit, needs, context } = suggestion;
    if (!session.pin && outfit && !needs.length) {
      pinOutfit(session.day, {
        o: listSlotIds(outfit),
        temp: context.temp,
        rain: context.rain,
      });
    }
  }, [session, suggestion]);
  return { ...suggestion, session, coming };
}

/** The next best outfit of the same style. Says so when the row starts again or when there is only one. */
export function showAnotherOutfit({
  outfit,
  ready,
  session,
}: Pick<CurrentSuggestion, 'outfit' | 'ready' | 'session'>): string | null {
  const current = outfit ? look(outfit) : '';
  const others = ready.filter(scored => look(scored.o) !== current);
  if (!others.length) {
    return 'No other outfit';
  }
  const hasUnseen = others.some(scored => !session.seen.includes(look(scored.o)));
  updateSession({ pin: null, seen: hasUnseen ? [...session.seen, current] : [current] });
  return hasUnseen ? null : 'Back to the first';
}

/** Changes exactly one piece and leaves the rest as it is on screen. `null` takes it off. */
export function swapPiece(
  { outfit, context, session }: Pick<CurrentSuggestion, 'outfit' | 'context' | 'session'>,
  place: Slot,
  id: string | null,
) {
  updateSession({
    lock: { ...session.lock, [place]: id },
    pin: {
      o: { ...(outfit ? listSlotIds(outfit) : {}), [place]: id },
      temp: context.temp,
      rain: context.rain,
    },
  });
}

/** Remembers that an outfit was passed over. Without a connection that is lost, and the next one shows all the same. */
export function passOver(outfit: Outfit) {
  void api('POST', '/api/skip', { ids: pieces(outfit).map(item => item.id) }).catch(() => {});
}

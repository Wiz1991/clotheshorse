// The tool a model makes and changes events with.
import { z } from 'zod';
import { type Event, eventIn, OCC, styleIn, weatherAt } from '../../../../shared/logic.ts';
import type { Plan } from '../../../../shared/types.ts';
import { Fail } from '../../../core/store.ts';
import {
  at,
  clock,
  day,
  hour,
  iso,
  make,
  nil,
  short,
  state,
  style,
  type Turn,
  text,
  usable,
} from '../turn.ts';
import { type SavedEvent, saveEvent } from './save-event.ts';

const Request = z.object({
  id: nil(text(60)).describe('Only for an event that exists'),
  title: nil(text(80)).describe('Short, without the date: "Dinner with Anna"'),
  date: nil(day),
  time: nil(hour),
  style: nil(style),
  place: nil(text(80)),
  pieces: nil(z.array(text(60)).max(12)).describe(
    'Ids from the wardrobe. Leave out to let the app choose',
  ),
  leave_at_home: nil(z.array(text(60)).max(40)).describe('Kinds or ids it must not contain'),
  another_outfit: nil(z.boolean()),
});
type Request = z.output<typeof Request>;

export const saveEventTool = (turn: Turn) =>
  make(
    turn,
    'Make an event such as a dinner or a meeting, or change one when id is given. The app answers with the outfit for it.',
    Request,
    request => {
      turn.step('Choosing an outfit');
      const { store } = turn.r;
      const before = request.id ? store.need('plan', request.id) : null;
      if (!before && (!request.title || !request.date)) {
        throw new Fail(400, 'invalid', 'A new event needs title and date.');
      }
      const time = timeFor(request, before);
      const unknown = (request.pieces ?? []).filter(id => !store.get('item', id));
      const saved = saveEvent(turn.r, {
        id: before?.id,
        title: request.title ?? undefined,
        occ: request.style ?? styleIn(request.title ?? '') ?? undefined,
        at: time,
        place: request.place ?? undefined,
        ids: request.pieces?.filter(id => !unknown.includes(id)),
        not: request.leave_at_home ?? undefined,
        another: request.another_outfit ?? undefined,
      });
      turn.card({ kind: 'plan', id: saved.plan.id });
      return describeSaved(turn, saved, unknown);
    },
  );

const USUAL_TIME: Record<Event, string> = {
  work: '09:00',
  sport: '10:00',
  day: '11:00',
  formal: '12:00',
  date: '19:30',
  evening: '19:30',
};
/** When only the date or only the time is given, the other half stays as it was. */
function timeFor({ title, date, time }: Request, before: Plan | null): number | undefined {
  if (!date && !time) {
    return undefined;
  }
  const usual = before ? clock(before.at) : USUAL_TIME[eventIn(title ?? '') ?? 'day'];
  return usable(at(date ?? iso(before!.at), time ?? usual), Date.now(), 'date');
}

function describeSaved(turn: Turn, { plan, items, toWash, fixes }: SavedEvent, unknown: string[]) {
  const weather = weatherAt(state(turn), Math.max(plan.at, Date.now()), plan);
  const outfit = items.map(item => item.name);
  return {
    id: plan.id,
    title: plan.title,
    when: `${short(plan.at)} ${clock(plan.at)}`,
    style: OCC[plan.occ].label,
    outfit: outfit.length ? outfit : 'nothing suitable in the wardrobe',
    ...(weather.known && {
      weather: `${Math.round(weather.temp)} °C${weather.rain ? ', rain' : ''}`,
    }),
    changed_by_the_rules: [
      ...fixes,
      ...unknown.map(id => `${id.slice(0, 60)} is not in the wardrobe`),
    ],
    wash_before: toWash.map(({ item, by }) => `${item.name} by ${short(by)}`),
  };
}

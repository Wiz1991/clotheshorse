// Reminders about laundry: what has to be washed for a plan, wet clothes in the machine, and a full basket on a wash day.

import {
  availability,
  cap,
  dryClean,
  HOUR,
  LOADS,
  type LoadKey,
  loadOf,
  runningOut,
  type WashTask,
  washEnd,
  washOn,
  washTasks,
  where,
} from '../../../shared/logic.ts';
import { clock, dayKey, daysBetween } from '../../../shared/time.ts';
import type { Item, State } from '../../../shared/types.ts';
import { drying, settingText, washes } from '../../../shared/washing.ts';
import { listOf } from '../../../shared/words.ts';
import type { NewNotice } from '../notifications/notifications.ts';

import { called, itOrThem, onDay, theItems } from './reminder-words.ts';

export type Reminder = NewNotice & { push?: boolean };

/** The evening before, at the hour the person chose, kept out of the night. */
export const eveBefore = (time: number, hour: number) => {
  const evening = new Date(time);
  evening.setDate(evening.getDate() - 1);
  evening.setHours(Math.max(8, Math.min(21, hour)), 0, 0, 0);
  return evening.getTime();
};

/* ---------- a wash for something coming up ---------- */
export function washesForPlans(state: State): Reminder[] {
  const hasLaundry =
    state.items.some(item => item.status === 'basket') || state.day.some(outing => outing.end);
  if (!hasLaundry) {
    return [];
  }
  const daysAhead = state.settings.washDays.length ? 9 : 6;
  return washTasks(state, daysAhead).flatMap(task => {
    // the cleaner needs days and the machine needs hours, so each gets its own deadline
    const forCleaner = task.items.filter(dryClean);
    const forMachine = task.items.filter(item => !dryClean(item));
    return [cleanerReminder(state, task, forCleaner), washReminder(state, task, forMachine)].filter(
      reminder => reminder !== null,
    );
  });
}
/** The moment by which these have to be in the wash or at the cleaner. */
const deadlineOf = ({ now, settings }: State, task: WashTask, items: Item[]) =>
  Math.min(
    ...items.map(
      item => availability({ ...item, status: 'basket' }, task.at, now, settings).by ?? task.by,
    ),
  );
const taskKey = (task: WashTask) => `${task.link}|${task.title}|${task.at}`;
const isLastCall = (task: WashTask, by: number, now: number) => task.must && now >= by - 2 * HOUR;
const reasonFor = (task: WashTask, items: Item[], now: number) =>
  task.must
    ? `You need ${itOrThem(items)} for ${task.title} ${onDay(task.at, now)}.`
    : `The best pick for ${task.title} ${onDay(task.at, now)}.`;
/** The reason, after the names of the clothes when the title only counts them. */
const withNames = (items: Item[], reason: string) =>
  items.length > 2 ? `${cap(listOf(items.map(called)))}. ${reason}` : reason;

function cleanerReminder(state: State, task: WashTask, items: Item[]): Reminder | null {
  const { now, settings } = state;
  const by = deadlineOf(state, task, items);
  if (!items.length || by <= now) {
    return null;
  }
  const reminder = {
    kind: 'wash' as const,
    link: '#laundry',
    due: by,
    push: true,
    body: withNames(items, reasonFor(task, items, now)),
  };
  if (isLastCall(task, by, now)) {
    return {
      ...reminder,
      key: `clean2:${taskKey(task)}`,
      title: `Take ${theItems(items)} to the cleaner by ${clock(by)}`,
    };
  }
  // the cleaner does not wait for wash days
  if (now < eveBefore(by, settings.notifyAt)) {
    return null;
  }
  const isTooLateToday = daysBetween(now, by) > 0 && new Date(now).getHours() >= 17;
  return {
    ...reminder,
    key: `clean1:${taskKey(task)}`,
    title: `Take ${theItems(items)} to the cleaner ${isTooLateToday ? 'tomorrow' : 'today'}`,
  };
}

function washReminder(state: State, task: WashTask, items: Item[]): Reminder | null {
  const { now, settings } = state;
  const by = deadlineOf(state, task, items);
  if (!items.length || by <= now) {
    return null;
  }
  const reason = reasonFor(task, items, now);
  const reminder = { kind: 'wash' as const, link: '#laundry', due: by, push: true };
  if (isLastCall(task, by, now)) {
    const names = items.length > 2 ? listOf(items.map(called)) : theItems(items);
    return {
      ...reminder,
      key: `wash2:${taskKey(task)}`,
      title: `Start the wash by ${clock(by)}`,
      body: `${cap(names)}. ${reason}${whatToSelect(state, items)}`,
    };
  }
  // the evening before, or on the last wash day that is early enough
  const askFrom = washOn(by, now, settings.washDays) ?? eveBefore(by, settings.notifyAt);
  if (now < askFrom) {
    return null;
  }
  return {
    ...reminder,
    key: `wash1:${taskKey(task)}`,
    title: `Wash ${theItems(items)} today`,
    body: withNames(items, reason) + whatToSelect(state, items),
  };
}
/** The programme to choose, when a machine is on file and all of it goes in one load. */
function whatToSelect({ machine, settings }: State, items: Item[]) {
  const loads = machine ? washes(items, machine, settings) : [];
  return loads.length === 1 && loads[0].set ? ` ${settingText(loads[0])}.` : '';
}

/* ---------- the last clean one ---------- */
/** In the evening, when there is still time to wash. Said once, until there are clean ones again. */
export function lastClean(state: State): Reminder[] {
  const { now, settings } = state;
  return runningOut(state).flatMap(({ id, left, one, many, items }) => {
    const said = state.notices.find(({ key }) => key.startsWith(`last:${id}:`));
    if (!said && new Date(now).getHours() < Math.min(21, settings.notifyAt)) {
      return [];
    }
    return [
      {
        key: said?.key ?? `last:${id}:${dayKey(now)}`,
        kind: 'wash' as const,
        title: left ? `One clean ${one} left` : `No clean ${many} left`,
        body: `${items.length} are in the laundry.${whatToSelect(state, items)}`,
        link: '#laundry',
        push: true,
      },
    ];
  });
}

/* ---------- wet clothes in the machine ---------- */
/** Said again after this, before the wash starts to smell. */
const FORGOTTEN_AFTER = 3 * HOUR;

export function wetLoads(state: State): Reminder[] {
  const loads = Map.groupBy(
    state.items.filter(item => item.status === 'washing' && !dryClean(item)),
    item => item.load ?? String(item.washAt),
  );
  return [...loads].flatMap(([id, items]) => {
    const { now, settings } = state;
    const end = washEnd(items[0], now);
    const isDone = state.emptied?.includes(id) || where(items[0], now, settings).k !== 'drying';
    if (isDone || now - end > 10 * HOUR) {
      return [];
    }
    const isForgotten = now - end >= FORGOTTEN_AFTER;
    const { tumble, hang, flat } = drying(items, settings);
    const usesDryer = tumble.length > 0;
    const notForDryer = [...hang, ...flat];
    const hangTheRest = usesDryer && notForDryer.length ? ` Hang ${theItems(notForDryer)}.` : '';
    const title = dryingTitle(items, usesDryer);
    const body = `The wash finished at ${clock(end)}.${hangTheRest}`;
    const reminder = { kind: 'wash' as const, link: '#laundry', push: true };
    return isForgotten
      ? [
          {
            ...reminder,
            key: `hang2:${id}`,
            title: 'The wash is still in the machine',
            body: `${title}. ${body}`,
          },
        ]
      : [{ ...reminder, key: `hang:${id}`, title, body }];
  });
}
function dryingTitle(items: Item[], usesDryer: boolean) {
  const kinds = new Set(items.map(loadOf));
  const onlyKind = kinds.size === 1 ? [...kinds][0] : null;
  if (usesDryer) {
    return `Move ${loadName(onlyKind)} to the dryer`;
  }
  return onlyKind === 'wool' ? 'Lay the wool out to dry' : `Hang up ${loadName(onlyKind)}`;
}
function loadName(kind: LoadKey | null) {
  if (!kind) {
    return 'the washing';
  }
  return kind === 'hand' ? 'the hand wash' : 'the ' + LOADS[kind].name.toLowerCase();
}

/* ---------- a full basket on a wash day ---------- */
/** Rough dry weight in kilos, for deciding when a drum is full. */
const KILOS: Partial<Record<Item['type'], number>> = {
  tee: 0.18,
  shirt: 0.25,
  polo: 0.22,
  roll: 0.3,
  knit: 0.45,
  cardigan: 0.5,
  hoodie: 0.6,
  overshirt: 0.6,
  jeans: 0.75,
  chinos: 0.5,
  trousers: 0.5,
  sweats: 0.5,
  dress: 0.4,
  jumpsuit: 0.5,
  shorts: 0.25,
  skirt: 0.3,
  sleepwear: 0.4,
  coat: 1.6,
  jacket: 0.9,
  shell: 0.5,
};
const kilosOf = (item: Item) => KILOS[item.type] ?? 0.2;

/** `usualDay`: the day most washes are started on, while none is chosen. */
export function fullBasket(state: State, usualDay?: number | null): Reminder[] {
  const { now, settings } = state;
  const hasWashDays = settings.washDays.length > 0;
  const washDays = hasWashDays ? settings.washDays : [usualDay];
  const today = new Date(now);
  if (!washDays.includes(today.getDay()) || today.getHours() < 9 || today.getHours() >= 20) {
    return [];
  }
  const kind = heaviestFullLoad(state.items);
  if (!kind) {
    return [];
  }
  const count = state.items.filter(
    item => item.status === 'basket' && loadOf(item) === kind,
  ).length;
  return [
    {
      key: `basket:${dayKey(now)}`,
      kind: 'wash',
      title: `${LOADS[kind].name} make a full load`,
      body: `${count} things in the basket, and today is ${hasWashDays ? 'a' : 'your usual'} wash day.`,
      link: '#laundry',
      push: true,
    },
  ];
}
function heaviestFullLoad(items: Item[]): LoadKey | undefined {
  const kilosByKind = new Map<LoadKey, number>();
  for (const item of items) {
    if (item.status === 'basket' && !dryClean(item)) {
      const kind = loadOf(item);
      kilosByKind.set(kind, (kilosByKind.get(kind) ?? 0) + kilosOf(item));
    }
  }
  const full = [...kilosByKind].filter(
    ([kind, kilos]) => kind !== 'hand' && kilos >= (kind === 'wool' ? 1.5 : 3),
  );
  return full.sort(([, one], [, other]) => other - one)[0]?.[0];
}

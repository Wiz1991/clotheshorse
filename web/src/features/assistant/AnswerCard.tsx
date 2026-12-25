// What stands under an answer: a trip with its days, an event with its outfit, garments, what was done with a way back, and "Which one?" with pictures to tap.

import { useMemo, useState } from 'react';
import { cap } from '../../../../shared/clothes/names.ts';
import { DAY, OCC, pieces, shortName, upcoming, weatherAt } from '../../../../shared/logic.ts';
import type { ChatCard } from '../../../../shared/types.ts';
import { type ChatAsk, type ChatDone, type Item } from '../../../../shared/types.ts';
import { dryOf, type Wash, washes } from '../../../../shared/washing.ts';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { cn } from '../../lib/cn.ts';
import { linkToGarment } from '../../lib/garment.ts';
import { useApp } from '../../lib/store.tsx';
import { date, statusText, time } from '../../lib/words.ts';
import { MachineSettings } from '../laundry/MachineSettings.tsx';
import { linkToManual } from '../laundry/manual-link.ts';
import { GarmentStrip } from '../planning/GarmentStrip.tsx';
import { describeWashBy, formatWeather } from '../planning/plan-words.ts';
import { CardLink, LabelledNote, NamedTile, NoOutfit } from './CardParts.tsx';
import { ChoicesCard } from './ChoicesCard.tsx';
import type { Message } from './conversation.ts';
import { pickGarment, undoAction } from './conversation.ts';
import { DraftCard } from './DraftCard.tsx';
import { TripCard } from './TripCard.tsx';

/** Runs one action at a time. What goes wrong is shown as a message. */
function useBusyAction() {
  const { say: showMessage } = useApp();
  const [isBusy, setIsBusy] = useState(false);
  const run = async (action: () => Promise<void>) => {
    setIsBusy(true);
    try {
      await action();
    } catch (error) {
      showMessage((error as Error).message, { bad: true });
    } finally {
      setIsBusy(false);
    }
  };
  return { isBusy, run };
}

const describeItem = (item: Item) => [item.colour, item.brand].filter(Boolean).join(', ');

/** Nothing has happened yet: the person says with a tap which one it is. */
function AskCard({ ask }: { ask: ChatAsk }) {
  const { byId } = useApp();
  const { isBusy, run } = useBusyAction();
  if (ask.state !== 'open') {
    return null;
  }
  const pick = (group: number, id?: string) => run(() => pickGarment(ask.id, group, id));
  return (
    <div className="grid gap-4">
      {ask.groups.map(({ words, ids, chosen }, group) =>
        chosen ? null : (
          <div key={group} role="group" aria-label={words}>
            {ask.groups.length > 1 && (
              <p className="mb-2 text-[13px] text-muted-foreground">{cap(words)}</p>
            )}
            <div className="grid grid-cols-3 gap-x-2 gap-y-3 @xl:grid-cols-5">
              {ids
                .flatMap(id => byId(id) ?? [])
                .map(item => (
                  <button
                    type="button"
                    key={item.id}
                    disabled={isBusy}
                    onClick={() => void pick(group, item.id)}
                    className="text-left outline-offset-2 hover:opacity-70 disabled:opacity-40"
                  >
                    <NamedTile item={item} note={describeItem(item)} />
                  </button>
                ))}
            </div>
          </div>
        ),
      )}
      <div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isBusy}
          onClick={() => void pick(0)}
        >
          None of these
        </Button>
      </div>
    </div>
  );
}

/** How far ahead outfits are looked for at least. */
const LEAST_DAYS = 14;

/** An event with its outfit. */
function PlanCard({ id }: { id: string }) {
  const { s: state } = useApp();
  const plan = state.plans.find(other => other.id === id && !other.hidden);
  const planned = useMemo(() => {
    if (!plan) {
      return undefined;
    }
    const daysAhead = Math.ceil((plan.at - state.now) / DAY) + 1;
    const coming = upcoming(state, Math.max(LEAST_DAYS, daysAhead));
    return coming.find(other => other.plan.id === id);
  }, [state, plan]);
  if (!plan) {
    return null;
  }
  const weather = weatherAt(state, Math.max(plan.at, state.now), plan);
  const items = planned?.pick ? pieces(planned.pick.o) : [];
  const facts = [
    `${date(plan.at)}, ${time(plan.at)}`,
    weather.known && formatWeather(weather),
    plan.place,
  ];
  const needsWash = !planned?.answer.ready.length || !!plan.ids?.length;
  const wash = needsWash ? planned?.answer.wash : null;
  return (
    <section aria-label={plan.title} className="rounded-lg border">
      <CardLink
        href={`#plan-${encodeURIComponent(plan.id)}`}
        title={plan.title}
        lines={[facts.filter(Boolean).join(' · ')]}
      />
      <div className="border-t px-4 py-3">
        {items.length ? <GarmentStrip items={items} isRow /> : <NoOutfit />}
      </div>
      {wash && (
        <p className="border-t px-4 py-3 text-[13px]">
          <LabelledNote label={describeWashBy(wash.need[0], wash.by)}>
            {wash.need.map(shortName).join(', ')}
          </LabelledNote>
        </p>
      )}
    </section>
  );
}

/** As long as the server remembers how to take it back. */
const UNDO_TIME = 10 * 60_000;
const PICTURES_SHOWN = 4;

/** What was done, to what, and the way back. */
function DoneCard({ done }: { done: ChatDone }) {
  const { s: state, byId } = useApp();
  const { isBusy, run } = useBusyAction();
  const items = done.was ?? (done.ids ?? []).flatMap(id => byId(id) ?? []);
  const canUndo = !!done.undo && !done.undone && state.now - done.at < UNDO_TIME;
  // several pictures say more than their names in a row
  const hasName = items.length < 2 || !!done.title;
  const isGone = !!(done.was || done.title) && !done.undone;
  return (
    <div className="flex min-h-14 items-center gap-3 rounded-lg border p-2 pl-3 text-sm">
      {items.length > 0 && (
        <GarmentStrip items={items} isRow max={PICTURES_SHOWN} className="shrink-0" />
      )}
      <span className="min-w-0 flex-1">
        {hasName && (
          <span className={cn('line-clamp-2', isGone && 'text-muted-foreground line-through')}>
            {done.title ?? items.map(item => item.name).join(', ')}
          </span>
        )}
        <span className={hasName ? 'block text-[13px] text-muted-foreground' : ''}>
          {done.undone ? 'Undone' : done.text}
        </span>
      </span>
      {canUndo && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={isBusy}
          onClick={() => run(() => undoAction(done.id))}
        >
          Undo
        </Button>
      )}
    </div>
  );
}

// How to wash some garments on the machine that is on file: what to select, how to dry, and the page of the manual that says so.

function Load({ load }: { load: Wash }) {
  const { s } = useApp();
  const page = load.set?.programme.page;
  const manual = page ? linkToManual(s.machine, page) : undefined;
  const drying = dryOf(load).join(' · ');
  return (
    <section aria-label={load.name} className="grid gap-3 rounded-lg border px-4 py-3">
      <GarmentStrip items={load.items} isRow />
      <MachineSettings load={load} />
      {drying && (
        <p className="flex items-center gap-2 text-sm">
          <Icon name="dry" size={18} />
          {drying}
        </p>
      )}
      {load.check && <p className="text-[13px] text-warn">Check the programme on the machine</p>}
      {manual && (
        <a
          href={manual}
          target="_blank"
          rel="noreferrer"
          className="justify-self-start text-[13px]"
        >
          Manual, page {page}
        </a>
      )}
    </section>
  );
}

function WashCard({ ids }: { ids: string[] }) {
  const { s, byId } = useApp();
  const items = ids.flatMap(id => byId(id) ?? []);
  const loads = washes(items, s.machine, s.settings);
  return loads.map(load => <Load key={load.id} load={load} />);
}

/** Garments, each leading to its page. */
function GarmentsCard({ ids }: { ids: string[] }) {
  const { s: state, byId } = useApp();
  const items = ids.flatMap(id => byId(id) ?? []);
  if (!items.length) {
    return null;
  }
  return (
    <ul className="grid grid-cols-3 gap-x-2 gap-y-4 @xl:grid-cols-5">
      {items.map(item => (
        <li key={item.id}>
          <a href={linkToGarment(item)} className="block no-underline">
            <NamedTile item={item} note={statusText(item, state.settings) || item.colour} />
          </a>
        </li>
      ))}
    </ul>
  );
}

/** One outfit for each style. */
function LooksCard({ looks }: Pick<Extract<ChatCard, { kind: 'looks' }>, 'looks'>) {
  const { byId } = useApp();
  return (
    <ul className="divide-y rounded-lg border">
      {looks.map(({ style, ids }, index) => (
        <li key={index} className="grid gap-2 px-4 py-3">
          <span className="text-sm">{OCC[style].label}</span>
          <GarmentStrip items={ids.flatMap(id => byId(id) ?? [])} isRow />
        </li>
      ))}
    </ul>
  );
}

interface AnswerCardProps {
  part: Message['parts'][number];
  /** It belongs to the last message, so its buttons still answer something. */
  isLast: boolean;
}

export function AnswerCard({ part, isLast }: AnswerCardProps) {
  switch (part.type) {
    case 'data-done':
      return <DoneCard done={part.data} />;
    case 'data-ask':
      return <AskCard ask={part.data} />;
    case 'data-card':
      return <SubjectCard card={part.data} isLast={isLast} />;
    default:
      return null;
  }
}

function SubjectCard({ card, isLast }: { card: ChatCard; isLast: boolean }) {
  switch (card.kind) {
    case 'choices':
      return <ChoicesCard questions={card.questions} isOpen={isLast} />;
    case 'wash':
      return <WashCard ids={card.ids} />;
    case 'trip':
      return <TripCard id={card.id} />;
    case 'plan':
      return <PlanCard id={card.id} />;
    case 'items':
      return <GarmentsCard ids={card.ids} />;
    case 'looks':
      return <LooksCard looks={card.looks} />;
    default:
      return <DraftCard id={card.id} />;
  }
}

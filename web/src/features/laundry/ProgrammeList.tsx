import type { ReactNode } from 'react';
import type { Machine, Programme } from '../../../../shared/types.ts';
import { minutesText } from '../../../../shared/washing.ts';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { useApp } from '../../lib/store.tsx';
import { able } from '../../lib/words.ts';
import { QUIET_BUTTON } from './machine-styles.ts';
import { describeProgramme, getMachineUrl, type Which } from './machine-text.ts';
import { linkToManual } from './manual-link.ts';

interface ProgrammeListProps {
  of: Which;
  machine: Machine;
  /** Without one: a new programme. */
  onEdit: (programme: Programme | null) => void;
  onAddManual: () => void;
}

/** Every programme of the machine or the dryer, by what it does. */
export function ProgrammeList({ of, machine, onEdit, onAddManual }: ProgrammeListProps) {
  const { act } = useApp();
  const listByUse = (...uses: Programme['use'][]) =>
    machine.programmes.filter(({ use }) => uses.includes(use));
  const washing = listByUse('wash', 'washdry');
  const drying = listByUse('dry');
  const others = listByUse('other');
  const title = of === 'dryer' ? 'Dryer programmes' : 'Programmes';
  const confirm = (id: string) => {
    const programmes = machine.programmes.map(programme =>
      programme.id === id ? { ...programme, unsure: [] } : programme,
    );
    return act('PATCH', getMachineUrl(of), { programmes }, 'Saved');
  };
  const renderRows = (programmes: Programme[]) =>
    programmes.map(programme => (
      <ProgrammeRow
        key={programme.id}
        programme={programme}
        onEdit={() => onEdit(programme)}
        onConfirm={() => confirm(programme.id)}
      />
    ));
  return (
    <section className="grid gap-3" aria-label={title}>
      <div className="flex min-h-7 items-center justify-between gap-3">
        <h2 className="font-medium">{title}</h2>
        <ManualLink of={of} machine={machine} onAdd={onAddManual} />
      </div>
      <ManualNotes machine={machine} />
      {washing.length > 0 && (
        <ul className="divide-y border-y" aria-label="Programmes">
          {renderRows(washing)}
        </ul>
      )}
      {drying.length > 0 && (
        <>
          {washing.length > 0 && <h3 className="mt-3 text-sm font-medium">Drying</h3>}
          <ul className="divide-y border-y" aria-label="Drying programmes">
            {renderRows(drying)}
          </ul>
        </>
      )}
      {others.length > 0 && (
        <Closed title="Other programmes" count={others.length}>
          <ul className="divide-y border-t">{renderRows(others)}</ul>
        </Closed>
      )}
      {machine.notes.length > 0 && (
        <Closed title="From the manual">
          <ul className="grid gap-2 pb-4 text-muted-foreground">
            {machine.notes.map(note => (
              <li key={note.text}>{note.text}</li>
            ))}
          </ul>
        </Closed>
      )}
      <Button variant="outline" className="justify-self-start" onClick={() => onEdit(null)}>
        <Icon name="plus" size={18} />
        Add programme
      </Button>
    </section>
  );
}

function ManualLink({ of, machine, onAdd }: { of: Which; machine: Machine; onAdd: () => void }) {
  const { s: state } = useApp();
  const manual = linkToManual(machine, undefined, of);
  if (manual) {
    return (
      <Button
        variant="ghost"
        className={QUIET_BUTTON}
        href={manual}
        target="_blank"
        rel="noreferrer"
      >
        Manual
      </Button>
    );
  }
  // photos of a manual are read and not kept: nothing to open, and nothing to add
  if (machine.manual || !able(state, 'read')) {
    return null;
  }
  return (
    <Button variant="ghost" className={QUIET_BUTTON} onClick={onAdd}>
      Add manual
    </Button>
  );
}

/** Where the programmes come from, and how far to trust them. */
function ManualNotes({ machine: { manual, model, programmes } }: { machine: Machine }) {
  const unsureCount = programmes.filter(programme => programme.unsure.length).length;
  const source = [manual && 'From the manual', unsureCount > 0 && `${unsureCount} to check`]
    .filter(Boolean)
    .join(', ');
  return (
    <>
      {source && <p className="-mt-2 text-sm text-muted-foreground">{source}</p>}
      {manual?.other && (
        <p className="flex items-center gap-3 text-sm">
          <Icon name="warn" size={18} stroke="var(--warn)" />
          Manual does not mention {model}
        </p>
      )}
    </>
  );
}

const Closed = ({
  title,
  count,
  children,
}: {
  title: string;
  count?: number;
  children: ReactNode;
}) => (
  <details className="border-b text-sm">
    <summary className="flex min-h-11 cursor-pointer items-center">
      {title}
      {count !== undefined && <span className="ml-2 text-muted-foreground">{count}</span>}
    </summary>
    {children}
  </details>
);

/** One programme. A figure to check has both answers beside it. */
function ProgrammeRow({
  programme,
  onEdit,
  onConfirm,
}: {
  programme: Programme;
  onEdit: () => void;
  onConfirm: () => void;
}) {
  return (
    <li className="flex flex-wrap items-center gap-x-2 py-1.5">
      <button
        type="button"
        className="group flex min-h-11 min-w-0 flex-1 items-center gap-4 text-left text-sm max-sm:basis-full"
        onClick={onEdit}
      >
        <span className="min-w-0 flex-1">
          <span className="block underline-offset-4 group-hover:underline">{programme.name}</span>
          <span className="block text-[13px] text-muted-foreground">
            {describeProgramme(programme)}
          </span>
        </span>
        {programme.minutes && <span className="shrink-0">{minutesText(programme.minutes)}</span>}
      </button>
      {programme.unsure.length > 0 && (
        <span className="flex gap-2 max-sm:pb-1.5">
          <Button variant="outline" aria-label={`Change ${programme.name}`} onClick={onEdit}>
            <Icon name="edit" size={18} />
            Change
          </Button>
          <Button variant="outline" aria-label={`${programme.name} is right`} onClick={onConfirm}>
            <Icon name="ok" size={18} />
            Right
          </Button>
        </span>
      )}
    </li>
  );
}

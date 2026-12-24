import { type FormEvent, useState } from 'react';
import type { Machine, Programme } from '../../../../shared/types.ts';
import { Button } from '../../components/ui/button.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { cn } from '../../lib/cn.ts';
import { useApp } from '../../lib/store.tsx';
import { manualPage } from '../../ui/WashBits.tsx';
import { FormButtons } from './FormButtons.tsx';
import { getMachineUrl, type Which } from './machine-text.ts';
import {
  ActionField,
  DrynessField,
  FabricsField,
  LoadField,
  MinutesField,
  NameField,
  SpinField,
  TemperaturesField,
  UseField,
} from './ProgrammeFields.tsx';
import { canDry, canSave, canWash, createProgramme, finishProgramme } from './programme-draft.ts';

export interface ProgrammeEditorProps {
  of: Which;
  machine: Machine;
  /** Without one: a new programme. */
  programme: Programme | null;
  close: () => void;
}

/** One programme, as it is on the machine. */
export function ProgrammeEditor({ of, machine, programme, close }: ProgrammeEditorProps) {
  const [draft, setDraft] = useState(() => programme ?? createProgramme(of));
  const { isBusy, save, remove } = useSaveProgramme({ of, machine, programme, close });
  const change = (part: Partial<Programme>) => setDraft({ ...draft, ...part });
  const field = { draft, change };
  const page = programme?.page;
  const manual = page ? manualPage(machine, page, of) : undefined;
  const isWash = canWash(draft);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void save(draft);
  };
  return (
    <Sheet title={programme?.name ?? 'Programme'} close={close}>
      <form className="grid gap-5" onSubmit={submit}>
        {manual && (
          <a
            href={manual}
            target="_blank"
            rel="noreferrer"
            className="-mt-3 justify-self-start text-sm"
          >
            Manual, page {page}
          </a>
        )}
        <NameField {...field} />
        {of === 'machine' && <UseField {...field} />}
        <FabricsField {...field} />
        <ActionField {...field} />
        {canDry(draft) && <DrynessField {...field} />}
        {isWash && <TemperaturesField {...field} />}
        <div className={cn('grid gap-3', isWash ? 'grid-cols-3' : 'grid-cols-2')}>
          {isWash && <SpinField {...field} machine={machine} />}
          <LoadField {...field} />
          <MinutesField {...field} />
        </div>
        <FormButtons>
          {programme && (
            <Button
              type="button"
              variant="ghost"
              className="mr-auto -ml-4 text-destructive"
              disabled={isBusy}
              onClick={remove}
            >
              Delete
            </Button>
          )}
          <Button type="button" variant="outline" onClick={close}>
            Cancel
          </Button>
          <Button disabled={isBusy || !canSave(draft)}>Save</Button>
        </FormButtons>
      </form>
    </Sheet>
  );
}

/** The programmes of a machine are saved as a whole. */
function useSaveProgramme({ of, machine, programme, close }: ProgrammeEditorProps) {
  const { act } = useApp();
  const [isBusy, setIsBusy] = useState(false);
  const send = async (programmes: Programme[], word: string) => {
    setIsBusy(true);
    const isSaved = await act('PATCH', getMachineUrl(of), { programmes }, word);
    setIsBusy(false);
    if (isSaved) {
      close();
    }
  };
  const save = (draft: Programme) => {
    const finished = finishProgramme(draft);
    const programmes = programme
      ? machine.programmes.map(other => (other.id === programme.id ? finished : other))
      : [...machine.programmes, finished];
    return send(programmes, 'Saved');
  };
  const remove = () =>
    send(
      machine.programmes.filter(other => other.id !== programme?.id),
      'Deleted',
    );
  return { isBusy, save, remove };
}

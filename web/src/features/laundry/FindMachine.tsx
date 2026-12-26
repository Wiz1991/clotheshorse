import { SheetFooter } from '../../components/ui/Sheet.tsx';
// Which machine it is: brand and model, typed, read from a photo of the plate, or taken over from somebody in the same home.

import { type FormEvent, useEffect, useState } from 'react';
import type { Machine } from '../../../../shared/types.ts';
import { FileButton } from '../../components/FileButton.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Field } from '../../components/ui/field.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { Input } from '../../components/ui/input.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { api } from '../../lib/api.ts';
import { prepareUpload } from '../../lib/photo/index.ts';
import { useApp } from '../../lib/store.tsx';
import { able } from '../../lib/words.ts';
import { getMachineName, getMachineUrl, type Which } from './machine-text.ts';

type Model = Pick<Machine, 'brand' | 'model'>;

const MAX_PHOTOS = 4;
const MIN_MODEL_LENGTH = 2;
const EXAMPLES: Record<Which, Model> = {
  machine: { brand: 'Bosch', model: 'WAN28282GB' },
  dryer: { brand: 'Miele', model: 'TWC220WP' },
};

/** Machines that others in this home have added already. */
function useHomeMachines(of: Which, isNeeded: boolean) {
  const [machines, setMachines] = useState<Model[]>([]);
  useEffect(() => {
    if (isNeeded) {
      api<{ data: Model[] }>('GET', getMachineUrl(of, '/home')).then(
        answer => setMachines(answer.data),
        () => {},
      );
    }
  }, []);
  return machines;
}

async function readPlate(of: Which, files: File[]) {
  const form = new FormData();
  for (const file of files.slice(0, MAX_PHOTOS)) {
    form.append('file', await prepareUpload(file), 'photo.jpg');
  }
  const answer = await api<{ data: Model & { kg?: number } }>(
    'POST',
    getMachineUrl(of, '/photo'),
    form,
  );
  return answer.data;
}

type Task = 'photo' | 'save' | 'use';

function useFindMachine(of: Which, machine: Machine | undefined, onDone?: () => void) {
  const { s: state, act } = useApp();
  const [brand, setBrand] = useState(machine?.brand ?? '');
  const [model, setModel] = useState(machine?.model ?? '');
  const [kg, setKg] = useState<number>();
  const [task, setTask] = useState<Task | null>(null);
  const [error, setError] = useState('');
  const readPhotos = async (files: File[]) => {
    setTask('photo');
    setError('');
    try {
      const plate = await readPlate(of, files);
      setBrand(plate.brand);
      setModel(plate.model);
      if (plate.kg) {
        setKg(plate.kg);
      }
    } catch (failure) {
      setError((failure as Error).message.replace(/\.$/, ''));
    }
    setTask(null);
  };
  const send = async (name: Task, path: string, body: unknown, word?: string) => {
    setTask(name);
    const isSent = await act('POST', path, body, word);
    setTask(null);
    if (isSent) {
      onDone?.();
    }
  };
  const save = (event: FormEvent) => {
    event.preventDefault();
    const typed = { brand: brand.trim(), model: model.trim() };
    // what the old machine holds says nothing about another one
    const isSame = typed.brand === machine?.brand && typed.model === machine?.model;
    const capacity = kg ?? (isSame ? machine?.kg : undefined);
    // with a search the page itself shows that the manual is looked for
    return send(
      'save',
      getMachineUrl(of),
      { ...typed, ...(capacity && { kg: capacity }) },
      able(state, 'search') ? undefined : 'Saved',
    );
  };
  const takeOver = (other: Model) => send('use', getMachineUrl(of, '/home'), other, 'Added');
  const takeExample = () => send('use', '/api/sample', undefined, 'Added');
  return {
    brand,
    setBrand,
    model,
    setModel,
    task,
    error,
    readPhotos,
    save,
    takeOver,
    takeExample,
  };
}

interface FindMachineProps {
  of: Which;
  /** The one that is there now. */
  machine?: Machine;
  onDone?: () => void;
}

export function FindMachine({ of, machine, onDone }: FindMachineProps) {
  const { s: state } = useApp();
  const find = useFindMachine(of, machine, onDone);
  const homeMachines = useHomeMachines(of, !machine);
  const isBusy = find.task !== null;
  // the sample wardrobe has a machine of its own to look at
  const hasExample = !machine && of === 'machine' && state.items.some(item => item.sample);
  return (
    <form className="grid gap-5" onSubmit={find.save}>
      {hasExample && (
        <div className="flex items-center gap-4 border-y py-3 text-sm">
          <Offer
            name="Example machine"
            label="Use example machine"
            isBusy={isBusy}
            onUse={find.takeExample}
          />
        </div>
      )}
      {homeMachines.length > 0 && (
        <ul className="divide-y border-y">
          {homeMachines.map(other => (
            <li key={other.brand + other.model} className="flex items-center gap-4 py-3 text-sm">
              <Offer
                name={getMachineName(other)}
                label={`Use ${other.brand} ${other.model}`}
                isBusy={isBusy}
                onUse={() => find.takeOver(other)}
              />
            </li>
          ))}
        </ul>
      )}
      {able(state, 'read') && (
        <PlatePhoto isReading={find.task === 'photo'} onChoose={find.readPhotos} />
      )}
      {find.error && (
        <p className="text-sm text-destructive" role="alert">
          {find.error}
        </p>
      )}
      <ModelFields of={of} {...find} />
      <SheetFooter>
        <Button type="submit" disabled={isBusy || find.model.trim().length < MIN_MODEL_LENGTH}>
          {able(state, 'search') ? 'Find manual' : 'Save'}
        </Button>
      </SheetFooter>
    </form>
  );
}

const Offer = ({
  name,
  label,
  isBusy,
  onUse,
}: {
  name: string;
  label: string;
  isBusy: boolean;
  onUse: () => void;
}) => (
  <>
    <Icon name="washing" />
    <span className="flex-1">{name}</span>
    <Button size="sm" variant="outline" disabled={isBusy} aria-label={label} onClick={onUse}>
      Use
    </Button>
  </>
);

const PlatePhoto = ({
  isReading,
  onChoose,
}: {
  isReading: boolean;
  onChoose: (files: File[]) => void;
}) => (
  <div className="flex min-h-11 items-center gap-4">
    {isReading ? (
      <Spinner label="Reading photo" />
    ) : (
      <>
        <FileButton onFiles={onChoose} isCamera variant="outline">
          <Icon name="camera" size={18} />
          Take photo
        </FileButton>
        <FileButton onFiles={onChoose} isMultiple variant="outline">
          Choose photo
        </FileButton>
      </>
    )}
  </div>
);

interface ModelFieldsProps extends Model {
  of: Which;
  setBrand: (brand: string) => void;
  setModel: (model: string) => void;
}

const ModelFields = ({ of, brand, setBrand, model, setModel }: ModelFieldsProps) => (
  <div className="grid gap-4 sm:grid-cols-2">
    <Field label="Brand">
      <Input
        value={brand}
        onChange={event => setBrand(event.target.value)}
        maxLength={60}
        placeholder={EXAMPLES[of].brand}
        autoComplete="off"
      />
    </Field>
    <Field label="Model" hint="On the inside of the door">
      <Input
        value={model}
        onChange={event => setModel(event.target.value)}
        maxLength={80}
        required
        minLength={MIN_MODEL_LENGTH}
        placeholder={EXAMPLES[of].model}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
      />
    </Field>
  </div>
);

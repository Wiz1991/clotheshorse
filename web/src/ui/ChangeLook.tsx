// Correcting what was read from the photos. What is changed here stays, also when the photos are read again.
import { useState, type ReactNode } from 'react';
import type { Build } from '../../../shared/types.ts';
import { shapeOf } from '../../../shared/stylist.ts';
import { BUILDS, EYE_COLOURS, HAIR_COLOURS, SKIN_COLOURS, useLook } from '../lib/look.ts';
import { useApp } from '../lib/store.tsx';
import { ColourPoints } from './ColourPoints.tsx';
import { Sheet } from './kit.tsx';
import { Button } from './shadcn/button.tsx';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './shadcn/select.tsx';

const AUTO = 'auto';

export function ChangeLook({ close }: { close: () => void }) {
  const { s } = useApp();
  const { look, save } = useLook();
  const [isTapping, setTapping] = useState(false);
  const face = s.bodyPhotos.find(photo => photo.kind === 'face');
  const measured = shapeOf({ ...s.settings, look: { ...look, build: undefined } }).build;
  const measuredName = BUILDS.find(([kind]) => kind === measured)?.[1];
  const by = (part: 'skin' | 'hair' | 'eyes' | 'build') => ({ ...look.src, [part]: 'you' as const });
  if (isTapping && face) return <ColourPoints photo={face.id} close={() => setTapping(false)} />;
  return (
    <Sheet title="How you look" close={close}>
      <div className="grid gap-5">
        <Swatches label="Skin" value={look.skin} list={SKIN_COLOURS} set={skin => save({ skin, src: by('skin') })} />
        <Swatches label="Hair" value={look.bald ? undefined : look.hair} list={HAIR_COLOURS} set={hair => save({ hair, bald: null, src: by('hair') })}>
          <button type="button" aria-pressed={!!look.bald} onClick={() => save({ bald: look.bald ? null : true, src: by('hair') })} className="h-11 rounded-full border px-3 text-[13px] aria-pressed:bg-primary aria-pressed:text-primary-foreground pointer-fine:h-9">None</button>
        </Swatches>
        <Swatches label="Eyes" value={look.eyes} list={EYE_COLOURS} set={eyes => save({ eyes, src: by('eyes') })} />
        <label className="grid gap-1.5 text-sm">
          Build
          <Select value={look.build ?? AUTO} onValueChange={value => save(value === AUTO ? { build: null, src: { ...look.src, build: undefined } } : { build: value as Build, src: by('build') })}>
            <SelectTrigger aria-label="Build" className="h-11! w-full pointer-fine:h-9!"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={AUTO}>{measuredName ? `From measurements, ${measuredName.toLowerCase()}` : 'Not set'}</SelectItem>
              {BUILDS.map(([kind, name]) => <SelectItem key={kind} value={kind}>{name}</SelectItem>)}
            </SelectContent>
          </Select>
        </label>
        <div className="flex justify-between gap-2">
          {face ? <Button variant="outline" size="sm" onClick={() => setTapping(true)}>Tap in photo</Button> : <span />}
          <Button size="sm" onClick={close}>Done</Button>
        </div>
      </div>
    </Sheet>
  );
}

function Swatches({ label, value, list, set, children }: { label: string; value?: string; list: [string, string][]; set: (hex: string) => void; children?: ReactNode }) {
  const own = value && !list.some(x => x[1] === value) ? [['Measured', value] as [string, string], ...list] : list;
  return <div role="group" aria-label={label}><p className="mb-1.5 text-sm font-medium">{label}</p><div className="flex flex-wrap gap-1.5">{own.map(([name, hex]) => <button type="button" key={hex} title={name} aria-label={name} aria-pressed={hex === value} onClick={() => set(hex)} className="size-11 rounded-full border border-foreground/15 aria-pressed:outline-2 aria-pressed:outline-offset-2 aria-pressed:outline-foreground pointer-fine:size-9" style={{ background: hex }} />)}{children}</div></div>;
}

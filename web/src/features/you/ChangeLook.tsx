// Correcting what was read from the photos. What is changed here stays, also when the photos are read again.
import { useState } from 'react';
import { shapeOf } from '../../../../shared/stylist.ts';
import type { Build } from '../../../../shared/types.ts';
import { Button } from '../../components/ui/button.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../../components/ui/select.tsx';
import { useApp } from '../../lib/store.tsx';
import { ColourPoints } from '../fit-style/ColourPoints.tsx';
import { BUILDS, EYE_COLOURS, HAIR_COLOURS, SKIN_COLOURS } from '../fit-style/look-colours.ts';
import { useLook } from '../fit-style/use-look.ts';
import { ColourSwatches } from './ColourSwatches.tsx';

export function ChangeLook({ close }: { close: () => void }) {
  const { s: state } = useApp();
  const { look, save } = useLook();
  const [isTapping, setIsTapping] = useState(false);
  const face = state.bodyPhotos.find(photo => photo.kind === 'face');
  const markOwn = (part: 'skin' | 'hair' | 'eyes') => ({ ...look.src, [part]: 'you' as const });
  if (isTapping && face) {
    return <ColourPoints photoId={face.id} close={() => setIsTapping(false)} />;
  }
  return (
    <Sheet title="How you look" close={close}>
      <div className="grid gap-5">
        <ColourSwatches
          label="Skin"
          value={look.skin}
          colours={SKIN_COLOURS}
          onChange={skin => save({ skin, src: markOwn('skin') })}
        />
        <ColourSwatches
          label="Hair"
          value={look.bald ? undefined : look.hair}
          colours={HAIR_COLOURS}
          onChange={hair => save({ hair, bald: null, src: markOwn('hair') })}
        >
          <NoHairButton
            isOn={!!look.bald}
            onClick={() => save({ bald: look.bald ? null : true, src: markOwn('hair') })}
          />
        </ColourSwatches>
        <ColourSwatches
          label="Eyes"
          value={look.eyes}
          colours={EYE_COLOURS}
          onChange={eyes => save({ eyes, src: markOwn('eyes') })}
        />
        <BuildSelect />
        <div className="flex justify-between gap-2">
          {face ? (
            <Button variant="outline" size="sm" onClick={() => setIsTapping(true)}>
              Tap in photo
            </Button>
          ) : (
            <span />
          )}
          <Button size="sm" onClick={close}>
            Done
          </Button>
        </div>
      </div>
    </Sheet>
  );
}

const NoHairButton = ({ isOn, onClick }: { isOn: boolean; onClick: () => void }) => (
  <button
    type="button"
    aria-pressed={isOn}
    onClick={onClick}
    className="h-11 rounded-full border px-3 text-[13px] aria-pressed:bg-primary aria-pressed:text-primary-foreground pointer-fine:h-9"
  >
    None
  </button>
);

/** Follow the measurements. */
const AUTO = 'auto';

function BuildSelect() {
  const { s: state } = useApp();
  const { look, save } = useLook();
  const measured = shapeOf({ ...state.settings, look: { ...look, build: undefined } }).build;
  const measuredName = BUILDS.find(([build]) => build === measured)?.[1];
  const choose = (value: string) =>
    save(
      value === AUTO
        ? { build: null, src: { ...look.src, build: undefined } }
        : { build: value as Build, src: { ...look.src, build: 'you' } },
    );
  return (
    <label className="grid gap-1.5 text-sm">
      Build
      <Select value={look.build ?? AUTO} onValueChange={choose}>
        <SelectTrigger aria-label="Build" className="h-11! w-full pointer-fine:h-9!">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={AUTO}>
            {measuredName ? `From measurements, ${measuredName.toLowerCase()}` : 'Not set'}
          </SelectItem>
          {BUILDS.map(([build, name]) => (
            <SelectItem key={build} value={build}>
              {name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </label>
  );
}

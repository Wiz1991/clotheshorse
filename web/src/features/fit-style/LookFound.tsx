import { shapeOf } from '../../../../shared/stylist.ts';
import type { Look, State } from '../../../../shared/types.ts';
import { useApp } from '../../lib/store.tsx';
import { BUILDS, EYE_COLOURS, HAIR_COLOURS, nameColour, SKIN_COLOURS } from './look-colours.ts';

interface KnownPart {
  label: string;
  /** Missing while it is not known. */
  words?: string;
  hex?: string;
}

function describeHair({ bald, hair }: Look): KnownPart {
  if (bald) {
    return { label: 'Hair', words: 'None' };
  }
  return { label: 'Hair', words: hair && nameColour(hair, HAIR_COLOURS), hex: hair };
}

function listKnownParts(settings: State['settings']): KnownPart[] {
  const { look } = settings;
  const { skin, eyes } = look;
  const { build } = shapeOf(settings);
  const parts: KnownPart[] = [
    { label: 'Skin', words: skin && nameColour(skin, SKIN_COLOURS), hex: skin },
    describeHair(look),
    { label: 'Eyes', words: eyes && nameColour(eyes, EYE_COLOURS), hex: eyes },
    { label: 'Build', words: BUILDS.find(([kind]) => kind === build)?.[1] },
  ];
  return parts.filter(({ words }) => words);
}

/** Skin, hair, eyes and build, as far as they are known. */
export function LookFound() {
  const { s: state } = useApp();
  const parts = listKnownParts(state.settings);
  if (!parts.length) {
    return null;
  }
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm" aria-label="What is known">
      {parts.map(({ label, words, hex }) => (
        <div key={label} className={hex ? 'relative pl-11' : undefined}>
          <dt className="text-[13px] text-muted-foreground">{label}</dt>
          <dd>
            {hex && (
              <span
                className="absolute top-1/2 left-0 size-8 -translate-y-1/2 rounded-full border border-foreground/15"
                style={{ background: hex }}
              />
            )}
            {words}
          </dd>
        </div>
      ))}
    </dl>
  );
}

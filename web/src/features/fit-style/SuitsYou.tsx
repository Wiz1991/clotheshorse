// The colours and shapes that suit the person, and those to avoid.
import type { ReactNode } from 'react';
import { TONES } from '../../../../shared/stylist.ts';
import type { Tone } from '../../../../shared/types.ts';
import { SectionHeading } from '../../components/SectionHeading.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';

const Group = ({ title, children }: { title: string; children: ReactNode }) => (
  <div>
    <p className="mb-2 text-sm text-muted-foreground">{title}</p>
    {children}
  </div>
);

export interface ColoursSectionProps {
  best: Tone[];
  worst: Tone[];
  /** Missing without a photo of the face. */
  onCompare?: () => void;
}

export const ColoursSection = ({ best, worst, onCompare }: ColoursSectionProps) => (
  <section>
    <SectionHeading title="Colours">
      {onCompare && (
        <Button variant="outline" size="sm" onClick={onCompare}>
          Compare
        </Button>
      )}
    </SectionHeading>
    {best.length || worst.length ? (
      <div className="grid gap-5">
        <ToneGroup title="Suit you" tones={best} />
        <ToneGroup title="Avoid" tones={worst} />
      </div>
    ) : (
      <p className="text-sm text-muted-foreground">Shown once your photos are read</p>
    )}
  </section>
);

const ToneGroup = ({ title, tones }: { title: string; tones: Tone[] }) =>
  tones.length > 0 && (
    <Group title={title}>
      <ul className="grid grid-cols-4 gap-x-2 gap-y-3 sm:grid-cols-6">
        {tones.map(tone => (
          <li key={tone} className="text-xs">
            <span
              className="mb-1.5 block aspect-[3/2] border border-foreground/10"
              style={{ background: TONES[tone].hex }}
            />
            {TONES[tone].name}
          </li>
        ))}
      </ul>
    </Group>
  );

export interface ShapesSectionProps {
  suits: string[];
  avoid: string[];
}

export const ShapesSection = ({ suits, avoid }: ShapesSectionProps) =>
  (suits.length > 0 || avoid.length > 0) && (
    <section>
      <SectionHeading title="Shapes" />
      <div className="grid gap-5 sm:grid-cols-2">
        <ShapeGroup title="Suit you" icon="ok" shapes={suits} />
        <ShapeGroup title="Avoid" icon="bad" shapes={avoid} />
      </div>
    </section>
  );

interface ShapeGroupProps {
  title: string;
  icon: 'ok' | 'bad';
  shapes: string[];
}

const ShapeGroup = ({ title, icon, shapes }: ShapeGroupProps) =>
  shapes.length > 0 && (
    <Group title={title}>
      <ul className="grid gap-2 text-sm">
        {shapes.map(shape => (
          <li key={shape} className="flex items-center gap-2">
            <Icon name={icon} size={16} />
            {shape}
          </li>
        ))}
      </ul>
    </Group>
  );

// The style profile: colouring, build, age, likes. Everything the stylist concludes from it is shown here, so it can be corrected.

import { type ReactNode, useMemo, useState } from 'react';
import { guide, ruleName as nameRule, person, TONES } from '../../../../shared/stylist.ts';
import { type StyleRule, type Tone } from '../../../../shared/types.ts';
import { SectionHeading } from '../../components/SectionHeading.tsx';
import { Button } from '../../components/ui/button.tsx';
import { FIELD_BOX } from '../../components/ui/field-classes.ts';
import { Icon } from '../../components/ui/Icon.tsx';
import { IconButton } from '../../components/ui/IconButton.tsx';
import { SegmentedControl } from '../../components/ui/SegmentedControl.tsx';
import { cn } from '../../lib/cn.ts';
import { useApp } from '../../lib/store.tsx';
import { able as canDo } from '../../lib/words.ts';
import { BodyPhotos } from '../body/BodyPhotos.tsx';
import { NumberInput } from '../garment/form/NumberInput.tsx';
import { ChangeLook } from '../you/ChangeLook.tsx';
import { YourStyle } from '../you/YourStyle.tsx';
import { CompareColours } from './CompareColours.tsx';
import { LikedLooks } from './LikedLooks.tsx';
import { LikeToWear } from './LikeToWear.tsx';
import { LOOK_PHOTOS, LookReading } from './LookReading.tsx';
import { RuleSheet } from './RuleSheet.tsx';
import { StylistAdvice } from './StylistAdvice.tsx';
import { useLook } from './use-look.ts';

// The colours and shapes that suit the person, and those to avoid.

const Group = ({ title, children }: { title: string; children: ReactNode }) => (
  <div>
    <p className="mb-2 text-sm text-muted-foreground">{title}</p>
    {children}
  </div>
);

interface ColoursSectionProps {
  best: Tone[];
  worst: Tone[];
  /** Missing without a photo of the face. */
  onCompare?: () => void;
}

const ColoursSection = ({ best, worst, onCompare }: ColoursSectionProps) => (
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

interface ShapesSectionProps {
  suits: string[];
  avoid: string[];
}

const ShapesSection = ({ suits, avoid }: ShapesSectionProps) =>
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

const FIRST_YEAR = 1920;
const YOUNGEST = 13;

function AgeSection() {
  const { look, save } = useLook();
  return (
    <section>
      <SectionHeading title="Age" />
      <div className="grid grid-cols-2 gap-4">
        <BirthYear
          key={look.born}
          saved={look.born}
          onSave={born => save({ born: born ?? null })}
        />
        <div className="col-span-full grid justify-items-start gap-1.5 text-sm">
          <span className="font-medium">People think I am</span>
          <SegmentedControl
            label="People think I am"
            value={look.seems ?? 'same'}
            onChange={seems => save({ seems: seems === 'same' ? null : seems })}
            options={[
              ['younger', 'Younger'],
              ['same', 'My age'],
              ['older', 'Older'],
            ]}
          />
        </div>
      </div>
    </section>
  );
}

interface BirthYearProps {
  saved?: number;
  onSave: (year?: number) => void;
}

function BirthYear({ saved, onSave }: BirthYearProps) {
  const [year, setYear] = useState(saved);
  const lastYear = new Date().getFullYear() - YOUNGEST;
  const isImpossible = year !== undefined && (year < FIRST_YEAR || year > lastYear);
  const finish = () => {
    if (year !== saved && !isImpossible) {
      onSave(year);
    }
  };
  return (
    <label className="grid content-start gap-1.5 text-sm">
      Birth year
      <NumberInput
        className={cn(FIELD_BOX, 'aria-invalid:border-destructive')}
        inputMode="numeric"
        value={year}
        onChange={setYear}
        onBlurCapture={finish}
        onKeyDown={event => {
          if (event.key === 'Enter') {
            finish();
          }
        }}
        aria-invalid={isImpossible}
        placeholder="1999"
      />
    </label>
  );
}

/** What they never want to wear, and what they want more of. */
function RulesSection({ onAdd }: { onAdd: () => void }) {
  const { look, save } = useLook();
  const rules = look.rules ?? [];
  const remove = (id: string) => save({ rules: rules.filter(rule => rule.id !== id) }, 'Removed');
  return (
    <section>
      <SectionHeading title="Likes and dislikes">
        <Button variant="outline" size="sm" onClick={onAdd}>
          <Icon name="plus" size={16} />
          Add
        </Button>
      </SectionHeading>
      {rules.length > 0 && (
        <ul className="divide-y border-y">
          {rules.map(rule => (
            <RuleRow key={rule.id} rule={rule} onRemove={() => remove(rule.id)} />
          ))}
        </ul>
      )}
    </section>
  );
}

function RuleRow({ rule, onRemove }: { rule: StyleRule; onRemove: () => void }) {
  const name = nameRule(rule);
  const isLoved = rule.say === 'love';
  return (
    <li className="flex min-h-12 items-center gap-3 text-sm">
      <Icon name={isLoved ? 'up' : 'down'} size={18} />
      <span className="flex-1">
        {name}
        <span className="sr-only">{isLoved ? ', more of this' : ', never'}</span>
      </span>
      <IconButton
        icon="close"
        label={`Remove ${name.toLowerCase()}`}
        iconSize={16}
        onClick={onRemove}
      />
    </li>
  );
}

// How the person looks: two photos go in, one press reads skin, hair, eyes and build. Nobody has to pick their own skin colour; the pickers are only behind Change.

const YourLook = () => (
  <section aria-label="How you look">
    <SectionHeading title="How you look">
      <ChangeButton />
    </SectionHeading>
    <div className="grid gap-4">
      <BodyPhotos kinds={LOOK_PHOTOS} className="max-w-72 grid-cols-2" />
      <LookReading />
    </div>
  </section>
);

function ChangeButton() {
  const { s: state } = useApp();
  const { look } = useLook();
  const [isOpen, setIsOpen] = useState(false);
  const isKnown = !!(look.skin || look.hair || look.eyes || look.build);
  // first the photos
  if (!isKnown && canDo(state, 'read')) {
    return null;
  }
  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setIsOpen(true)}>
        <Icon name="edit" size={16} />
        Change
      </Button>
      {isOpen && <ChangeLook close={() => setIsOpen(false)} />}
    </>
  );
}

export function FitStyleScreen() {
  const { s: state } = useApp();
  const { look } = useLook();
  const { advice, bodyPhotos, items, settings } = state;
  const [openSheet, setOpenSheet] = useState<'compare' | 'rule' | null>(null);
  const advised = useMemo(() => guide(person(items, settings)), [items, settings]);
  const face = bodyPhotos.find(photo => photo.kind === 'face');
  const closeSheet = () => setOpenSheet(null);
  return (
    <div className="grid items-start gap-12 lg:grid-cols-2 lg:gap-16">
      <div className="grid gap-12">
        <YourStyle />
        <YourLook />
        <AgeSection />
        <LikeToWear key={look.note} />
      </div>
      <div className="grid gap-12">
        <ColoursSection
          best={advised.best}
          worst={advised.worst}
          onCompare={face && (() => setOpenSheet('compare'))}
        />
        <ShapesSection
          suits={advice?.suits?.length ? advice.suits : advised.yes}
          avoid={advice?.avoid?.length ? advice.avoid : advised.no}
        />
        <LikedLooks />
        <RulesSection onAdd={() => setOpenSheet('rule')} />
        <StylistAdvice />
      </div>
      {openSheet === 'compare' && face && <CompareColours photoId={face.id} close={closeSheet} />}
      {openSheet === 'rule' && <RuleSheet close={closeSheet} />}
    </div>
  );
}

// The style profile: colouring, build, age, likes. Everything the stylist concludes from it is shown here, so it can be corrected.
import { useMemo, useState } from 'react';
import { guide, person } from '../../../../shared/stylist.ts';
import { useApp } from '../../lib/store.tsx';
import { YourStyle } from '../../ui/YourStyle.tsx';
import { AgeSection } from './AgeSection.tsx';
import { CompareColours } from './CompareColours.tsx';
import { LikedLooks } from './LikedLooks.tsx';
import { LikeToWear } from './LikeToWear.tsx';
import { RuleSheet } from './RuleSheet.tsx';
import { RulesSection } from './RulesSection.tsx';
import { StylistAdvice } from './StylistAdvice.tsx';
import { ColoursSection, ShapesSection } from './SuitsYou.tsx';
import { useLook } from './use-look.ts';
import { YourLook } from './YourLook.tsx';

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

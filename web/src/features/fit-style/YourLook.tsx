// How the person looks: two photos go in, one press reads skin, hair, eyes and build. Nobody has to pick their own skin colour; the pickers are only behind Change.
import { useState } from 'react';
import { SectionHeading } from '../../components/SectionHeading.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { useApp } from '../../lib/store.tsx';
import { able as canDo } from '../../lib/words.ts';
import { ChangeLook } from '../../ui/ChangeLook.tsx';
import { BodyPhotos } from '../body/BodyPhotos.tsx';
import { LOOK_PHOTOS, LookReading } from './LookReading.tsx';
import { useLook } from './use-look.ts';

export const YourLook = () => (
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

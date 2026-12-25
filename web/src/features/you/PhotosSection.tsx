import type { TryOn } from '../../../../shared/types.ts';
import { Button } from '../../components/ui/button.tsx';
import { EmptyState } from '../../components/ui/EmptyState.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { useApp } from '../../lib/store.tsx';
import { able } from '../../lib/words.ts';
import { BodyPhotos } from '../body/BodyPhotos.tsx';
import { StudioPhoto } from '../body/StudioPhoto.tsx';
import { TakePhotos } from '../body/TakePhotos.tsx';
import { TriedOn } from '../try-on/TriedOn.tsx';
import { listOwnTryOns } from '../try-on/try-ons.ts';
import { TitledSection } from './TitledSection.tsx';

/** Photos of the person, and what they tried on. */
export function PhotosSection() {
  const { s: state } = useApp();
  const tryOns = listOwnTryOns(state);
  const canTryOn = able(state, 'tryon');
  return (
    <div className="grid gap-8">
      <section aria-label="Your photos" className="grid gap-3">
        <h2 className="sr-only">Your photos</h2>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-prose text-[15px] text-muted-foreground">
            Fitted clothes, plain wall, daylight. Phone at waist height, 3 m away. They stay on your
            server until you ask for a try-on or advice.
          </p>
          <TakePhotos />
        </div>
        <BodyPhotos />
      </section>
      {canTryOn && (
        <TitledSection title="Studio photo">
          <StudioPhoto />
        </TitledSection>
      )}
      {(canTryOn || tryOns.length > 0) && (
        <TitledSection title="Tried on" action={canTryOn && <TryOnLink />}>
          <TryOnGrid tryOns={tryOns} />
        </TitledSection>
      )}
    </div>
  );
}

const TryOnLink = () => (
  <Button asChild variant="outline">
    <a href="#tryon">
      <Icon name="person" size={18} />
      Try on
    </a>
  </Button>
);

function TryOnGrid({ tryOns }: { tryOns: TryOn[] }) {
  if (!tryOns.length) {
    return <EmptyState title="Nothing yet" drawing="mirror" />;
  }
  return (
    <ul className="grid grid-cols-3 gap-x-2 gap-y-4 sm:grid-cols-5">
      {tryOns.map(tryOn => (
        <li key={tryOn.id} className="min-w-0">
          <a href={`#tryon-/${encodeURIComponent(tryOn.id)}`} className="block no-underline">
            <TriedOn tried={tryOn} className="aspect-[2/3]" />
          </a>
        </li>
      ))}
    </ul>
  );
}

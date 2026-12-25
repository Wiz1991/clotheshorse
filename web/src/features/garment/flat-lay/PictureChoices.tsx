import type { ReactNode } from 'react';
import type { FlatLay } from '../../../../../shared/types.ts';
import { Button } from '../../../components/ui/button.tsx';
import { StateIcon } from '../../../components/ui/StateIcon.tsx';
import { getMediaUrl } from '../../../lib/garment.ts';
import type { GarmentView } from '../garment-views.ts';

type Candidate = FlatLay['candidates'][number];

const isFaithful = (candidate: Candidate) => candidate.checks.every(check => check.ok);

export interface PictureChoicesProps {
  /** The real picture. */
  photo: GarmentView;
  candidates: Candidate[];
  hasTitle: boolean;
  isBusy: boolean;
  /** Nothing keeps the real picture. */
  onChoose: (media: string | null) => void;
}

/** The real picture beside the made ones. */
export function PictureChoices(props: PictureChoicesProps) {
  const { photo, candidates, hasTitle, isBusy, onChoose } = props;
  const best = candidates.find(isFaithful);
  const nameCandidate = (index: number) =>
    candidates.length > 1 ? `Product picture ${index + 1}` : 'Product picture';
  return (
    <section aria-label="Choose the picture">
      {hasTitle && <h2 className="mb-3 text-base font-medium">Main picture</h2>}
      <div className="grid grid-cols-2 gap-x-2 gap-y-6 sm:grid-cols-3">
        <PictureChoice mediaId={photo.id} name={photo.name}>
          <Button variant="outline" size="sm" disabled={isBusy} onClick={() => onChoose(null)}>
            Keep
          </Button>
        </PictureChoice>
        {candidates.map((candidate, index) => (
          <PictureChoice
            key={candidate.media}
            mediaId={candidate.media}
            name={nameCandidate(index)}
            tag="AI image"
            checks={candidate.checks}
          >
            <Button
              variant={candidate === best ? 'default' : 'outline'}
              size="sm"
              disabled={isBusy}
              onClick={() => onChoose(candidate.media)}
            >
              Use
            </Button>
          </PictureChoice>
        ))}
      </div>
    </section>
  );
}

interface PictureChoiceProps {
  mediaId: string;
  name: string;
  tag?: string;
  checks?: Candidate['checks'];
  children: ReactNode;
}

const PictureChoice = ({ mediaId, name, tag, checks = [], children }: PictureChoiceProps) => (
  <figure className="grid content-start gap-2 text-sm">
    <div className="relative aspect-[4/5] bg-tile">
      <img className="size-full object-contain p-[5%]" src={getMediaUrl(mediaId, 640)} alt={name} />
      {tag && (
        <span className="absolute bottom-2 left-2 bg-white px-1.5 py-0.5 text-xs text-neutral-900">
          {tag}
        </span>
      )}
    </div>
    <figcaption>{name}</figcaption>
    {checks.length > 0 && (
      <ul className="grid gap-1">
        {checks.map(check => (
          <CheckLine key={check.name} check={check} />
        ))}
      </ul>
    )}
    <div>{children}</div>
  </figure>
);

/** Only what differs from the real thing is worth reading. */
const CheckLine = ({ check }: { check: Candidate['checks'][number] }) => (
  <li className="grid grid-cols-[18px_minmax(0,1fr)] text-[13px]">
    <StateIcon state={check.ok ? 'ok' : 'warn'} />
    <span>
      {check.name}
      {!check.ok && check.note && <span className="block text-muted-foreground">{check.note}</span>}
    </span>
  </li>
);

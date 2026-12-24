// How the person looks: two photos go in, one press reads skin, hair, eyes and build. Nobody has to pick their own skin colour; the pickers are only behind Change.
import { useState } from 'react';
import { shapeOf } from '../../../shared/stylist.ts';
import { BUILDS, EYE_COLOURS, HAIR_COLOURS, SKIN_COLOURS, colourName, useLook } from '../lib/look.ts';
import type { Kind } from '../lib/pose.ts';
import { useApp } from '../lib/store.tsx';
import { able } from '../lib/words.ts';
import { BodyPhotos } from './BodyPhotos.tsx';
import { ChangeLook } from './ChangeLook.tsx';
import { useWhere } from './Confirm.tsx';
import { Icon, Spinner } from './kit.tsx';
import { Head } from './Pieces.tsx';
import { Button } from './shadcn/button.tsx';

const PHOTOS: Kind[] = ['face', 'front'];

export function YourLook() {
  return (
    <section aria-label="How you look">
      <Head title="How you look"><ChangeButton /></Head>
      <div className="grid gap-4">
        <BodyPhotos kinds={PHOTOS} className="max-w-72 grid-cols-2" />
        <LookReading />
      </div>
    </section>
  );
}

/** The button that reads the photos, who gets them, and what was found. */
export function LookReading() {
  const { s, act } = useApp();
  const { look } = useLook();
  const [isReading, setReading] = useState(false);
  const [problem, setProblem] = useState('');
  const has = (kind: Kind) => s.bodyPhotos.some(photo => photo.kind === kind);
  const canRead = able(s, 'read') && PHOTOS.some(has);
  const service = useWhere(canRead)?.read;
  const isKnown = !!(look.skin || look.eyes || look.build);
  const sent = has('face') && has('front') ? 'Your selfie and full-length photo go' : has('face') ? 'Your selfie goes' : 'Your full-length photo goes';
  const parts = has('face') && has('front') ? 'skin, hair, eyes and build' : has('face') ? 'skin, hair and eyes' : 'build';

  const read = async () => {
    setReading(true);
    setProblem('');
    const answer = await act<{ problem?: string }>('POST', '/api/style/read', undefined, 'Read');
    setProblem(answer?.data?.problem ?? '');
    setReading(false);
  };

  return (
    <div className="grid gap-3">
      <LookFound />
      {problem && <p className="text-sm text-destructive" role="alert">{problem}</p>}
      {canRead && (isReading ? <Spinner label="Reading your photos" /> : (
        <div className="grid justify-items-start gap-2">
          <Button variant={isKnown ? 'outline' : 'default'} size={isKnown ? 'sm' : 'default'} disabled={!service} onClick={read}>{isKnown ? 'Read again' : 'Read my photos'}</Button>
          {service && <p className="text-[13px] text-muted-foreground">Finds your {parts}. {sent} to {service} for this.</p>}
        </div>
      ))}
      {able(s, 'read') && !has('face') && !look.skin && <p className="text-[13px] text-muted-foreground">Add a selfie to find your colours</p>}
      {able(s, 'read') && has('face') && !has('front') && !look.build && <p className="text-[13px] text-muted-foreground">Add a full-length photo to find your build</p>}
    </div>
  );
}

function LookFound() {
  const { s } = useApp();
  const { look } = useLook();
  const build = shapeOf(s.settings).build;
  const found: [label: string, words: string | undefined, hex?: string][] = [
    ['Skin', look.skin && colourName(look.skin, SKIN_COLOURS), look.skin],
    ['Hair', look.bald ? 'None' : look.hair && colourName(look.hair, HAIR_COLOURS), look.bald ? undefined : look.hair],
    ['Eyes', look.eyes && colourName(look.eyes, EYE_COLOURS), look.eyes],
    ['Build', BUILDS.find(([kind]) => kind === build)?.[1]],
  ];
  const known = found.filter(([, words]) => words);
  if (!known.length) return null;
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm" aria-label="What is known">
      {known.map(([label, words, hex]) => (
        <div key={label} className={hex ? 'relative pl-11' : undefined}>
          <dt className="text-[13px] text-muted-foreground">{label}</dt>
          <dd>{hex && <span className="absolute top-1/2 left-0 size-8 -translate-y-1/2 rounded-full border border-foreground/15" style={{ background: hex }} />}{words}</dd>
        </div>
      ))}
    </dl>
  );
}

function ChangeButton() {
  const { s } = useApp();
  const { look } = useLook();
  const [isOpen, setOpen] = useState(false);
  const isKnown = !!(look.skin || look.hair || look.eyes || look.build);
  if (!isKnown && able(s, 'read')) return null; // first the photos
  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}><Icon k="edit" size={16} />Change</Button>
      {isOpen && <ChangeLook close={() => setOpen(false)} />}
    </>
  );
}

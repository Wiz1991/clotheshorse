import { useEffect, useState } from 'react';
import { Button } from '../../../components/ui/button.tsx';
import { Sheet } from '../../../components/ui/Sheet.tsx';
import { go } from '../../../lib/route.ts';
import type { Drafts } from '../drafts/use-drafts.ts';
import {
  addMany,
  addMore,
  addShot,
  findOpenGarment,
  MOST_AT_ONCE,
  MOST_OF_A_KIND,
  SHOTS,
  type ShotKind,
} from '../photo-queue/index.ts';

interface ArrivalSheetProps {
  files: File[];
  onSameGarment: () => void;
  onOneEach: () => void;
  close: () => void;
}

/** A few photos came together: is that one garment, or one each? */
const ArrivalSheet = ({ files, onSameGarment, onOneEach, close }: ArrivalSheetProps) => (
  <Sheet title={`${files.length} photos`} close={close}>
    <FilePreviews files={files} />
    <div className="flex flex-wrap justify-end gap-2">
      <Button variant="outline" onClick={onSameGarment}>
        Same item
      </Button>
      <Button onClick={onOneEach}>One item each</Button>
    </div>
  </Sheet>
);

function FilePreviews({ files }: { files: File[] }) {
  const [urls, setUrls] = useState<string[]>([]);
  useEffect(() => {
    const created = files.map(file => URL.createObjectURL(file));
    setUrls(created);
    return () => created.forEach(url => URL.revokeObjectURL(url));
  }, [files]);
  return (
    <div className="grid grid-cols-4 gap-2">
      {urls.map(url => (
        <img key={url} src={url} alt="" className="aspect-[4/5] w-full bg-tile object-cover" />
      ))}
    </div>
  );
}

export type Say = Drafts['say'];
export type TakeFiles = (files: File[], kind?: ShotKind) => void;

/** The name counts too: a phone does not always say what a HEIC file is. */
const isPicture = (file: File) =>
  file.type.startsWith('image/') || /\.(jpe?g|png|webp|hei[cf])$/i.test(file.name);

/** A second photo is of the care label far more often than of the cloth. */
const LIKELY_ORDER: ShotKind[] = ['front', 'label', 'texture', 'back'];

const listMissingShots = () => {
  const garment = findOpenGarment();
  return LIKELY_ORDER.filter(kind => !garment?.shots[kind]);
};

/** All of one garment: the one that is being photographed, or a new one. Gives back how many had no place. */
function addToOneGarment(files: File[]) {
  const kinds = listMissingShots();
  let garmentId = findOpenGarment()?.id;
  files.slice(0, kinds.length).forEach((file, index) => {
    garmentId = addShot(kinds[index], file, garmentId);
  });
  return Math.max(0, files.length - kinds.length);
}

/** Files that arrive several at a time: into the garment being photographed, or one garment each. */
export function useArrivals(say: Say) {
  const [asked, setAsked] = useState<File[] | null>(null);
  const addOneEach = (files: File[]) => {
    const leftOut = addMany(files);
    if (leftOut) {
      say(`${MOST_AT_ONCE} at once, ${leftOut} left out`);
    }
    go('add');
  };
  const take: TakeFiles = (files, kind) => {
    const pictures = files.filter(isPicture);
    if (!pictures.length) {
      if (files.length) {
        say('Only photos work here', { bad: true });
      }
    } else if (kind && kind !== 'front') {
      const leftOut = addMore(kind, pictures);
      if (leftOut) {
        say(`${MOST_OF_A_KIND} at most, ${leftOut} left out`);
      }
    } else if (pictures.length === 1) {
      addShot(kind ?? listMissingShots()[0] ?? 'front', pictures[0]);
    } else if (pictures.length > SHOTS.length) {
      addOneEach(pictures);
    } else {
      setAsked(pictures);
    }
  };
  const sheet = asked && (
    <ArrivalSheet
      files={asked}
      close={() => setAsked(null)}
      onSameGarment={() => {
        const leftOut = addToOneGarment(asked);
        if (leftOut) {
          say(`${leftOut} left out, all four photos are there`, { bad: true });
        }
        setAsked(null);
        if (!location.hash.startsWith('#add-photos')) {
          go('add-photos');
        }
      }}
      onOneEach={() => {
        addOneEach(asked);
        setAsked(null);
      }}
    />
  );
  return { take, sheet };
}

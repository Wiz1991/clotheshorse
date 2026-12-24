import { useEffect, useState } from 'react';
import { Button } from '../../../components/ui/button.tsx';
import { Sheet } from '../../../components/ui/Sheet.tsx';

export interface ArrivalSheetProps {
  files: File[];
  onSameGarment: () => void;
  onOneEach: () => void;
  close: () => void;
}

/** A few photos came together: is that one garment, or one each? */
export const ArrivalSheet = ({ files, onSameGarment, onOneEach, close }: ArrivalSheetProps) => (
  <Sheet title={`${files.length} photos`} close={close}>
    <FilePreviews files={files} />
    <div className="flex flex-wrap justify-end gap-2">
      <Button type="button" variant="outline" onClick={onSameGarment}>
        Same item
      </Button>
      <Button type="button" onClick={onOneEach}>
        One item each
      </Button>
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

import type { Item } from '../../../../shared/types.ts';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { useApp } from '../../lib/store.tsx';
import { able as canDo } from '../../lib/words.ts';
import { PhotoInput } from './PhotoInput.tsx';
import { usePhotoUpload } from './use-photo-upload.ts';

/** Offered until the label was photographed, or what is on it is known. */
export function ScanLabelButton({ item }: { item: Item }) {
  const { s: state } = useApp();
  const { step, upload } = usePhotoUpload(item);
  if (step) {
    return (
      <p className="text-sm text-muted-foreground" role="status">
        {step}
      </p>
    );
  }
  const isRead = item.src.comp === 'label' && item.comp.length > 0;
  if (item.photos.label || isRead || !canDo(state, 'read')) {
    return null;
  }
  return (
    <Button asChild variant="outline" size="sm" className="relative justify-self-start">
      <label>
        <Icon name="camera" size={16} />
        Scan label
        <PhotoInput isMultiple label="Scan label" onPick={files => upload('label', files)} />
      </label>
    </Button>
  );
}

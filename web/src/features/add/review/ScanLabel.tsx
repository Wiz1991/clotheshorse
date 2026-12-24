import type { Draft, Item } from '../../../../../shared/types.ts';
import { FileButton } from '../../../components/FileButton.tsx';
import { Button } from '../../../components/ui/button.tsx';
import { Icon } from '../../../components/ui/Icon.tsx';
import { Spinner } from '../../../components/ui/Spinner.tsx';
import { StateIcon } from '../../../components/ui/StateIcon.tsx';
import { isMaterialKnown } from '../drafts/known-facts.ts';
import { useLabelPhoto } from './use-label-photo.ts';

export interface ScanLabelProps {
  draft: Draft;
  item: Partial<Item>;
}

/** What it is made of is only believed from a label, a shop page or the person. So the one thing worth doing now is offered right there. */
export function ScanLabel({ draft, item }: ScanLabelProps) {
  const label = useLabelPhoto(draft);
  const { held } = label;
  const progress = label.progress || draft.step;
  if (progress) {
    return <Spinner label={progress} />;
  }
  if (isMaterialKnown(item)) {
    return null;
  }
  if (!held) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <FileButton size="sm" variant="outline" onFiles={label.take}>
          <Icon name="camera" size={16} />
          Scan label
        </FileButton>
        {item.photos?.label && <span className="text-[13px] text-warn">Label not readable</span>}
      </div>
    );
  }
  return (
    <div className="flex items-center gap-3">
      <img src={held.url} alt="Label photo" className="h-20 w-16 bg-tile object-cover" />
      <div className="grid gap-2 text-sm">
        <p className="flex items-center gap-2" role="status">
          <StateIcon state="warn" />
          {held.reason}
        </p>
        <div className="flex flex-wrap gap-2">
          <FileButton isCamera size="sm" variant="outline" onFiles={label.take}>
            Retake
          </FileButton>
          <Button type="button" size="sm" variant="outline" onClick={() => label.send(held.file)}>
            Use anyway
          </Button>
        </div>
      </div>
    </div>
  );
}

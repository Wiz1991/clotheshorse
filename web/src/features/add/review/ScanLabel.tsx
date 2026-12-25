import type { Draft, Item } from '../../../../../shared/types.ts';
import { FileButton } from '../../../components/FileButton.tsx';
import { Button } from '../../../components/ui/button.tsx';
import { Icon } from '../../../components/ui/Icon.tsx';
import { Spinner } from '../../../components/ui/Spinner.tsx';
import { StateIcon } from '../../../components/ui/StateIcon.tsx';
import { useApp } from '../../../lib/store.tsx';
import { able as canDo } from '../../../lib/words.ts';
import { isMaterialKnown } from '../drafts/known-facts.ts';
import { useLabelPhoto } from './use-label-photo.ts';

interface ScanLabelProps {
  draft: Draft;
  item: Partial<Item>;
}

/** What it is made of is only believed from a label, a shop page or the person. So the one thing worth doing now is offered right there. A label can have more parts than were photographed. */
export function ScanLabel({ draft, item }: ScanLabelProps) {
  const { s: state } = useApp();
  const label = useLabelPhoto(draft);
  const { held } = label;
  const progress = label.progress || draft.step;
  if (progress) {
    return <Spinner label={progress} />;
  }
  if (!canDo(state, 'read')) {
    return (
      <p className="text-[13px] text-muted-foreground">
        Labels are not read on this server. Enter fibres and care by hand.
      </p>
    );
  }
  if (!held) {
    const isRead = isMaterialKnown(item);
    return (
      <div className="flex flex-wrap items-center gap-3">
        <FileButton isMultiple size="sm" variant="outline" onFiles={label.take}>
          <Icon name="camera" size={16} />
          {item.photos?.label ? 'Add label' : 'Scan label'}
        </FileButton>
        {item.photos?.label && !isRead && (
          <span className="text-[13px] text-warn">Label not readable</span>
        )}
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
          <Button type="button" size="sm" variant="outline" onClick={() => label.send(held.files)}>
            Use anyway
          </Button>
        </div>
      </div>
    </div>
  );
}

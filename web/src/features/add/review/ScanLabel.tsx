import { useEffect, useState } from 'react';
import type { Draft, Item } from '../../../../../shared/types.ts';
import { FileButton } from '../../../components/FileButton.tsx';
import { Button } from '../../../components/ui/button.tsx';
import { Icon } from '../../../components/ui/Icon.tsx';
import { Spinner } from '../../../components/ui/Spinner.tsx';
import { StateIcon } from '../../../components/ui/StateIcon.tsx';
import { api } from '../../../lib/api.ts';
import { checkFile, findAdvice, prepareUpload } from '../../../lib/photo/index.ts';
import { useApp } from '../../../lib/store.tsx';
import { able as canDo } from '../../../lib/words.ts';
import { isMaterialKnown } from '../drafts/known-facts.ts';
import { describeUnreadable } from '../photo-queue/describe-problem.ts';
import { MOST_OF_A_KIND } from '../photo-queue/queue-types.ts';
import { describeAdvice } from '../photos/shot-words.ts';

/** Photos that were not used, and why. The picture is of the first. */
interface HeldPhotos {
  files: Blob[];
  url: string;
  reason: string;
}

const countLabelPhotos = ({ item: { photos } }: Draft) =>
  (photos?.label ? 1 : 0) + (photos?.labelMore?.length ?? 0);

async function uploadLabel(file: Blob) {
  const form = new FormData();
  form.append('kind', 'label');
  form.append('file', await prepareUpload(file), 'label.jpg');
  const answer = await api<{ data: { id: string } }>('POST', '/api/media', form);
  return answer.data.id;
}

/** Photos of the care label for a draft, one or several parts of it. What was not used is held, for the person to decide. */
function useLabelPhoto(draft: Draft) {
  const { act, say } = useApp();
  const [held, setHeld] = useState<HeldPhotos | null>(null);
  const [progress, setProgress] = useState('');
  useEffect(
    () => () => {
      if (held) {
        URL.revokeObjectURL(held.url);
      }
    },
    [held],
  );
  const hold = (files: Blob[], picture: Blob, reason: string) => {
    const count = files.length > 1 ? `${files.length} photos: ` : '';
    setHeld({ files, url: URL.createObjectURL(picture), reason: count + reason });
  };

  const upload = async (files: Blob[]) => {
    setProgress('Uploading');
    try {
      const [label, ...labelMore] = await Promise.all(files.map(uploadLabel));
      const photos = { label, ...(labelMore.length && { labelMore }) };
      return !!(await act('PATCH', `/api/drafts/${draft.id}`, { item: { photos } }));
    } catch (error) {
      say((error as Error).message, { bad: true });
      return false;
    }
  };
  /** The held ones, whatever the check said. */
  const send = async (files: Blob[]) => {
    if (await upload(files)) {
      setHeld(null);
    } else {
      hold(files, files[0], 'Not sent');
    }
    setProgress('');
  };
  const take = async (picked: File[]) => {
    const room = MOST_OF_A_KIND - countLabelPhotos(draft);
    const files = picked.slice(0, Math.max(0, room));
    if (files.length < picked.length) {
      say(`${MOST_OF_A_KIND} at most, ${picked.length - files.length} left out`);
    }
    setProgress('Checking');
    setHeld(null);
    const good: File[] = [];
    const bad: { file: File; thumb: Blob; reason: string }[] = [];
    for (const file of files) {
      try {
        const { check, thumb } = await checkFile(file, 'label');
        const advice = findAdvice(check);
        if (advice?.state === 'bad') {
          bad.push({ file, thumb, reason: describeAdvice(advice) });
        } else {
          good.push(file);
        }
      } catch (error) {
        say(describeUnreadable(error), { bad: true });
      }
    }
    const isSent = !good.length || (await upload(good));
    const left = [...(isSent ? [] : good), ...bad.map(({ file }) => file)];
    if (left.length) {
      hold(left, isSent ? bad[0].thumb : good[0], isSent ? bad[0].reason : 'Not sent');
    }
    setProgress('');
  };
  return { held, progress, send, take };
}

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

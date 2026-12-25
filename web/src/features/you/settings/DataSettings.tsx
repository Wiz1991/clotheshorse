import { useEffect, useState } from 'react';
import { SectionHeading } from '../../../components/SectionHeading.tsx';
import { Button } from '../../../components/ui/button.tsx';
import { Icon } from '../../../components/ui/Icon.tsx';
import { IconButton } from '../../../components/ui/IconButton.tsx';
import { MovingList } from '../../../components/ui/MovingList.tsx';
import { api } from '../../../lib/api.ts';
import { useApp } from '../../../lib/store.tsx';
import { n } from '../../../lib/words.ts';
import { SettingButton } from './SettingControls.tsx';
import { SettingRow, SettingRows } from './SettingRow.tsx';
import { formatBytes } from './setting-text.ts';
import type { ServerInfo, SettingsSheetName } from './setting-types.ts';

// What the assistant remembers about the person, each with a way to delete it. Shows nothing while there is nothing.

interface Memory {
  id: string;
  text: string;
}

function Remembered() {
  const { s: state, act } = useApp();
  const [memories, setMemories] = useState<Memory[]>([]);
  // every change on the server raises the number, an Undo as well
  useEffect(() => {
    api<{ data: Memory[] }>('GET', '/api/memory').then(
      answer => setMemories(answer.data),
      () => {
        /* offline: what is on the page stays */
      },
    );
  }, [state.rev]);

  if (!memories.length) {
    return null;
  }
  return (
    <section aria-label="Remembered">
      <SectionHeading title="Remembered" />
      <MovingList className="divide-y border-y">
        {memories.map(memory => (
          <li key={memory.id} className="flex min-h-12 items-center gap-4 text-sm">
            <span className="min-w-0 flex-1 py-2 break-words">{memory.text}</span>
            <IconButton
              icon="trash"
              label={`Delete ${memory.text}`}
              title="Delete"
              iconSize={18}
              onClick={() => void act('DELETE', `/api/memory/${memory.id}`, undefined, 'Deleted')}
            />
          </li>
        ))}
      </MovingList>
    </section>
  );
}

/** "24 items, 80 pictures, 12 MB". Without the pictures while there are none, or they are not counted yet. */
function describeBackup(itemCount: number, pictures?: ServerInfo['pictures']) {
  const items = n(itemCount, 'item');
  if (!pictures?.n) {
    return items;
  }
  return `${items}, ${n(pictures.n, 'picture')}, ${formatBytes(pictures.bytes)}`;
}

interface DataSettingsProps {
  pictures?: ServerInfo['pictures'];
  onOpen: (sheet: SettingsSheetName) => void;
}

export function DataSettings({ pictures, onOpen }: DataSettingsProps) {
  const { s: state } = useApp();
  return (
    <>
      <SettingRows>
        <SettingRow title="Backup" note={describeBackup(state.items.length, pictures)}>
          <Button
            variant="outline"
            size="sm"
            href="/api/export"
            download
            aria-label="Download backup"
          >
            <Icon name="download" />
            Download
          </Button>
        </SettingRow>
        <SettingRow title="Restore" note="Replaces everything here">
          <SettingButton label="Restore backup" onClick={() => onOpen('restore')}>
            <Icon name="upload" />
            Restore
          </SettingButton>
        </SettingRow>
        <SampleRow count={state.items.filter(item => item.sample).length} />
      </SettingRows>
      <Remembered />
    </>
  );
}

function SampleRow({ count }: { count: number }) {
  const { act } = useApp();
  return (
    <SettingRow title="Sample wardrobe" note={count ? n(count, 'item') : undefined}>
      {count ? (
        <SettingButton
          label="Remove sample wardrobe"
          onClick={() => act('DELETE', '/api/sample', undefined, 'Sample removed')}
        >
          Remove
        </SettingButton>
      ) : (
        <SettingButton
          label="Add sample wardrobe"
          onClick={() => act('POST', '/api/sample', undefined, 'Sample added')}
        >
          Add
        </SettingButton>
      )}
    </SettingRow>
  );
}

import { Button } from '../../../components/ui/button.tsx';
import { Icon } from '../../../components/ui/Icon.tsx';
import { useApp } from '../../../lib/store.tsx';
import { n } from '../../../lib/words.ts';
import { Remembered } from './Remembered.tsx';
import { SettingButton } from './SettingControls.tsx';
import { SettingRow, SettingRows } from './SettingRow.tsx';
import { formatBytes } from './setting-text.ts';
import type { ServerInfo, SettingsSheetName } from './setting-types.ts';

/** "24 items, 80 pictures, 12 MB". Without the pictures while there are none, or they are not counted yet. */
function describeBackup(itemCount: number, pictures?: ServerInfo['pictures']) {
  const items = n(itemCount, 'item');
  if (!pictures?.n) {
    return items;
  }
  return `${items}, ${n(pictures.n, 'picture')}, ${formatBytes(pictures.bytes)}`;
}

export interface DataSettingsProps {
  pictures?: ServerInfo['pictures'];
  onOpen: (sheet: SettingsSheetName) => void;
}

export function DataSettings({ pictures, onOpen }: DataSettingsProps) {
  const { s: state } = useApp();
  return (
    <>
      <SettingRows>
        <SettingRow title="Backup" note={describeBackup(state.items.length, pictures)}>
          <Button asChild variant="outline" size="sm">
            <a href="/api/export" download aria-label="Download backup">
              <Icon name="download" />
              Download
            </a>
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

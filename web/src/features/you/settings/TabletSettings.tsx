import type { State, Tablet } from '../../../../../shared/types.ts';
import { Button } from '../../../components/ui/button.tsx';
import { useApp } from '../../../lib/store.tsx';
import { date, time } from '../../../lib/words.ts';
import { SettingButton } from './SettingControls.tsx';
import { SettingRow, SettingRows } from './SettingRow.tsx';
import type { SettingsSheetName } from './setting-types.ts';

/** A tablet that asked something this recently is still on. */
const ONLINE_WITHIN = 15 * 60_000;

function describeLastSeen({ seen }: Tablet, now: State['now']) {
  if (!seen) {
    return 'Never used';
  }
  return now - seen < ONLINE_WITHIN ? 'Online' : `Last seen ${date(seen)} ${time(seen)}`;
}

export function TabletSettings({ onOpen }: { onOpen: (sheet: SettingsSheetName) => void }) {
  const { s: state, act } = useApp();
  return (
    <SettingRows>
      <SettingRow title="Tablet view" note="Today and laundry in large">
        <Button asChild variant="outline" size="sm">
          <a href="#wall" aria-label="Preview the tablet view">
            Preview
          </a>
        </Button>
      </SettingRow>
      <SettingRow title="This device" note="Turns it into the tablet">
        <SettingButton label="Use this device as the tablet" onClick={() => onOpen('here')}>
          Use
        </SettingButton>
      </SettingRow>
      <SettingRow title="Another device" note="Scan a code with it">
        <SettingButton label="Connect another device" onClick={() => onOpen('tablet')}>
          Connect
        </SettingButton>
      </SettingRow>
      {state.tablets.map(tablet => (
        <SettingRow key={tablet.id} title={tablet.name} note={describeLastSeen(tablet, state.now)}>
          <SettingButton
            label={`Remove ${tablet.name}`}
            onClick={() => act('DELETE', `/api/tablets/${tablet.id}`, undefined, 'Tablet removed')}
          >
            Remove
          </SettingButton>
        </SettingRow>
      ))}
    </SettingRows>
  );
}

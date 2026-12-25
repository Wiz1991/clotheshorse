import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import type { PushState } from '../../../lib/push.ts';
import { disablePush, enablePush, pushState } from '../../../lib/push.ts';
import { useApp } from '../../../lib/store.tsx';
import { describeFault } from './describe-fault.tsx';
import { SettingButton, SettingSelect, SettingSwitch } from './SettingControls.tsx';
import { SettingRow, SettingRows } from './SettingRow.tsx';
import { getHost } from './setting-text.ts';
import { findIntegration } from './setting-types.ts';
import { useSaveSettings } from './use-save-settings.ts';

/** Whether alerts are on in this browser. Null until it has answered. */
function useDeviceAlerts() {
  const { act, say } = useApp();
  const [state, setState] = useState<PushState | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  // the permission can change in the settings of the browser, so look again on the way back
  useEffect(() => {
    const look = () => {
      pushState().then(setState, () => setState('unsupported'));
    };
    look();
    document.addEventListener('visibilitychange', look);
    return () => document.removeEventListener('visibilitychange', look);
  }, []);

  const turnOff = async () => {
    await disablePush();
    setState('off');
    say('Alerts off');
  };
  const turnOn = async () => {
    const reached = await enablePush();
    setState(reached);
    if (reached === 'on') {
      await act('POST', '/api/push/test', undefined, 'Alerts on');
    }
  };
  const toggle = async () => {
    if (isBusy) {
      return;
    }
    setIsBusy(true);
    try {
      await (state === 'on' ? turnOff() : turnOn());
    } catch (error) {
      say((error as Error).message, { bad: true });
    }
    setIsBusy(false);
  };
  return { state, toggle };
}

const FIRST_HOUR = 5;
const HOURS = Array.from({ length: 18 }, (_, index): [string, string] => {
  const hour = String(FIRST_HOUR + index);
  return [hour, `${hour.padStart(2, '0')}:00`];
});

/** `url` is the address of the server, once it is known. */
export function AlertSettings({ url }: { url: string | null }) {
  const { s: state } = useApp();
  const save = useSaveSettings();
  const { ntfy, notifyAt, morning } = state.settings;
  return (
    <SettingRows>
      <DeviceAlertsRow url={url} />
      {ntfy && (
        <SettingRow
          title="ntfy"
          note={describeFault(findIntegration(state.integrations, 'ntfy')) ?? getHost(ntfy)}
        >
          <SettingButton label="Remove ntfy" onClick={() => save({ ntfy: null }, 'Removed')}>
            Remove
          </SettingButton>
        </SettingRow>
      )}
      <SettingRow title="Reminders" note="Washes and plans">
        <SettingSelect
          label="Reminder time"
          value={String(notifyAt)}
          onChange={hour => save({ notifyAt: Number(hour) })}
          options={HOURS}
        />
      </SettingRow>
      <SettingRow title="Morning outfit">
        <SettingSwitch
          label="Morning outfit"
          isOn={morning}
          onChange={isOn => save({ morning: isOn })}
        />
      </SettingRow>
    </SettingRows>
  );
}

const isPhoneOrPad = () => /iPhone|iPad/.test(navigator.userAgent);

function HttpsNote({ url }: { url: string | null }) {
  if (!url?.startsWith('https:')) {
    return 'Needs https on the server';
  }
  return (
    <>
      Needs https. Open{' '}
      <a className="underline underline-offset-4" href={url}>
        {getHost(url)}
      </a>
    </>
  );
}

function describeAlerts(state: PushState, url: string | null): ReactNode {
  switch (state) {
    case 'https':
      return <HttpsNote url={url} />;
    case 'homescreen':
      return 'In Safari: Share, Add to Home Screen, then open Komoda from there';
    case 'old':
      return 'Needs iOS 16.4 or later';
    case 'blocked':
      return `Blocked. Allow it in the ${isPhoneOrPad() ? 'device settings, Notifications' : 'browser, next to the address'}`;
    case 'unsupported':
      return 'Not supported by this browser';
    default:
      return 'At most 3 a day';
  }
}

function DeviceAlertsRow({ url }: { url: string | null }) {
  const { act } = useApp();
  const { state, toggle } = useDeviceAlerts();
  return (
    <SettingRow title="This device" note={state && describeAlerts(state, url)}>
      {state === 'on' && (
        <SettingButton
          label="Send test alert"
          onClick={() => act('POST', '/api/push/test', undefined, 'Test sent')}
        >
          Test
        </SettingButton>
      )}
      {(state === 'on' || state === 'off') && (
        <SettingSwitch label="Alerts on this device" isOn={state === 'on'} onChange={toggle} />
      )}
    </SettingRow>
  );
}

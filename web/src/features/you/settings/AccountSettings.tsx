import { Icon } from '../../../components/ui/Icon.tsx';
import { api } from '../../../lib/api.ts';
import { useInstallButton } from '../../../lib/install.tsx';
import { sendOutbox } from '../../../lib/offline/outbox.ts';
import { disablePush } from '../../../lib/push.ts';
import { forget } from '../../../lib/pwa.tsx';
import { useApp } from '../../../lib/store.tsx';
import { leaving } from '../../../lib/who.ts';
import { SettingButton } from './SettingControls.tsx';
import { SettingRow, SettingRows } from './SettingRow.tsx';

export function AccountSettings({ version }: { version?: string }) {
  const { s: state, say } = useApp();
  const signOut = async () => {
    const stay = leaving();
    try {
      // without a connection to the alert service they can still leave
      await disablePush().catch(() => {});
      // what was done without a connection must not get lost with the rest
      await sendOutbox(() => {});
      await api('POST', '/api/logout');
      location.hash = '#today';
      // App reloads and clears this browser
      dispatchEvent(new Event('dresser:signed-out'));
    } catch (error) {
      stay();
      await forget();
      say((error as Error).message, { bad: true });
    }
  };
  return (
    <SettingRows>
      <SettingRow title={state.me?.email ?? 'Signed in'} note={version && `Version ${version}`}>
        <SettingButton onClick={signOut}>
          <Icon name="out" />
          Sign out
        </SettingButton>
      </SettingRow>
      <InstallRow />
    </SettingRows>
  );
}

/** Only while Dresser is open in a browser that can install it. */
function InstallRow() {
  const { how, press, sheet } = useInstallButton();
  if (!how) {
    return null;
  }
  const needsHttps = how === 'https';
  return (
    <>
      <SettingRow title="Install app" note={needsHttps && 'Needs https on the server'}>
        {!needsHttps && (
          <SettingButton label="Install app" onClick={press}>
            Install
          </SettingButton>
        )}
      </SettingRow>
      {sheet}
    </>
  );
}

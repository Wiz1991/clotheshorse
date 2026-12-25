import type { ReactNode } from 'react';
import { Button } from '../../../components/ui/button.tsx';
import { Sheet } from '../../../components/ui/Sheet.tsx';
import { copyText } from '../../../lib/copy-text.ts';
import { isIos } from '../../../lib/pwa.tsx';
import { useApp } from '../../../lib/store.tsx';
import { SettingButton } from './SettingControls.tsx';
import { SettingRow, SettingRows } from './SettingRow.tsx';
import { SheetNote, SheetProblem } from './SheetParts.tsx';
import { useShareAddress } from './use-share-address.ts';

/** Signed by Apple. scripts/shortcut.ts says how it is made. */
const SHORTCUT_FILE = '/Komoda.shortcut';

/** Puts Komoda in the share menu of an iPhone, or takes it out again. */
export function ShareSheet({ close }: { close: () => void }) {
  const { act } = useApp();
  const { address, isInUse, error, make } = useShareAddress();
  const turnOff = async () => {
    if (await act('DELETE', '/api/share-key', undefined, 'Sharing turned off')) {
      close();
    }
  };
  return (
    <Sheet title="iPhone share menu" close={close}>
      {isInUse && (
        <SettingRows>
          <SettingRow title="New address" note="The one in use stops working">
            <SettingButton label="Make a new address" onClick={make}>
              Make
            </SettingButton>
          </SettingRow>
          <SettingRow title="Sharing" note="The Shortcut stops working">
            <SettingButton label="Turn off sharing" onClick={turnOff}>
              Turn off
            </SettingButton>
          </SettingRow>
        </SettingRows>
      )}
      {address && <SetupSteps address={address} />}
      <SheetProblem text={error} />
    </Sheet>
  );
}

function SetupSteps({ address }: { address: string }) {
  const { say } = useApp();
  const copy = async () => {
    const isCopied = await copyText(address);
    say(isCopied ? 'Copied' : 'Could not copy', { bad: !isCopied });
  };
  return (
    <>
      {!isIos() && <SheetNote>Open this page on your iPhone.</SheetNote>}
      <ol className="divide-y border-y">
        <Step title="1. Copy the address" note="Like a password, and it can only add">
          <Button type="button" size="sm" onClick={copy}>
            Copy
          </Button>
        </Step>
        <Step title="2. Add the Shortcut" note="Paste the address when it asks">
          <Button asChild variant="outline" size="sm">
            <a href={SHORTCUT_FILE} target="_blank" rel="noreferrer" aria-label="Get the Shortcut">
              Get
            </a>
          </Button>
        </Step>
        <Step title="3. Share from any app" note="Share, then Komoda" />
      </ol>
    </>
  );
}

const Step = (props: { title: string; note: string; children?: ReactNode }) => (
  <li>
    <SettingRow {...props} />
  </li>
);

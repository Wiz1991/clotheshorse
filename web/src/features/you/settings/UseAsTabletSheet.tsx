import { type FormEvent, useState } from 'react';
import { Button } from '../../../components/ui/button.tsx';
import { Sheet } from '../../../components/ui/Sheet.tsx';
import { api } from '../../../lib/api.ts';
import { disablePush } from '../../../lib/push.ts';
import { useApp } from '../../../lib/store.tsx';
import { leaving } from '../../../lib/who.ts';
import { SheetButtons } from './SheetParts.tsx';
import { TabletNameField } from './TabletNameField.tsx';

/** This browser stops being somebody's own and only shows the tablet view. The way back is signing in again. */
export function UseAsTabletSheet({ close }: { close: () => void }) {
  const { say } = useApp();
  const [name, setName] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const turnIntoTablet = async (event: FormEvent) => {
    event.preventDefault();
    setIsBusy(true);
    const stay = leaving();
    try {
      await disablePush().catch(() => {});
      const { code } = await api<{ code: string }>('POST', '/api/tablets/code');
      await api('POST', '/api/tablets/pair', { code, name: name.trim() || 'Tablet' });
      await api('POST', '/api/logout');
      location.hash = '#wall';
      dispatchEvent(new Event('dresser:signed-out'));
    } catch (error) {
      stay();
      say((error as Error).message, { bad: true });
      setIsBusy(false);
    }
  };
  return (
    <Sheet title="Use as tablet" close={close}>
      <form className="grid gap-5" onSubmit={turnIntoTablet}>
        <p className="text-sm">
          This device will only show today's outfit and the laundry. To leave, tap the clock.
        </p>
        <TabletNameField value={name} onChange={setName} placeholder="Bathroom" />
        <SheetButtons>
          <Button type="button" variant="outline" onClick={close}>
            Cancel
          </Button>
          <Button disabled={isBusy}>Use as tablet</Button>
        </SheetButtons>
      </form>
    </Sheet>
  );
}

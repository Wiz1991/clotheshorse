// What a tap on the clock opens: whose wall this is, adding one more person, the dark screen, and the way out. Each switch loads that person's own wall, nothing of the other stays.
import { useState } from 'react';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { api } from '../../lib/api.ts';
import { useApp } from '../../lib/store.tsx';
import { CodePad } from './CodePad.tsx';
import { WallPanel } from './WallPanel.tsx';
import { ADD_ROW, WallPeople } from './WallPeople.tsx';
import { MAIN_BUTTON } from './wall-classes.ts';

interface ThisTabletProps {
  close: () => void;
  onDarken: () => void;
}

export function ThisTablet({ close, onDarken }: ThisTabletProps) {
  const { s: state } = useApp();
  const [isAdding, setIsAdding] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  const isPaired = state.role === 'tablet';
  if (isAdding) {
    return <AddPerson close={close} />;
  }
  return (
    <>
      <WallPanel title="This tablet" close={close}>
        <div className="grid min-h-0 flex-1 content-start gap-2 overflow-y-auto">
          {isPaired && (
            <>
              <WallPeople />
              <Button
                type="button"
                variant="outline"
                className={`${ADD_ROW} [&_svg]:size-6!`}
                onClick={() => setIsAdding(true)}
              >
                <Icon name="plus" />
                Add person
              </Button>
            </>
          )}
        </div>
        <div className="flex shrink-0 gap-2 max-sm:flex-col max-sm:[&>*]:flex-none">
          <Button type="button" variant="outline" className={MAIN_BUTTON} onClick={onDarken}>
            <Icon name="moon" />
            Night
          </Button>
          {isPaired ? (
            <Button
              type="button"
              variant="outline"
              className={MAIN_BUTTON}
              onClick={() => setIsLeaving(true)}
            >
              <Icon name="close" />
              Leave tablet view
            </Button>
          ) : (
            <Button asChild variant="outline" className={MAIN_BUTTON}>
              <a href="#today">
                <Icon name="close" />
                Leave tablet view
              </a>
            </Button>
          )}
        </div>
      </WallPanel>
      {isLeaving && <LeaveSheet close={() => setIsLeaving(false)} />}
    </>
  );
}

function AddPerson({ close }: { close: () => void }) {
  const { refresh } = useApp();
  const pair = async (code: string) => {
    try {
      await api('POST', '/api/tablets/pair', { code });
      await refresh();
      close();
    } catch (error) {
      return (error as Error).message;
    }
  };
  return (
    <WallPanel title="Add person" close={close}>
      <div className="grid min-h-0 flex-1 place-items-center overflow-y-auto">
        <CodePad onSubmit={pair} />
      </div>
    </WallPanel>
  );
}

function LeaveSheet({ close }: { close: () => void }) {
  const { say } = useApp();
  const leave = async () => {
    try {
      await api('POST', '/api/logout');
      dispatchEvent(new Event('dresser:signed-out'));
    } catch (error) {
      say((error as Error).message, { bad: true });
    }
  };
  return (
    <Sheet title="Leave tablet view" close={close}>
      <p className="text-base">To come back, this tablet needs a new code.</p>
      <div className="flex justify-end gap-2">
        <Button variant="outline" size="lg" onClick={close}>
          Cancel
        </Button>
        <Button variant="destructive" size="lg" onClick={leave}>
          Leave
        </Button>
      </div>
    </Sheet>
  );
}

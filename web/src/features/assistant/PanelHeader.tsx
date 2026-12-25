import { DropdownMenuItem } from '../../components/ui/dropdown-menu.tsx';
import { IconButton } from '../../components/ui/IconButton.tsx';
import { MoreMenu } from '../../components/ui/MoreMenu.tsx';
import { useApp } from '../../lib/store.tsx';
import { clearConversation } from './conversation.ts';

interface PanelHeaderProps {
  canClear: boolean;
  close: () => void;
}

/** On a phone the way back is on the left, on a laptop the cross is on the right. */
export const PanelHeader = ({ canClear, close }: PanelHeaderProps) => (
  <div className="flex min-h-14 items-center gap-1 border-b px-2 lg:px-4">
    <IconButton icon="back" label="Back" className="lg:hidden" onClick={close} />
    <h2 className="flex-1 text-base font-medium max-lg:text-center">Assistant</h2>
    {/* as wide as the button on the left, so that the title stays in the middle */}
    {canClear ? <ConversationMenu /> : <span className="w-11 lg:hidden" />}
    <IconButton icon="close" label="Close" className="max-lg:hidden" onClick={close} />
  </div>
);

function ConversationMenu() {
  const { say: showMessage } = useApp();
  const clear = () => {
    clearConversation().catch((error: Error) => showMessage(error.message, { bad: true }));
  };
  return (
    <MoreMenu menuClassName="z-[60]">
      <DropdownMenuItem onSelect={clear}>Clear</DropdownMenuItem>
    </MoreMenu>
  );
}

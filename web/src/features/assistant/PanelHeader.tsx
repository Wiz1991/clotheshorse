import { DropdownMenuItem, MoreMenu } from '../../components/ui/dropdown-menu.tsx';
import { IconButton } from '../../components/ui/IconButton.tsx';
import { useApp } from '../../lib/store.tsx';
import { clearConversation } from './conversation.ts';
import { canSpeak, setSilent, useSilence } from './sound.ts';
import { canHear } from './voice.ts';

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
    <ConversationMenu canClear={canClear} />
    <IconButton icon="close" label="Close" className="max-lg:hidden" onClick={close} />
  </div>
);

function ConversationMenu({ canClear }: { canClear: boolean }) {
  const { s: state, say: showMessage } = useApp();
  const { isSilent } = useSilence();
  const canTalk = canSpeak() && !!canHear(state);
  const clear = () => {
    clearConversation().catch((error: Error) => showMessage(error.message, { bad: true }));
  };
  if (!canClear && !canTalk) {
    return <span className="w-11 lg:hidden" />;
  }
  return (
    <MoreMenu menuClassName="z-[60]">
      {canTalk && (
        <DropdownMenuItem onClick={() => setSilent(!isSilent)}>
          {isSilent ? 'Answer out loud' : 'Answer silently'}
        </DropdownMenuItem>
      )}
      {canClear && <DropdownMenuItem onClick={clear}>Clear</DropdownMenuItem>}
    </MoreMenu>
  );
}

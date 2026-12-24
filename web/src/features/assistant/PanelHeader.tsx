import { Button } from '../../components/ui/button.tsx';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../../components/ui/dropdown-menu.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { useApp } from '../../lib/store.tsx';
import { MENU_ROW } from '../planning/control-classes.ts';
import { clearConversation } from './conversation.ts';

export interface PanelHeaderProps {
  canClear: boolean;
  close: () => void;
}

/** On a phone the way back is on the left, on a laptop the cross is on the right. */
export const PanelHeader = ({ canClear, close }: PanelHeaderProps) => (
  <div className="flex min-h-14 items-center gap-1 border-b px-2 lg:px-4">
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="lg:hidden"
      aria-label="Back"
      title="Back"
      onClick={close}
    >
      <Icon name="back" />
    </Button>
    <h2 className="flex-1 text-base font-medium max-lg:text-center">Assistant</h2>
    {/* as wide as the button on the left, so that the title stays in the middle */}
    {canClear ? <ConversationMenu /> : <span className="w-11 lg:hidden" />}
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="max-lg:hidden"
      aria-label="Close"
      title="Close"
      onClick={close}
    >
      <Icon name="close" />
    </Button>
  </div>
);

function ConversationMenu() {
  const { say: showMessage } = useApp();
  const clear = () => {
    clearConversation().catch((error: Error) => showMessage(error.message, { bad: true }));
  };
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="ghost" size="icon" aria-label="More" title="More">
          <Icon name="more" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="z-[60]">
        <DropdownMenuItem className={MENU_ROW} onSelect={clear}>
          Clear
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

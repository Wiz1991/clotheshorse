import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { tryAgain } from './conversation.ts';

/** With `error` it went wrong; without, it was stopped before a word was said. */
export const NoAnswer = ({ error }: { error?: Error }) => (
  <div
    className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm"
    role={error ? 'alert' : undefined}
  >
    <span className={error ? 'text-destructive' : 'text-muted-foreground'}>
      {error ? error.message : 'No answer'}
    </span>
    <Button type="button" variant="outline" size="sm" onClick={() => void tryAgain()}>
      <Icon name="refresh" />
      Try again
    </Button>
  </div>
);

import { useState } from 'react';
import { Button } from '../../components/ui/button.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { useApp } from '../../lib/store.tsx';
import { getHost } from './get-host.ts';

export interface SharedLinkSheetProps {
  link: string;
  /** `next`: the page to go on to. */
  close: (next?: string) => void;
}

/** A link came from the share menu: is that something they have, or something they want? */
export function SharedLinkSheet({ link, close }: SharedLinkSheetProps) {
  const { act } = useApp();
  const [isBusy, setIsBusy] = useState(false);
  const send = async (url: string, body: object, next: string, message?: string) => {
    setIsBusy(true);
    const isSent = await act('POST', url, body, message);
    setIsBusy(false);
    if (isSent) {
      close(next);
    }
  };
  return (
    <Sheet title={getHost(link)} close={() => close()}>
      <p className="line-clamp-2 text-[13px] [overflow-wrap:anywhere] text-muted-foreground">
        {link}
      </p>
      <div className="flex justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={isBusy}
          onClick={() => send('/api/watches', { url: link }, 'wardrobe-wanted', 'Added')}
        >
          Wanted
        </Button>
        <Button
          type="button"
          disabled={isBusy}
          onClick={() => send('/api/lookup', { text: link }, 'add')}
        >
          Mine
        </Button>
      </div>
    </Sheet>
  );
}

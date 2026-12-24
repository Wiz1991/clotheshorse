import type { ReactNode } from 'react';
import { Button } from '../../components/ui/button.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import type { PhotoServices } from './use-photo-services.ts';

interface PhotoConsentSheetProps {
  pictureUrl?: string;
  /** `null` until it is known. Nobody can agree before that. */
  services: PhotoServices | null;
  isBusy: boolean;
  onConfirm: () => void;
  close: () => void;
}

export const PhotoConsentSheet = ({
  pictureUrl,
  services,
  isBusy,
  onConfirm,
  close,
}: PhotoConsentSheetProps) => (
  <Sheet title="Confirm" close={close}>
    <div className="flex items-start gap-4">
      {pictureUrl && (
        <img
          src={pictureUrl}
          alt=""
          className="h-32 w-24 shrink-0 bg-tile object-cover object-top"
          onError={event => {
            event.currentTarget.hidden = true;
          }}
        />
      )}
      <div className="grid gap-2 text-sm">
        <p>These are photos of me, and I am an adult</p>
        {services?.tryon && (
          <Note>Each try-on sends photos to the AI service this server uses, {services.tryon}</Note>
        )}
        {services?.read && (
          <Note>
            Colours and style advice send them to {nameReader(services)}, only when you ask
          </Note>
        )}
      </div>
    </div>
    <div className="flex justify-end gap-2">
      <Button variant="outline" size="sm" onClick={close}>
        Cancel
      </Button>
      <Button size="sm" disabled={isBusy || !services} onClick={onConfirm}>
        Confirm
      </Button>
    </div>
  </Sheet>
);

const Note = ({ children }: { children: ReactNode }) => (
  <p className="text-[13px] text-muted-foreground">{children}</p>
);

const nameReader = ({ read, tryon }: PhotoServices) =>
  read === tryon ? 'the same one' : `the AI service this server uses, ${read}`;

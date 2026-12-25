import { type ReactNode, useState } from 'react';
import { Button } from '../../components/ui/button.tsx';
import { Sheet } from '../../components/ui/Sheet.tsx';
import { useApp } from '../../lib/store.tsx';
import { type PhotoServices, usePhotoServices } from './use-photo-services.ts';

interface PhotoConsentSheetProps {
  pictureUrl?: string;
  /** `null` until it is known. Nobody can agree before that. */
  services: PhotoServices | null;
  isBusy: boolean;
  onConfirm: () => void;
  close: () => void;
}

const PhotoConsentSheet = ({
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

interface Question {
  /** What the person was about to do. */
  goOn: () => unknown;
  pictureUrl?: string;
}

/** Once, the owner has to say that the photos show them and that they are an adult. Asked at the moment it matters; the photo is kept meanwhile, and after a yes everything goes on by itself. */
export function usePhotoConsent() {
  const { s: state, act } = useApp();
  const [question, setQuestion] = useState<Question | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const services = usePhotoServices(!!question);

  const close = () => {
    if (question?.pictureUrl) {
      URL.revokeObjectURL(question.pictureUrl);
    }
    setQuestion(null);
  };
  const confirm = async () => {
    setIsBusy(true);
    const isSaved = await act('PATCH', '/api/settings', { adultConfirmed: true });
    setIsBusy(false);
    if (isSaved) {
      close();
      question?.goOn();
    }
  };
  const askFirst = (goOn: () => unknown, file?: Blob) => {
    if (state.settings.adultConfirmed) {
      goOn();
    } else {
      setQuestion({ goOn, pictureUrl: file && URL.createObjectURL(file) });
    }
  };
  return {
    askFirst,
    sheet: question && (
      <PhotoConsentSheet
        pictureUrl={question.pictureUrl}
        services={services}
        isBusy={isBusy}
        onConfirm={confirm}
        close={close}
      />
    ),
  };
}

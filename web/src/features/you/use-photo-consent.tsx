import { useState } from 'react';
import { useApp } from '../../lib/store.tsx';
import { PhotoConsentSheet } from './PhotoConsentSheet.tsx';
import { usePhotoServices } from './use-photo-services.ts';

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

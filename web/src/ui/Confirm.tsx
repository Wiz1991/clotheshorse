// A shim: this moved to features/you, with words for names. New code imports it from there.
import { usePhotoConsent } from '../features/you/use-photo-consent.tsx';

export { usePhotoServices as useWhere } from '../features/you/use-photo-services.ts';

export function useConfirm() {
  const { askFirst, sheet } = usePhotoConsent();
  return { first: askFirst, sheet };
}

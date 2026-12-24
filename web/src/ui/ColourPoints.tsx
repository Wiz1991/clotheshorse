// A shim: this moved to features/fit-style, with words for names. New code imports it from there.
import { ColourPoints as NewColourPoints } from '../features/fit-style/ColourPoints.tsx';

export const ColourPoints = ({ photo, close }: { photo: string; close: () => void }) => (
  <NewColourPoints photoId={photo} close={close} />
);

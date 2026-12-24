import { Spinner } from '../../components/ui/Spinner.tsx';

/** Over a photo that is being sent or checked. */
export const PhotoBusy = () => (
  <span className="absolute inset-0 grid place-items-center bg-white/80 [&_*]:text-neutral-900">
    <Spinner />
  </span>
);

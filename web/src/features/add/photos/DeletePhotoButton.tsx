import { Icon } from '../../../components/ui/Icon.tsx';

/** In the corner of a picture: 44 px to hit, a small round button to look at. */
export const DeletePhotoButton = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <button
    type="button"
    className="absolute top-0 right-0 grid size-11 place-items-center"
    aria-label={label}
    title="Delete"
    onClick={onClick}
  >
    <span className="grid size-7 place-items-center rounded-full bg-black/60 text-white">
      <Icon name="close" size={16} />
    </span>
  </button>
);

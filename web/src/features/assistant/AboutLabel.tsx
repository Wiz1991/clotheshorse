import { GarmentPicture } from '../../components/GarmentPicture.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { updateAssistant } from './assistant-store.ts';
import type { Subject } from './use-subject.ts';

/** What the next message is about, over the field to write in. */
export const AboutLabel = ({ subject: { name, item } }: { subject: Subject }) => (
  <p className="mb-2 flex w-fit max-w-full items-center rounded-md border text-sm">
    {item && (
      <span className="ml-1 h-9 w-7 shrink-0 bg-tile p-px">
        <GarmentPicture
          item={item}
          width={160}
          alt=""
          className="size-full object-contain [&.photo]:object-cover"
        />
      </span>
    )}
    <span className="truncate py-1.5 pl-3">{name}</span>
    <button
      type="button"
      aria-label={`Not about ${name}`}
      title="Remove"
      className="grid size-11 place-items-center text-muted-foreground hover:text-foreground pointer-fine:size-9"
      onClick={() => updateAssistant({ about: undefined })}
    >
      <Icon name="close" size={14} />
    </button>
  </p>
);

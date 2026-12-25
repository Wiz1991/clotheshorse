import { Drawing } from '../../components/Drawing.tsx';
import { Icon, type IconName } from '../../components/ui/Icon.tsx';
import type { Start } from './use-welcome.ts';

interface Way {
  start: Start;
  icon: IconName;
  title: string;
  note: string;
}

const WAYS: Way[] = [
  {
    start: 'photo',
    icon: 'plus',
    title: 'Your own clothes',
    note: 'Photos, barcode, shop link or receipt',
  },
  {
    start: 'mail',
    icon: 'mail',
    title: 'Order emails',
    note: 'Finds clothes bought online',
  },
  {
    start: 'sample',
    icon: 'wardrobe',
    title: 'Sample wardrobe',
    note: 'A made-up wardrobe, removable',
  },
];

export interface ClothesStepProps {
  isBusy: boolean;
  onStart: (start: Start) => void;
}

/** The ways to the first clothes. */
export const ClothesStep = ({ isBusy, onStart }: ClothesStepProps) => (
  <>
    <Drawing name="empty" className="mx-auto mb-3" />
    <ul className="divide-y border-y">
      {WAYS.map(({ start, icon, title, note }) => (
        <li key={start}>
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onStart(start)}
            className="flex w-full items-center gap-4 py-3 text-left underline-offset-4 disabled:opacity-50 [&:hover_.t]:underline"
          >
            <Icon name={icon} />
            <span className="flex-1">
              <span className="t block text-sm">{title}</span>
              <span className="block text-[13px] text-muted-foreground">{note}</span>
            </span>
            <Icon name="next" size={18} stroke="var(--muted-foreground)" />
          </button>
        </li>
      ))}
    </ul>
  </>
);

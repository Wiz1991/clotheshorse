import { Icon } from '../../components/ui/Icon.tsx';
import { cn } from '../../lib/cn.ts';

/** The round tick on a picture. The picture is light in both themes, so the colours do not follow the theme. */
export const TickMark = ({ isOn }: { isOn?: boolean }) => (
  <span
    className={cn(
      'absolute top-2 left-2 grid size-6 place-items-center rounded-full border border-neutral-900 transition-colors duration-150 animate-tick [&_svg]:transition-[scale] [&_svg]:duration-(--snap-time) [&_svg]:ease-(--snap)',
      isOn ? 'bg-neutral-900 text-white' : 'bg-white text-transparent [&_svg]:scale-40',
    )}
  >
    <Icon name="ok" size={14} />
  </span>
);

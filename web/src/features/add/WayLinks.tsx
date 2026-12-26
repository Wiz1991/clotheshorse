import { Icon } from '../../components/ui/Icon.tsx';
import { OTHER_WAYS, WAYS, type Way } from './add-ways.ts';

export const WayLinks = ({ open }: { open?: Way }) => (
  <nav aria-label="Ways to add">
    <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5">
      {WAYS.map(way => (
        // the first is twice as wide on a phone, so that five of them fill two rows
        <li key={way.id} className="max-sm:first:col-span-2">
          <a
            href={`#add-${way.id}`}
            aria-current={way === open ? 'true' : undefined}
            className="grid h-22 press place-content-center justify-items-center gap-2.5 rounded-md border text-center text-[15px] no-underline hover:bg-accent aria-[current]:border-foreground"
          >
            <Icon name={way.icon} size={24} />
            {way.name}
          </a>
        </li>
      ))}
    </ul>
  </nav>
);

/** Below the photos, which are open already. */
export const OtherWayLinks = () => (
  <nav aria-label="Ways to add">
    <ul className="grid grid-cols-4 gap-2">
      {OTHER_WAYS.map(way => (
        <li key={way.id}>
          <a
            href={`#add-${way.id}`}
            className="grid h-full min-h-18 press place-content-center justify-items-center gap-1.5 rounded-md border text-center text-[13px] leading-tight no-underline hover:bg-accent"
          >
            <Icon name={way.icon} size={20} />
            {way.shortName ?? way.name}
          </a>
        </li>
      ))}
    </ul>
  </nav>
);

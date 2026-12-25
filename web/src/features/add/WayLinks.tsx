import { Icon } from '../../components/ui/Icon.tsx';
import { WAYS, type Way } from './add-ways.ts';

export const WayLinks = ({ open }: { open?: Way }) => (
  <nav aria-label="Ways to add">
    <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5">
      {WAYS.map(way => (
        <li key={way.id}>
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

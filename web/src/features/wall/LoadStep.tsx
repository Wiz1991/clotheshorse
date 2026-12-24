import type { ReactNode } from 'react';
import type { Item } from '../../../../shared/types.ts';
import { Icon, type IconName } from '../../components/ui/Icon.tsx';
import { CareSign, type CareSignName } from '../garment/CareSign.tsx';
import { GarmentStrip } from '../planning/GarmentStrip.tsx';
import { keepTimesTogether } from '../planning/load-words.ts';

const joinNames = (items: Item[]) => items.map(item => item.name).join(', ');

interface LoadStepProps {
  icon: IconName | 'iron';
  title: string;
  /** At the end of the title. */
  note?: ReactNode;
  children: ReactNode;
}

export const LoadStep = ({ icon, title, note, children }: LoadStepProps) => (
  <section className="grid gap-3 border-t pt-4">
    <h3 className="flex items-center gap-2 text-lg font-medium">
      {icon === 'iron' ? (
        <CareSign name="iron" className="h-5 w-6" />
      ) : (
        <Icon name={icon} size={22} />
      )}
      {title}
      {note && <span className="ml-auto text-base font-normal text-muted-foreground">{note}</span>}
    </h3>
    {children}
  </section>
);

interface LoadPartProps {
  sign?: CareSignName;
  title: string;
  detail?: string;
  /** A figure that still has to be checked in the manual. */
  isUnsure?: boolean;
  items: Item[];
}

/** One thing to do with some of the pieces: which ones, by name and picture. */
export const LoadPart = ({ sign, title, detail, isUnsure, items }: LoadPartProps) => (
  <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
    {sign && <CareSign name={sign} className="h-8 w-10" />}
    <p className="min-w-32 flex-1 text-lg">
      <span className={sign ? 'font-medium' : ''}>{title}</span>
      {detail && `, ${keepTimesTogether(detail)}`}
      {isUnsure && <span className="text-warn">, check</span>}
      <span className="block text-base text-muted-foreground">{joinNames(items)}</span>
    </p>
    <GarmentStrip items={items} isBig max={6} />
  </div>
);

interface LoadWarningProps {
  /** The pieces it is about. */
  items?: Item[];
  button?: ReactNode;
  children: ReactNode;
}

export const LoadWarning = ({ items, button, children }: LoadWarningProps) => (
  <div className="flex items-center gap-3 text-base">
    <Icon name="warn" size={22} stroke="var(--warn)" />
    <p className="flex-1">
      {children}
      {items && <span className="block text-muted-foreground">{joinNames(items)}</span>}
    </p>
    {button}
  </div>
);

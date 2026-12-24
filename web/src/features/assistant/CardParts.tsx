// Parts that several cards share.
import type { ReactNode } from 'react';
import type { Item } from '../../../../shared/types.ts';
import { GarmentPicture } from '../../components/GarmentPicture.tsx';
import { Icon } from '../../components/ui/Icon.tsx';

export const GarmentTile = ({ item, width = 240 }: { item: Item; width?: number }) => (
  <span className="block aspect-[4/5] overflow-hidden bg-tile p-1">
    <GarmentPicture
      item={item}
      width={width}
      alt=""
      className="size-full object-contain [&.photo]:object-cover"
    />
  </span>
);

/** A picture with the name and one line below it. */
export const NamedTile = ({ item, note }: { item: Item; note: string }) => (
  <>
    <GarmentTile item={item} />
    <span className="mt-1.5 block truncate text-[13px]">{item.name}</span>
    <span className="block truncate text-[13px] text-muted-foreground">{note}</span>
  </>
);

/** The top of a card, which leads to the page about it. Empty lines are left out. */
export const CardLink = ({
  href,
  title,
  lines,
}: {
  href: string;
  title: string;
  lines: string[];
}) => (
  <a
    href={href}
    className="flex min-h-11 items-center justify-between gap-3 px-4 py-3 no-underline hover:bg-muted/50"
  >
    <span className="text-sm font-medium">
      {title}
      {lines.filter(Boolean).map(line => (
        <span key={line} className="block text-[13px] font-normal text-muted-foreground">
          {line}
        </span>
      ))}
    </span>
    <Icon name="next" size={16} />
  </a>
);

export const NoOutfit = () => <span className="text-[13px] text-muted-foreground">No outfit</span>;

/** "Wash by Thu 16:00", then which pieces. */
export const LabelledNote = ({ label, children }: { label: string; children: ReactNode }) => (
  <>
    <span className="text-muted-foreground">{label}</span> {children}
  </>
);

export const capitalise = (text: string) => text && text[0].toUpperCase() + text.slice(1);

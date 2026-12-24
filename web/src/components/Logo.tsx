// The mark, in the colour of the text around it. ui/logo.svg is the only source: after changing it run `node scripts/icons.ts` for the app icons.
import { cn } from '../lib/cn.ts';
import source from '../ui/logo.svg?raw';

const rootAttributes = /<svg([^>]*)>/.exec(source)![1];
const getRootAttribute = (name: string) =>
  new RegExp(`\\s${name}="([^"]*)"`).exec(rootAttributes)?.[1];
const drawing = source.slice(
  source.indexOf('>', source.indexOf('<svg')) + 1,
  source.lastIndexOf('</svg>'),
);

/** The file as a picture address in one colour, for places that cannot hold an element. */
export function getLogoUrl(ink: string, size: number) {
  const sized = source.replace('<svg', `<svg width="${size}" height="${size}"`);
  return `data:image/svg+xml,${encodeURIComponent(sized.replaceAll('currentColor', ink))}`;
}

export interface LogoProps {
  size?: number;
  /** Only where no word next to it says the name. */
  title?: string;
  className?: string;
}

export const Logo = ({ size = 28, title, className }: LogoProps) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox={getRootAttribute('viewBox')}
    width={size}
    height={size}
    fill={getRootAttribute('fill') ?? 'currentColor'}
    stroke={getRootAttribute('stroke')}
    strokeWidth={getRootAttribute('stroke-width')}
    strokeLinecap={getRootAttribute('stroke-linecap') as 'round'}
    strokeLinejoin={getRootAttribute('stroke-linejoin') as 'round'}
    fillRule={getRootAttribute('fill-rule') as 'evenodd'}
    className={cn('shrink-0', className)}
    role={title ? 'img' : undefined}
    aria-label={title}
    aria-hidden={title ? undefined : true}
    dangerouslySetInnerHTML={{ __html: drawing }}
  />
);

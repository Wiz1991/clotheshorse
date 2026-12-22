// The mark, in the colour of the text around it. logo.svg is the only source: after changing it run `node scripts/icons.ts` for the app icons.
import raw from './logo.svg?raw';
const root = /<svg([^>]*)>/.exec(raw)![1], attr = (k: string) => new RegExp(`\\s${k}="([^"]*)"`).exec(root)?.[1], body = raw.slice(raw.indexOf('>', raw.indexOf('<svg')) + 1, raw.lastIndexOf('</svg>'));
/** The file as a picture address in one colour, for places that cannot hold an element. */
export const logoUrl = (ink: string, size: number) => 'data:image/svg+xml,' + encodeURIComponent(raw.replace('<svg', `<svg width="${size}" height="${size}"`).replaceAll('currentColor', ink));
/** Give a `title` only where no word next to it says the name. */
export const Logo = ({ size = 28, title, className }: { size?: number; title?: string; className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" viewBox={attr('viewBox')} width={size} height={size} fill={attr('fill') ?? 'currentColor'} stroke={attr('stroke')} strokeWidth={attr('stroke-width')} strokeLinecap={attr('stroke-linecap') as 'round'} strokeLinejoin={attr('stroke-linejoin') as 'round'} fillRule={attr('fill-rule') as 'evenodd'} className={'shrink-0 ' + (className ?? '')} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true} dangerouslySetInnerHTML={{ __html: body }} />;

import { findSkyKind, type SkyLike } from './sky-kinds.ts';

export function SkyIcon({ sky, size = 20 }: { sky: SkyLike; size?: number }) {
  const { icon, nightIcon } = findSkyKind(sky);
  const Drawn = sky.night && nightIcon ? nightIcon : icon;
  return <Drawn size={size} strokeWidth={1.5} aria-hidden="true" className="shrink-0" />;
}

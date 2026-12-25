/** Somebody asked their device for less motion. Then things fade instead of moving. */
export const isCalm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** One of the springs in theme.css. */
export function spring(name: 'move' | 'page') {
  const look = getComputedStyle(document.documentElement);
  const time = look.getPropertyValue(`--${name}-time`).trim();
  const duration = Number.parseFloat(time) * (time.endsWith('ms') ? 1 : 1000);
  return { duration, easing: look.getPropertyValue(`--${name}`).trim() };
}

export const fadeIn = (element: Element) => element.animate({ opacity: [0, 1] }, spring('move'));

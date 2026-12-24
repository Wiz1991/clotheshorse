import { Icon } from './Icon.tsx';

const COLORS = { ok: 'var(--good)', warn: 'var(--warn)', bad: 'var(--destructive)' };

/** Good, take care, or wrong. Always beside a word. */
export const StateIcon = ({ state }: { state: keyof typeof COLORS }) => (
  <Icon name={state} size={16} stroke={COLORS[state]} />
);

// A shim: this moved to components/TopBar.tsx.
import { TopBar as NewTopBar, type TopBarProps } from '../components/TopBar.tsx';

export { TOP_BAR as BAR, TopBarSpot as BarSpot } from '../components/TopBar.tsx';
export const TopBar = ({ alone, ...rest }: Omit<TopBarProps, 'isAlone'> & { alone?: boolean }) => (
  <NewTopBar isAlone={alone} {...rest} />
);

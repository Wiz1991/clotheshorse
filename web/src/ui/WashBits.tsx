// A shim: all of this moved to features/laundry, with words for names. New code imports it from there.
import type { Item } from '../../../shared/types.ts';
import type { Wash } from '../../../shared/washing.ts';
import { GarmentWash } from '../features/laundry/GarmentWash.tsx';
import { MachineSettings } from '../features/laundry/MachineSettings.tsx';

export { linkToManual as manualPage } from '../features/laundry/manual-link.ts';

// These have the old, short names of the properties too.
export const Settings = ({ w, big }: { w: Wash; big?: boolean }) => (
  <MachineSettings load={w} isBig={big} />
);
export const OwnWash = ({ i }: { i: Item }) => <GarmentWash item={i} />;

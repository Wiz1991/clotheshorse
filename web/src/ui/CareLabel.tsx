// A shim: this moved to features/garment/CareSign.tsx and CareLabel.tsx.
import { CareSign, type CareSignName } from '../features/garment/CareSign.tsx';

export const Sign = ({ k, className }: { k: CareSignName; className?: string }) => (
  <CareSign name={k} className={className} />
);

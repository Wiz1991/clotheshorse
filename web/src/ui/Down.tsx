// A shim: this moved to components/ServerDown.tsx. lib/store.tsx still imports it from here.
import { ServerDown } from '../components/ServerDown.tsx';

export const Down = ({ retry }: { retry: () => void }) => <ServerDown onRetry={retry} />;

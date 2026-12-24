import { useApp } from '../../lib/store.tsx';
import { LikedLooks } from './LikedLooks.tsx';
import { LikeToWear } from './LikeToWear.tsx';

/** What somebody likes to wear, asked once at the first start. All of it is also under You > Style. */
export function StyleStep() {
  const { s: state } = useApp();
  return (
    <div className="grid gap-8">
      <LikeToWear key={state.settings.look.note} />
      <LikedLooks />
    </div>
  );
}

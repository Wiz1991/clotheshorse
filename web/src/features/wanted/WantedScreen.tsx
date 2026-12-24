// #wardrobe-wanted. Things that are not owned yet: does this one from a shop fit and go with the rest, prices being watched, and what is to be replaced.
import { FindsSection } from './FindsSection.tsx';
import { PriceAlerts } from './PriceAlerts.tsx';
import { Replacements } from './Replacements.tsx';
import { SavedFinds } from './SavedFinds.tsx';
import { ShopCheck } from './ShopCheck.tsx';

export function WantedScreen() {
  return (
    <div className="grid gap-12">
      <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-16">
        <ShopCheck />
        <div className="grid gap-10">
          <PriceAlerts />
          <Replacements />
        </div>
      </div>
      <FindsSection />
      <SavedFinds />
    </div>
  );
}

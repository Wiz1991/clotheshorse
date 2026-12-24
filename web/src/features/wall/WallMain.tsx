import { showWhatIsOn } from '../today/suggestion-session.ts';
import { HomePiecePanel, SwapPanel } from './ChoicePanels.tsx';
import { ComingHome } from './ComingHome.tsx';
import { LaundryList } from './LaundryList.tsx';
import { OutfitView } from './OutfitView.tsx';
import { ThisTablet } from './ThisTablet.tsx';
import type { Wall } from './use-wall.ts';
import { WallPanel } from './WallPanel.tsx';

interface WallMainProps {
  wall: Wall;
  isFit: boolean;
  onDarken: () => void;
}

/** The outfit, or what was opened in its place. */
export function WallMain({ wall, isFit, onDarken }: WallMainProps) {
  const { view, open, suggestion, close } = wall;
  if (open?.kind === 'coming-home') {
    const outing = view.outings.today.find(({ id }) => id === open.outingId);
    if (outing) {
      return (
        <ComingHome
          key={outing.id}
          outing={outing}
          isFit={isFit}
          close={close}
          onSaved={() => showWhatIsOn(suggestion.session)}
        />
      );
    }
  }
  if (open?.kind === 'laundry') {
    return (
      <WallPanel title="Laundry" close={close}>
        <LaundryList wall={wall} />
      </WallPanel>
    );
  }
  if (open?.kind === 'tablet') {
    const darken = () => {
      close();
      onDarken();
    };
    return <ThisTablet close={close} onDarken={darken} />;
  }
  if (open?.kind === 'swap' && view.items.length > 0 && view.mode !== 'home') {
    return <SwapPanel key={open.slot} wall={wall} place={open.slot} isFit={isFit} />;
  }
  if (open?.kind === 'home-piece' && view.mode === 'home') {
    return <HomePiecePanel key={open.item?.id} current={open.item} isFit={isFit} close={close} />;
  }
  return <OutfitView wall={wall} isFit={isFit} />;
}

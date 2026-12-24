import { HomePieceSheet } from '../wardrobe/HomePieceSheet.tsx';
import { SwapSheet } from '../wardrobe/SwapSheet.tsx';
import { BackHomeSheet } from './BackHomeSheet.tsx';
import { showWhatIsOn } from './suggestion-session.ts';
import type { OpenPanel, Today } from './use-today.ts';

/** What was opened on Today: another piece, or the sorting when somebody comes home. */
export function TodayPanel({ panel, today }: { panel: OpenPanel; today: Today }) {
  const { suggestion, close } = today;
  if (panel.kind === 'back-home') {
    return (
      <BackHomeSheet
        key={panel.outing.id}
        outing={panel.outing}
        close={close}
        onSaved={() => showWhatIsOn(suggestion.session)}
      />
    );
  }
  if (panel.kind === 'home-piece') {
    return <HomePieceSheet key={panel.item?.id} current={panel.item} close={close} />;
  }
  return (
    <SwapSheet
      key={panel.place}
      place={panel.place}
      outfit={panel.outfit}
      context={panel.context}
      items={suggestion.items}
      planned={panel.planned}
      onPick={panel.onPick}
      close={close}
    />
  );
}

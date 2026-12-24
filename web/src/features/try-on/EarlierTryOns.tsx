import { useApp } from '../../lib/store.tsx';
import { TriedOn } from './TriedOn.tsx';
import { listOwnTryOns } from './try-ons.ts';

export interface EarlierTryOnsProps {
  chosenId: string;
  onChoose: (id: string) => void;
}

export function EarlierTryOns({ chosenId, onChoose }: EarlierTryOnsProps) {
  const { s: state } = useApp();
  const tryOns = listOwnTryOns(state);
  // the one on screen already is no choice
  const hasChoice = tryOns.length > 1 || (tryOns.length === 1 && tryOns[0].id !== chosenId);
  if (!hasChoice) {
    return null;
  }
  return (
    <section aria-label="Earlier">
      <h2 className="mb-2 font-medium">Earlier</h2>
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {tryOns.map(tried => (
          <li key={tried.id} className="min-w-0">
            <button
              type="button"
              aria-pressed={tried.id === chosenId}
              className="block w-full text-left"
              onClick={() => onChoose(tried.id)}
            >
              <TriedOn tried={tried} isChosen={tried.id === chosenId} className="aspect-[2/3]" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

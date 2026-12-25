import { dryWhen } from '../../../../shared/logic.ts';
import { StageMessage } from '../../components/stage/StageMessage.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { useApp } from '../../lib/store.tsx';
import { explainNothing } from './nothing-to-wear.ts';
import type { Suggestion } from './suggestion.ts';

/** Why there is no outfit, and the way to where that can be changed. */
export function NothingToWear({ suggestion }: { suggestion: Suggestion }) {
  const { s: state } = useApp();
  const { title, drawing, toWash, link } = explainNothing(state, suggestion, at =>
    dryWhen(at, state.now),
  );
  if (toWash?.length) {
    return (
      <StageMessage text={title} drawing={drawing}>
        <Button asChild size="sm">
          <a href="#laundry">
            <Icon name="basket" />
            Laundry
          </a>
        </Button>
      </StageMessage>
    );
  }
  return (
    <StageMessage text={title} drawing={drawing}>
      {link && (
        <Button asChild variant="outline" size="sm">
          <a href={link[0]}>{link[1]}</a>
        </Button>
      )}
    </StageMessage>
  );
}

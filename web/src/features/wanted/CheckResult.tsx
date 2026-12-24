import type { Item } from '../../../../shared/types.ts';
import { Accordion } from '../../components/ui/accordion.tsx';
import { Button } from '../../components/ui/button.tsx';
import { copyText } from '../../lib/copy-text.ts';
import { dropFullStop } from '../../lib/drop-full-stop.ts';
import { parseSizes, writeQuestion } from '../../lib/fitcheck/index.ts';
import { useApp } from '../../lib/store.tsx';
import { FitDetails, FoldedSection } from '../fit/FitDetails.tsx';
import { SizeOptions } from '../fit/SizeOptions.tsx';
import { Verdict } from '../fit/Verdict.tsx';
import type { SizeVerdict } from './judge-sizes.ts';
import type { ShopCheckState } from './use-shop-check.ts';

export interface CheckResultProps {
  check: ShopCheckState;
  verdict: SizeVerdict;
  product: Item;
  name: string;
}

export function CheckResult(props: CheckResultProps) {
  const { check, verdict, product } = props;
  const { sizes, advice, selected } = verdict;
  if (!advice) {
    return <UnknownFit {...props} />;
  }
  const best = sizes[advice.at];
  return (
    <>
      <Verdict
        verdict={best.judged.k}
        text={best.size ? dropFullStop(advice.text) : best.judged.text}
      />
      {sizes.length > 1 && (
        <SizeOptions
          sizes={sizes}
          chosenIndex={verdict.selectedIndex}
          onChoose={selectedIndex => check.change({ selectedIndex })}
        />
      )}
      {selected.judged.k === 'unknown' ? (
        <Verdict verdict="unknown" text={selected.judged.text} />
      ) : (
        <FitDetails item={product} judged={selected.judged} />
      )}
    </>
  );
}

/** Nothing to judge by: why, and what can be done about it. */
function UnknownFit({ check, verdict, name }: CheckResultProps) {
  const isBodyMissing = verdict.selected.judged.why === 'body';
  return (
    <>
      <Verdict verdict="unknown" text="Fit unknown" />
      {verdict.notes.map(note => (
        <p key={note} className="-mt-4 text-sm text-muted-foreground">
          {dropFullStop(note)}
        </p>
      ))}
      {isBodyMissing ? (
        <div>
          <Button asChild size="sm">
            <a href="#you-size">Add my size</a>
          </Button>
        </div>
      ) : (
        <>
          {check.draft.mode === 'link' && <OtherWays change={check.change} />}
          {check.isTypeKnown && <ShopMessage check={check} name={name} />}
        </>
      )}
    </>
  );
}

const OtherWays = ({ change }: Pick<ShopCheckState, 'change'>) => (
  <div className="flex flex-wrap gap-2">
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={() => change({ mode: 'chart', readFits: null })}
    >
      Paste chart
    </Button>
    <Button type="button" variant="outline" size="sm" onClick={() => change({ mode: 'numbers' })}>
      Enter numbers
    </Button>
  </div>
);

/** A question for the shop about the measurements, ready to send. */
function ShopMessage({ check, name }: Pick<CheckResultProps, 'check' | 'name'>) {
  const { say } = useApp();
  const question = writeQuestion(check.draft.type, parseSizes(check.draft.sizes), name);
  const copy = async () => {
    const isCopied = await copyText(question);
    say(isCopied ? 'Copied' : 'Select and copy the text');
  };
  return (
    <Accordion type="single" collapsible className="border-t">
      <FoldedSection title="Message to the shop">
        <p>{question}</p>
        <div>
          <Button type="button" variant="outline" size="sm" onClick={copy}>
            Copy
          </Button>
        </div>
      </FoldedSection>
    </Accordion>
  );
}

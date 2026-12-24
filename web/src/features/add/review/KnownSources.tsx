import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '../../../components/ui/accordion.tsx';
import type { KnownFacts } from '../drafts/known-facts.ts';

/** "From the shop page" becomes "Shop page". */
function shortenSource(text: string) {
  const source = text.replace(/^(From the |From |A )/, '');
  return source[0].toUpperCase() + source.slice(1);
}

/** Where the facts in the form came from, for who wants to know. */
export function KnownSources({ facts }: { facts: KnownFacts[] }) {
  if (!facts.length) {
    return null;
  }
  return (
    <Accordion type="single" collapsible>
      <AccordionItem value="from" className="border-b!">
        <AccordionTrigger className="items-center py-4 font-normal hover:no-underline">
          Sources
        </AccordionTrigger>
        <AccordionContent className="pb-6">
          <dl className="grid grid-cols-[96px_minmax(0,1fr)] gap-y-2 text-sm [&_dt]:text-muted-foreground">
            {facts.map(({ from, what }) => (
              <div key={from} className="contents">
                <dt>{shortenSource(from)}</dt>
                <dd>{what}</dd>
              </div>
            ))}
          </dl>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}

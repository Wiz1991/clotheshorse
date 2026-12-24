import type { Item, TryOn } from '../../../../shared/types.ts';
import { GarmentPicture } from '../../components/GarmentPicture.tsx';
import { StateIcon } from '../../components/ui/StateIcon.tsx';
import { linkToGarment } from '../../lib/garment.ts';
import { useApp } from '../../lib/store.tsx';
import { cap as startWithCapital } from '../../lib/words.ts';
import { describeFit } from '../fit/fit-note.ts';
import { VerdictIcon } from '../fit/Verdict.tsx';

function FitOfPiece({ item }: { item: Item }) {
  const { s: state } = useApp();
  const note = describeFit(item, state);
  return (
    <li>
      <a
        href={`${linkToGarment(item)}/fit`}
        className="flex min-h-[67px] items-center gap-3 py-1.5 no-underline"
      >
        <span className="block h-[54px] w-11 shrink-0 bg-tile p-0.5">
          <GarmentPicture
            item={item}
            width={160}
            alt=""
            className="size-full object-contain [&.photo]:object-cover"
          />
        </span>
        <span className="min-w-0">
          <span className="block truncate text-[15px]">{item.name}</span>
          <span className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
            <VerdictIcon verdict={note.k} />
            {note.text}
          </span>
        </span>
      </a>
    </li>
  );
}

/** What can be said about the fit, and what the picture changed besides the clothes. */
export function TryOnFit({ items, tried }: { items: Item[]; tried: TryOn }) {
  const changes = tried.checks?.filter(check => !check.ok) ?? [];
  return (
    <>
      <h2 className="mb-2 font-medium">Fit</h2>
      <ul className="divide-y border-y" aria-label="Fit">
        {items.map(item => (
          <FitOfPiece key={item.id} item={item} />
        ))}
      </ul>
      {changes.length > 0 && (
        <ul className="mt-3 grid gap-1 text-[13px]" aria-label="Changed in the picture">
          {changes.map(change => (
            <li key={change.name} className="flex items-start gap-2 [&>svg]:mt-0.5">
              <StateIcon state="warn" />
              {startWithCapital((change.note || change.name).replace(/\.$/, ''))}
            </li>
          ))}
        </ul>
      )}
      {tried.state === 'ready' && (
        <p className="mt-3 text-[13px] text-muted-foreground">
          Worked out from sizes. The picture only shows the style.
        </p>
      )}
    </>
  );
}

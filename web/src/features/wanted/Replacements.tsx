import { useMemo, useState } from 'react';
import { slot } from '../../../../shared/logic.ts';
import type { Item } from '../../../../shared/types.ts';
import { GarmentPicture } from '../../components/GarmentPicture.tsx';
import { PickGarmentSheet } from '../../components/PickGarmentSheet.tsx';
import { SectionHeading } from '../../components/SectionHeading.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { MovingList } from '../../components/ui/MovingList.tsx';
import { SegmentedControl } from '../../components/ui/SegmentedControl.tsx';
import { linkToGarment } from '../../lib/garment.ts';
import { useApp } from '../../lib/store.tsx';

/** Tags that say a piece should be bought again. */
const REPLACE_TAG = /^(replace|replace soon|buy again|buy another|wanted|look for)$/i;
const findReplaceTag = (item: Item) => item.tags.find(tag => REPLACE_TAG.test(tag));
const listOtherTags = (item: Item) => item.tags.filter(tag => !REPLACE_TAG.test(tag));

/** Pieces that are worn out, or so good that they should be bought again. Marked here or on the page of the piece. */
export function Replacements() {
  const { s: state } = useApp();
  const [isAdding, setIsAdding] = useState(false);
  const marked = state.items.filter(findReplaceTag);
  return (
    <section aria-label="Replace">
      <SectionHeading title="Replace">
        <Button
          variant="outline"
          size="sm"
          aria-label="Add replacement"
          onClick={() => setIsAdding(true)}
        >
          <Icon name="plus" size={16} />
          Add
        </Button>
      </SectionHeading>
      {marked.length > 0 && (
        <MovingList className="divide-y border-y">
          {marked.map(item => (
            <ReplacementRow key={item.id} item={item} />
          ))}
        </MovingList>
      )}
      {isAdding && <AddReplacementSheet close={() => setIsAdding(false)} />}
    </section>
  );
}

function ReplacementRow({ item }: { item: Item }) {
  const { act } = useApp();
  const reason = /^replace/i.test(findReplaceTag(item) ?? '') ? 'Replace' : 'Buy again';
  const remove = () =>
    act('PATCH', `/api/items/${item.id}`, { tags: listOtherTags(item) }, 'Removed');
  return (
    <li className="flex min-h-20 items-center gap-3 py-3">
      <span className="block h-14 w-11 shrink-0 bg-tile">
        <GarmentPicture item={item} width={160} alt="" className="size-full object-contain p-0.5" />
      </span>
      <p className="flex-1 text-sm">
        <a href={linkToGarment(item)} className="-my-3 block py-3 no-underline hover:underline">
          {item.name}
        </a>
        <span className="block text-[13px] text-muted-foreground">
          {[reason, item.size].filter(Boolean).join(', ')}
        </span>
      </p>
      <Button
        variant="ghost"
        size="icon"
        className="-mr-2"
        aria-label={`Remove ${item.name}`}
        title="Remove"
        onClick={remove}
      >
        <Icon name="close" size={18} />
      </Button>
    </li>
  );
}

function AddReplacementSheet({ close }: { close: () => void }) {
  const { s: state, act } = useApp();
  const [tag, setTag] = useState<'replace' | 'buy again'>('replace');
  const mostWorn = useMemo(
    () =>
      state.items
        .filter(item => !findReplaceTag(item) && slot(item) !== 'base')
        .sort((a, b) => b.total - a.total),
    [state.items],
  );
  const mark = async (item: Item) => {
    if (await act('PATCH', `/api/items/${item.id}`, { tags: [...item.tags, tag] }, 'Added')) {
      close();
    }
  };
  return (
    <PickGarmentSheet title="Add replacement" items={mostWorn} close={close} onPick={mark}>
      <div>
        <SegmentedControl
          label="Reason"
          value={tag}
          onChange={setTag}
          options={[
            ['replace', 'Replace'],
            ['buy again', 'Buy again'],
          ]}
        />
      </div>
    </PickGarmentSheet>
  );
}

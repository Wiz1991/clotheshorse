// The stylist: looks at the photos of the person and at the clothes they wear most, and says what works on them. Only when asked.
import { useState } from 'react';
import type { Item } from '../../../shared/types.ts';
import { useApp } from '../lib/store.tsx';
import { able, date } from '../lib/words.ts';
import { useWhere } from './Confirm.tsx';
import { Icon, Pic, Spinner, Toggle } from './kit.tsx';
import { Head, href } from './Pieces.tsx';
import { Button } from './shadcn/button.tsx';

/** `short`: only the button and the photos, for the first start. */
export function StylistAdvice({ short = false }: { short?: boolean }) {
  const { s, act } = useApp();
  const { advice } = s;
  const isOn = able(s, 'read');
  const isBusy = s.notices.some(notice => notice.key === 'style:running');
  const failed = s.notices.find(notice => notice.key === 'style');
  const hasPhotos = s.bodyPhotos.some(photo => photo.kind === 'face' || photo.kind === 'front');
  const [choice, choose] = useState<boolean | null>(null);
  const sendsPhotos = hasPhotos && (choice ?? !advice); // once is enough: what was seen is kept
  const service = useWhere(isOn && hasPhotos)?.read;
  if (!isOn && !advice) return null;
  const about = short ? [] : (advice?.pieces ?? []).flatMap(said => {
    const item = s.items.find(({ id }) => id === said.id);
    return item ? [{ ...said, item }] : [];
  });
  return (
    <section aria-label="Advice">
      <Head title="Advice" note={advice && !isBusy ? date(advice.at) : undefined}>
        {isOn && (
          <Button variant="outline" size="sm" disabled={isBusy || (sendsPhotos && !service)} onClick={() => act('POST', '/api/style/advice', { photos: sendsPhotos })}>
            {isBusy ? <Spinner label="Working" /> : advice ? 'Update' : 'Get advice'}
          </Button>
        )}
      </Head>
      {advice?.sum && <p className="max-w-prose text-[15px] leading-relaxed">{advice.sum}</p>}
      {failed && !isBusy && <p className="text-sm text-destructive">{failed.body}</p>}
      {isOn && hasPhotos && (
        <div className="mt-2">
          <Toggle on={sendsPhotos} set={choose}><span className="text-sm">Send my photos along</span></Toggle>
          {sendsPhotos && service && <p className="text-[13px] text-muted-foreground">Goes to {service}, to see your build and colouring</p>}
        </div>
      )}
      {about.length > 0 && (
        <div className="mt-6 grid gap-6">
          <OwnPieces title="Works on you" pieces={about.filter(({ works }) => works)} />
          <OwnPieces title="Works less" pieces={about.filter(({ works }) => !works)} />
        </div>
      )}
    </section>
  );
}

function OwnPieces({ title, pieces }: { title: string; pieces: { item: Item; text: string }[] }) {
  if (!pieces.length) return null;
  return (
    <div>
      <h3 className="mb-2 text-sm text-muted-foreground">{title}</h3>
      <ul className="divide-y border-y">
        {pieces.map(({ item, text }) => (
          <li key={item.id}>
            <a href={href(item)} className="flex items-center gap-3 py-2 text-sm no-underline">
              <span className="h-14 w-11 shrink-0 bg-tile p-0.5"><Pic item={item} w={160} alt="" className="size-full object-contain" /></span>
              <span className="min-w-0 flex-1"><span className="block truncate">{item.name}</span><span className="block text-[13px] text-muted-foreground">{text}</span></span>
              <Icon k="next" size={16} />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

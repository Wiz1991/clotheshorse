// Pictures of looks the person likes. A model says what they have in common and how to wear that; the pictures are not kept.
import { useState } from 'react';
import { smaller } from '../lib/photo.ts';
import { useApp } from '../lib/store.tsx';
import { able, n } from '../lib/words.ts';
import { Choose } from './add/Choose.tsx';
import { useWhere } from './Confirm.tsx';
import { Icon, Spinner } from './kit.tsx';
import { Head } from './Pieces.tsx';
import { Button } from './shadcn/button.tsx';

const MOST_PICTURES = 9;

export function LikedLooks() {
  const { s, act, say } = useApp();
  const [isReading, setReading] = useState(false);
  const canRead = able(s, 'read');
  const service = useWhere(canRead)?.read;
  const liked = s.settings.look.liked;
  if (!canRead && !liked) return null;

  const read = async (files: File[]) => {
    setReading(true);
    try {
      const form = new FormData();
      for (const file of files.slice(0, MOST_PICTURES)) form.append('file', await smaller(file), 'look.jpg');
      await act('POST', '/api/style/liked', form, 'Added');
    } catch (error) {
      say((error as Error).message, { bad: true });
    }
    setReading(false);
  };

  return (
    <section aria-label="Looks you like">
      <Head title="Looks you like">
        {isReading ? <Spinner label="Reading" /> : canRead && (
          <Choose variant="outline" size="sm" many on={read} label="Add pictures of looks you like"><Icon k="plus" size={16} />Pictures</Choose>
        )}
      </Head>
      {liked && (
        <>
          <p className="max-w-prose text-sm">{liked.words}</p>
          {liked.onYou.length > 0 && <ul className="mt-3 grid gap-2 text-sm">{liked.onYou.map(tip => <li key={tip} className="flex items-start gap-2"><Icon k="ok" size={16} />{tip}</li>)}</ul>}
          <div className="mt-2 flex items-center justify-between gap-3">
            <span className="text-[13px] text-muted-foreground">From {n(liked.pictures, 'picture')}</span>
            <Button variant="ghost" size="sm" className="font-normal text-muted-foreground" onClick={() => act('DELETE', '/api/style/liked', undefined, 'Deleted')}>Delete</Button>
          </div>
        </>
      )}
      {canRead && service && <p className="mt-1 text-[13px] text-muted-foreground">Up to {MOST_PICTURES} at a time. {service} reads them once, Dresser doesn’t keep them.</p>}
    </section>
  );
}

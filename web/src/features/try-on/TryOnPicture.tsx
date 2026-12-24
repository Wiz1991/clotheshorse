import type { ReactNode } from 'react';
import type { TryOn } from '../../../../shared/types.ts';
import { Icon } from '../../components/ui/Icon.tsx';
import { Spinner } from '../../components/ui/Spinner.tsx';
import { cn } from '../../lib/cn.ts';
import { getMediaUrl } from '../../lib/garment.ts';

const FRAME = 'relative aspect-[2/3] w-full overflow-hidden';

const Message = ({ title, text }: { title: ReactNode; text: string }) => (
  <div
    className={cn(
      FRAME,
      'grid place-content-center justify-items-center gap-1 bg-card p-6 text-center',
    )}
  >
    {title}
    <p className="text-sm text-muted-foreground">{text}</p>
  </div>
);

/** The picture, or how far it is. */
export function TryOnPicture({ tried, name }: { tried: TryOn; name: string }) {
  if (tried.state === 'ready' && tried.media) {
    return (
      <figure className={cn(FRAME, 'bg-tile')}>
        <img
          src={getMediaUrl(tried.media, 1100)}
          alt={`${name} on you, made by AI`}
          className="absolute inset-0 size-full object-contain"
        />
        <figcaption className="absolute top-2 left-2 rounded-sm bg-black/75 px-2 py-1 text-[13px] text-white">
          AI picture
        </figcaption>
      </figure>
    );
  }
  if (tried.state === 'working') {
    const title = (
      <>
        <Spinner />
        <p className="mt-3 text-[15px]" role="status">
          {tried.step || 'Making the picture'}
        </p>
      </>
    );
    return <Message title={title} text="About 1 minute. You can leave." />;
  }
  const title = (
    <>
      <Icon name="warn" />
      <p className="mt-2 text-[15px] font-medium" role="alert">
        No picture this time
      </p>
    </>
  );
  return <Message title={title} text={tried.error?.replace(/\.$/, '') ?? 'Try again'} />;
}

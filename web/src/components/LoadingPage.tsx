// The shape of the page while the wardrobe is on its way, so that nothing jumps when it comes.
import { cn } from '../lib/cn.ts';
import { Logo } from '../ui/Logo.tsx';
import { Skeleton } from './ui/skeleton.tsx';

const Block = ({ className }: { className: string }) => (
  <Skeleton className={cn('rounded-none', className)} />
);

const TILES = [1, 2, 3, 4, 5];
const TILES_ON_PHONE = 4;

export const LoadingPage = () => (
  <div role="status" aria-label="Loading">
    <div className="border-b">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center px-4 lg:h-16 lg:px-8">
        <Logo size={30} />
      </div>
    </div>
    <div className="mx-auto grid max-w-[1440px] gap-10 px-4 pt-3 lg:grid-cols-[minmax(0,1fr)_380px] lg:px-8 lg:pt-5">
      <div>
        <Block className="h-15 lg:h-11" />
        <div className="mt-3 grid grid-cols-2 gap-2 lg:mt-4 lg:grid-cols-3 lg:gap-y-14">
          {TILES.map(tile => (
            <Block
              key={tile}
              className={cn('aspect-square', tile > TILES_ON_PHONE && 'max-lg:hidden')}
            />
          ))}
        </div>
      </div>
      <div className="grid content-start gap-4 max-lg:hidden">
        <Block className="h-11" />
        <Block className="h-5 w-3/5" />
        <Block className="h-30" />
        <Block className="h-30" />
      </div>
    </div>
  </div>
);

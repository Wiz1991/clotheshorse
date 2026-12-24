import { TabsList, TabsTrigger } from './ui/tabs.tsx';

export interface TabBarProps {
  tabs: [value: string, name: string, count?: number][];
}

/** The tabs under the page heading of Wardrobe and You. */
export const TabBar = ({ tabs }: TabBarProps) => (
  <div className="mb-6 border-b">
    <TabsList variant="line" className="-ml-2 h-auto! gap-2 p-0">
      {tabs.map(([value, name, count]) => (
        <TabsTrigger
          key={value}
          value={value}
          className="h-11 flex-none rounded-none border-0! bg-transparent! px-2 text-[15px] font-normal shadow-none! after:inset-x-2! after:bottom-[-1px]! after:h-px!"
        >
          {name}
          {!!count && <span className="text-[13px] text-muted-foreground">{count}</span>}
        </TabsTrigger>
      ))}
    </TabsList>
  </div>
);

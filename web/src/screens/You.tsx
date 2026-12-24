// #you. Everything about the person: sizes, style, photos of them and what they tried on, and the settings.
import { useApp } from '../lib/store.tsx';
import { go } from '../lib/route.ts';
import { Seg } from '../ui/kit.tsx';
import { BodyForm } from '../ui/BodyForm.tsx';
import { Best } from '../ui/FitCheck.tsx';
import { UnitSwitch } from '../ui/FitReport.tsx';
import { Head, Page } from '../ui/Pieces.tsx';
import { TabBar } from '../ui/ShopBits.tsx';
import { UsualSizes } from '../ui/Sizes.tsx';
import { Settings } from '../ui/Settings.tsx';
import { Tabs, TabsContent } from '../ui/shadcn/tabs.tsx';
import { TryOn } from './FitTryOn.tsx';
import { Style } from './FitStyle.tsx';

/** Any other name is one of the settings: #you-weather opens that sheet. */
const VIEWS = ['size', 'style', 'photos'];
export function You({ id, part }: { id: string; part: string }) {
  const view = !id ? 'size' : VIEWS.includes(id) ? id : 'settings';
  return <Page><div className="mb-2 flex min-h-11 items-center"><h1 className="text-2xl font-medium">You</h1></div>
    <Tabs value={view} onValueChange={v => go('you-' + v)} className="gap-0"><TabBar tabs={[['size', 'Size'], ['style', 'Style'], ['photos', 'Photos'], ['settings', 'Settings']]} />
      <TabsContent value="size"><Size /></TabsContent>
      <TabsContent value="style"><Style measure={() => go('you-size')} /></TabsContent>
      <TabsContent value="photos"><TryOn key={part} ids={part.split(',').filter(Boolean).map(decodeURIComponent)} /></TabsContent>
      <TabsContent value="settings"><Settings key={id} id={id} /></TabsContent></Tabs></Page>;
}
function Size() {
  const { s, act } = useApp();
  return <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,420px)_minmax(0,420px)] lg:gap-16">
    <section aria-label="Measurements"><Head title="Measurements"><UnitSwitch /></Head><BodyForm /></section>
    <section aria-label="Clothes"><Head title="Clothes" /><div className="border-t"><UsualSizes />
      <div className="flex min-h-14 items-center justify-between gap-4 border-b py-2 text-sm"><span aria-hidden="true">Department</span><Seg label="Department" value={s.settings.dept} set={dept => act('PATCH', '/api/settings', { dept }, 'Saved')} options={[['women', 'Women'], ['men', 'Men'], ['any', 'Both']]} /></div><Best /></div></section></div>;
}

import { lazy, Suspense, useEffect, useState, type ComponentType } from 'react';
import { api } from './lib/api.ts';
import { AppProvider, useApp } from './lib/store.tsx';
import { moved, useRoute } from './lib/route.ts';
import { useWide } from './lib/wide.ts';
import { washTasks } from '../../shared/logic.ts';
import { Icon, Spinner, type IconName } from './ui/kit.tsx';
import { Button } from './ui/shadcn/button.tsx';
import { WeatherNow } from './ui/WeatherBits.tsx';
import { Logo } from './ui/Logo.tsx';
import { Login } from './screens/Login.tsx';
import { cleared, settle, turn } from './lib/who.ts';
import { BAR, BarSpot } from './ui/Bar.tsx';
import { UpdateBar } from './lib/pwa.tsx';
import { InstallBar, offerInstall } from './lib/install.tsx';
import { AssistantButton, AssistantHost, AssistantTab } from './ui/chat/index.tsx';
const L = (f: () => Promise<{ [k: string]: ComponentType<any> }>, k: string) => lazy(async () => { const m = await f(); return m ? { default: m[k] } : new Promise<never>(() => {}); /* files gone: pwa.tsx reloads the page */ });
const SCREENS: Record<string, ComponentType<{ id: string; part: string }>> = {
  today: L(() => import('./screens/Home.tsx'), 'Home'), wall: L(() => import('./screens/Wall.tsx'), 'Wall'), wardrobe: L(() => import('./screens/Wardrobe.tsx'), 'Wardrobe'), item: L(() => import('./screens/Item.tsx'), 'ItemScreen'), add: L(() => import('./screens/Add.tsx'), 'Add'),
  laundry: L(() => import('./screens/Laundry.tsx'), 'Laundry'), plan: L(() => import('./screens/Plan.tsx'), 'PlanScreen'), trip: L(() => import('./screens/Trip.tsx'), 'TripScreen'), you: L(() => import('./screens/You.tsx'), 'You'), welcome: L(() => import('./screens/Welcome.tsx'), 'Welcome'),
};
const TABS: [string, string, IconName][] = [['today', 'Today', 'today'], ['wardrobe', 'Wardrobe', 'wardrobe'], ['laundry', 'Laundry', 'laundry'], ['plan', 'Plan', 'plan']];
const PARENT: Record<string, string> = { item: 'wardrobe', add: 'wardrobe', trip: 'plan' };
function Shell() {
  const { s, toast, undo, dismiss, offline } = useApp(), route = useRoute(), tablet = s.role === 'tablet', wide = useWide();
  const name = tablet ? 'wall' : SCREENS[route.name] ? (!s.settings.onboarded && !s.items.length && route.name === 'today' ? 'welcome' : route.name) : 'today', Screen = SCREENS[name], bare = name === 'wall' || name === 'welcome';
  const due = washTasks(s).filter(t => t.by < s.now + 1.5 * 864e5).length, drafts = s.drafts.filter(d => d.state !== 'working').length;
  // a link to an event opens it in the list that is already there, and the views of one screen stay in place
  const whole = ['plan', 'wardrobe', 'you'].includes(name), page = whole ? name : route.name + route.id, at0 = name === 'plan' ? name : name + route.id; useEffect(() => { scrollTo(0, 0); document.title = (name === 'you' ? 'You' : TABS.find(t => t[0] === name)?.[1] ?? 'Dresser') + (name === 'wall' ? '' : ' · Dresser'); }, [at0]);
  useEffect(() => { const h = location.hash.slice(1), to = moved(h); if (to !== h) history.replaceState(history.state, '', '#' + to); }); // so that the old address is not the one that gets kept
  useEffect(() => { if (!tablet) offerInstall(); }, [tablet]);
  const at = PARENT[name] ?? name, tab = 'hit-x flex items-center text-sm no-underline text-muted-foreground hover:text-foreground aria-[current]:text-foreground';
  const dot: Record<string, string | false> = { laundry: due > 0 && `${due} due`, wardrobe: drafts > 0 && `${drafts} to review` };
  const link = ([k, t, i]: (typeof TABS)[number], low: boolean) => <a key={k} href={'#' + k} aria-current={at === k ? 'page' : undefined} className={tab + (low ? ' flex-1 flex-col justify-center gap-0.5 pt-2 pb-1.5 text-[11px]' : ' h-16 border-b border-transparent aria-[current]:border-foreground')}>{low && <Icon k={i} size={22} />}{t}{dot[k] && <span className={'absolute size-1.5 rounded-full bg-destructive ' + (low ? 'top-2 left-[calc(50%+12px)]' : 'top-1/2 left-full ml-1 -translate-y-1/2' /* outside the word, or the line below it would be wider than the word */)}><span className="sr-only">{dot[k]}</span></span>}</a>;
  return <>
    {!bare && <header id="bar" className={BAR + ' sticky top-0 z-20 mr-[calc(-1*env(safe-area-inset-right,0px))] ml-[calc(-1*env(safe-area-inset-left,0px))] border-b bg-background pr-[env(safe-area-inset-right,0px)] pl-[env(safe-area-inset-left,0px)]'}><div className="mx-auto flex h-14 max-w-[1440px] items-center gap-2 px-4 lg:h-16 lg:gap-8 lg:px-8"><a data-logo="" className="hit-x -ml-1 flex py-2 no-underline" href="#today" aria-label="Dresser, today"><Logo size={30} /></a><BarSpot />
      <nav className="hidden gap-7 lg:flex" aria-label="Main">{TABS.map(t => link(t, false))}</nav>
<<<<<<< HEAD
      <div className="-mr-2.5 ml-auto flex min-w-0 items-center">{!wide && name === 'today' && s.forecast && <WeatherNow bar f={s.forecast} now={s.now} />}<AssistantButton /><Button asChild variant="ghost" size="icon" title="You" data-you=""><a href="#you" aria-label="You" aria-current={name === 'you' ? 'page' : undefined}><Icon k="person" /></a></Button></div></div></header>}
=======
      <div className="-mr-2.5 ml-auto flex min-w-0 items-center">{!wide && name === 'today' && s.forecast && <WeatherNow bar f={s.forecast} now={s.now} />}<AssistantButton /><Button asChild variant="ghost" size="icon" title="You"><a href="#you" aria-label="You" aria-current={name === 'you' ? 'page' : undefined}><Icon k="person" /></a></Button></div></div></header>}
>>>>>>> origin/main
    {offline && <div className="border-b px-4 py-1.5 text-center text-[13px] text-muted-foreground" role="status">Offline</div>}
    <main id="view" className={'v-' + name + (bare ? '' : ' max-lg:pb-[calc(4.5rem+env(safe-area-inset-bottom,0px))]')}><Suspense fallback={<Wait />}><Screen key={page} id={route.id} part={route.part} /></Suspense></main>
    {!bare && <nav className="fixed inset-x-0 bottom-0 z-20 flex border-t bg-background pr-[env(safe-area-inset-right,0px)] pb-[env(safe-area-inset-bottom,0px)] pl-[env(safe-area-inset-left,0px)] lg:hidden" aria-label="Main">{TABS.slice(0, 2).map(t => link(t, true))}<AssistantTab />{TABS.slice(2).map(t => link(t, true))}</nav>}
    {toast && <div id="toast" className={'pointer-events-auto fixed left-1/2 z-[60] flex w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-4 rounded-md max-sm:w-[calc(100vw-1rem)] max-sm:max-w-none max-sm:justify-between py-1 pr-1 pl-4 text-sm ' + (name === 'wall' ? 'top-[calc(.75rem+env(safe-area-inset-top,0px))] sm:gap-6 sm:pl-6 sm:text-xl sm:[&_button]:h-14 sm:[&_button]:px-5 sm:landscape:top-[30%] sm:landscape:right-6 sm:landscape:left-auto sm:landscape:translate-x-0 ' /* between the clock and the wash, or beside the clock on an upright screen */ : (name === 'welcome' ? 'max-lg:top-[calc(3.75rem+env(safe-area-inset-top,0px))]' /* under its Close button */ : 'max-lg:top-[calc(2px+env(safe-area-inset-top,0px))]') + ' lg:bottom-[calc(1.5rem+var(--dock,0px))] ') /* over the bar at the top, so it never covers the piece that is dealt with next */ + (toast.bad ? 'bg-destructive text-white dark:text-black' : 'bg-foreground text-background')} role={toast.bad ? 'alert' : 'status'} key={toast.n}>{toast.text}<button className="h-11 px-3 font-medium underline-offset-4 hover:underline lg:pointer-fine:h-9" onClick={toast.undo ? undo : dismiss} aria-label={toast.undo ? undefined : 'Dismiss'}>{toast.undo ? 'Undo' : <Icon k="close" size={16} />}</button></div>}
    {!bare && <AssistantHost />}
    {!toast && name !== 'wall' && <UpdateBar />}
    {!bare && <InstallBar />}
  </>;
}
const Wait = () => <div className="grid min-h-[60vh] place-content-center"><Spinner /></div>;
interface Session { role: string | null; /** what this server is set up for */ google: boolean; owner: boolean; who?: string }
export function App() {
  const [ses, set] = useState<Session | null>(null), [err, setErr] = useState(''), [wall, setWall] = useState(0), route = useRoute();
  const check = () => api<Session>('GET', '/api/session').then(async x => { if (!x.role) await cleared(); else if (x.who && !await settle(x.who)) return location.reload(); set(x); setErr(''); }, e => setErr(e.message));
  // a page keeps things of its person in memory, so it starts afresh when they are out or somebody else is in. Only a tablet on the wall changes places without a reload, which would end its full screen
  useEffect(() => { check(); const out = () => location.reload(), other = async (e: Event) => { const n = (e as CustomEvent<{ role: string; who: string }>).detail; if (n.role !== 'tablet') return out(); await turn(n.who); setWall(v => v + 1); }; addEventListener('dresser:signed-out', out); addEventListener('dresser:who', other); return () => { removeEventListener('dresser:signed-out', out); removeEventListener('dresser:who', other); }; }, []);
  useEffect(() => { if (err) { const t = setInterval(check, 5000); return () => clearInterval(t); } }, [err]); // a tablet on the wall has nobody to press Try again
  if (err) return <div className="grid min-h-[60vh] place-content-center justify-items-center gap-4 p-6 text-center"><p>{err}</p><Button variant="outline" onClick={check}><Icon k="refresh" />Try again</Button></div>;
  if (!ses) return <Wait />;
  if (!ses.role) return <Login google={ses.google} owner={ses.owner} done={check} />;
  return <AppProvider key={wall} loading={<Wait />}><Shell /></AppProvider>;
}

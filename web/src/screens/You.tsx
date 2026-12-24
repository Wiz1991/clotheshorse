// #you. Everything about the person: sizes, style, photos of them with what they tried on, and the settings. A laptop has the list beside the page; on a phone #you is the list and each line opens a page.
import type { ReactNode } from 'react';
import type { State } from '../../../shared/types.ts';
import { go } from '../lib/route.ts';
import { useApp } from '../lib/store.tsx';
import { useWide } from '../lib/wide.ts';
import { able, n } from '../lib/words.ts';
import { TopBar } from '../ui/Bar.tsx';
import { BodyForm } from '../ui/BodyForm.tsx';
import { BodyPhotos, latestShot, SHOTS, TakePhotos } from '../ui/BodyPhotos.tsx';
import { Best } from '../ui/FitCheck.tsx';
import { UnitSwitch } from '../ui/FitReport.tsx';
import { Icon, Seg } from '../ui/kit.tsx';
import { Head, Page } from '../ui/Pieces.tsx';
import { Settings, SETTINGS, type SettingsSection, type SheetName } from '../ui/Settings.tsx';
import { Button } from '../ui/shadcn/button.tsx';
import { UsualSizes } from '../ui/Sizes.tsx';
import { ownTryOns, TriedOn } from '../ui/TriedOn.tsx';
import { Style } from './FitStyle.tsx';

const ABOUT = ['size', 'style', 'photos'] as const;
type Section = (typeof ABOUT)[number] | SettingsSection;
const isSection = (id: string): id is Section => [...ABOUT, ...SETTINGS].includes(id as Section);
const NAMES: Record<Section, string> = { size: 'Size', style: 'Style', photos: 'Photos', general: 'General', connections: 'Connections', alerts: 'Alerts', tablet: 'Tablet', data: 'Data', account: 'Account' };
/** Addresses that open one thing in a section. Alerts, bookmarks and version 0.1 use them. */
const INSIDE: Record<string, [SettingsSection, SheetName?]> = { settings: ['general'], weather: ['connections', 'weather'], place: ['connections', 'weather'], mail: ['connections', 'mail'], here: ['tablet', 'here'], restore: ['data', 'restore'] };

export function You({ id }: { id: string }) {
  const wide = useWide();
  const [section, sheet] = isSection(id) ? [id] : INSIDE[id] ?? [];
  const body = (name: Section) => <div key={id} className="min-w-0"><Body section={name} sheet={sheet} /></div>;
  if (wide) return <Page><div className="grid grid-cols-[200px_minmax(0,1000px)] gap-11">
    <Nav at={section ?? 'size'} />
    <div className="grid min-w-0 content-start gap-4"><h1 className="flex min-h-11 items-center text-lg font-medium">{NAMES[section ?? 'size']}</h1>{body(section ?? 'size')}</div></div></Page>;
  return <Page>
    <TopBar alone><Button asChild variant="ghost" size="icon" className="-ml-3 shrink-0" title="Back"><a href={section ? '#you' : '#today'} aria-label="Back"><Icon k="back" /></a></Button><h1 className="truncate text-base font-medium">{section ? NAMES[section] : 'You'}</h1></TopBar>
    {section ? body(section) : <List />}
  </Page>;
}
function Body({ section, sheet }: { section: Section; sheet?: SheetName }) {
  if (section === 'size') return <Size />;
  if (section === 'style') return <Style measure={() => go('you-size')} />;
  if (section === 'photos') return <Photos />;
  return <Settings section={section} sheet={sheet} />;
}

/* ---------- the list ---------- */
const GROUPS: readonly (readonly [title: string, sections: readonly Section[]])[] = [['About you', ABOUT], ['Settings', SETTINGS]];
function Nav({ at }: { at: Section }) {
  return <nav aria-label="You" className="sticky top-20 grid gap-5 self-start">{GROUPS.map(([title, sections]) => <ul key={title} aria-label={title}>{sections.map(name => <li key={name}><a href={`#you-${name}`} aria-current={name === at ? 'page' : undefined} className="flex min-h-11 items-center rounded-md px-3 text-[15px] text-muted-foreground no-underline hover:text-foreground aria-[current]:bg-card aria-[current]:text-foreground">{NAMES[name]}</a></li>)}</ul>)}</nav>;
}
/** What is filled in already, so that nobody has to open a page to look. */
function summary(section: Section, state: State): string {
  const { settings: { look, sizes, place, ntfy, calendars }, bodyPhotos, integrations, tablets } = state;
  if (section === 'size') return [...new Set(['top', 'bottom', 'shoes'].map(kind => sizes[kind]).filter(Boolean))].join(', ');
  if (section === 'style') return [look.skin && 'Colours', look.build && (look.skin ? 'build' : 'Build')].filter(Boolean).join(' and ');
  if (section === 'photos') return `${SHOTS.filter(kind => latestShot(bodyPhotos, kind)).length} of ${SHOTS.length}`;
  if (section === 'connections') return [place && 'Weather', integrations.some(one => one.id === 'mail') && 'Gmail', (calendars.length || integrations.some(one => one.id === 'calendar')) && 'Calendar'].filter(Boolean).join(', ');
  if (section === 'alerts') return ntfy ? 'ntfy' : '';
  if (section === 'tablet') return tablets.length ? n(tablets.length, 'tablet') : '';
  return '';
}
function List() {
  const { s } = useApp();
  return <nav aria-label="You" className="grid gap-5">{GROUPS.map(([title, sections]) => <section key={title}><h2 className="sr-only">{title}</h2><ul className="divide-y">{sections.map(name => <li key={name}><a href={`#you-${name}`} className="flex min-h-14 items-center gap-2 no-underline"><span className="flex-1">{NAMES[name]}</span><span className="truncate text-[15px] text-muted-foreground">{summary(name, s)}</span><Icon k="next" size={18} /></a></li>)}</ul></section>)}</nav>;
}

/* ---------- about the person ---------- */
const Part = ({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) => <section aria-label={title}><Head title={title}>{action}</Head>{children}</section>;
function Size() {
  const { s, act } = useApp();
  return <div className="grid gap-8">
    <Part title="Usual sizes" action={<Seg label="Department" value={s.settings.dept} set={dept => act('PATCH', '/api/settings', { dept }, 'Saved')} options={[['women', 'Women'], ['men', 'Men'], ['any', 'Both']]} />}><UsualSizes /></Part>
    <Part title="Your body" action={<UnitSwitch />}><BodyForm /></Part>
    <Best />
  </div>;
}
function Photos() {
  const { s } = useApp();
  const tried = ownTryOns(s);
  return <div className="grid gap-8">
    <section aria-label="Your photos" className="grid gap-3"><h2 className="sr-only">Your photos</h2>
      <div className="flex flex-wrap items-center justify-between gap-3"><p className="max-w-prose text-[15px] text-muted-foreground">Fitted clothes, plain wall, daylight. Phone at waist height, 3 m away. They stay on your server until you ask for a try-on or advice.</p><TakePhotos /></div>
      <BodyPhotos />
    </section>
    {(able(s, 'tryon') || tried.length > 0) && <Part title="Tried on" action={able(s, 'tryon') && <Button asChild variant="outline"><a href="#tryon"><Icon k="person" size={18} />Try on</a></Button>}>
      {tried.length ? <ul className="grid grid-cols-3 gap-x-2 gap-y-4 sm:grid-cols-5">{tried.map(one => <li key={one.id} className="min-w-0"><a href={`#tryon-/${encodeURIComponent(one.id)}`} className="block no-underline"><TriedOn tried={one} className="aspect-[2/3]" /></a></li>)}</ul> : <p className="text-sm text-muted-foreground">Nothing yet</p>}
    </Part>}
  </div>;
}

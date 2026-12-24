// What a tap on the clock opens: whose wall this is, adding one more person, the dark screen, and the way out. Each switch loads that person's own wall, nothing of the other stays.
import { useEffect, useState, type ReactNode } from 'react';
import { api } from '../lib/api.ts';
import { useApp } from '../lib/store.tsx';
import { CodePad } from './CodePad.tsx';
import { Icon, Sheet } from './kit.tsx';
import { Button } from './shadcn/button.tsx';
import { restart } from './suggest.ts';

const ROW = 'h-16 w-full justify-start px-5 text-lg sm:h-22 sm:px-6 sm:text-2xl pointer-fine:h-16 sm:pointer-fine:h-22';
const wrongWith = (error: unknown) => (error as Error).message;

/** Everybody this tablet hangs there for. The one whose wall it is has the filled row. */
function People() {
  const { s, say, refresh } = useApp();
  const [isBusy, setBusy] = useState(false);
  const people = s.wall ?? [];
  useEffect(() => { if (s.role === 'tablet') restart({ occ: null, planId: null }); }, []); // what the one before was looking at
  const show = async (person: string) => {
    setBusy(true);
    try {
      await api('POST', '/api/wall', { person });
      await refresh(); // it brings the other person, and App starts over with them
    } catch (error) {
      say(wrongWith(error), { bad: true });
    }
    setBusy(false);
  };
  return <div role="group" aria-label="People" className="grid gap-2">{people.map(person => <Button key={person.id} type="button" variant={person.on ? 'default' : 'outline'} aria-pressed={person.on} disabled={isBusy} className={ROW} onClick={() => { if (!person.on) show(person.id); }}><span className="truncate">{person.name}</span></Button>)}</div>;
}

/** `place` draws it where the outfit was. */
export function ThisTablet({ place, close, darken, big }: { place: (title: string, content: ReactNode) => ReactNode; close: () => void; darken: () => void; /** of the main buttons */ big: string }) {
  const { s, say, refresh } = useApp();
  const [isAdding, setAdding] = useState(false);
  const [isLeaving, setLeaving] = useState(false);
  const isPaired = s.role === 'tablet';
  const add = async (code: string) => {
    try {
      await api('POST', '/api/tablets/pair', { code });
      await refresh();
      close();
    } catch (error) {
      return wrongWith(error);
    }
  };
  const leave = async () => {
    try {
      await api('POST', '/api/logout');
      dispatchEvent(new Event('dresser:signed-out'));
    } catch (error) {
      say(wrongWith(error), { bad: true });
    }
  };
  if (isAdding) return place('Add person', <div className="grid min-h-0 flex-1 place-items-center overflow-y-auto"><CodePad send={add} /></div>);
  const exit = <><Icon k="close" />Leave tablet view</>;
  return <>{place('This tablet', <>
    <div className="grid min-h-0 flex-1 content-start gap-2 overflow-y-auto">{isPaired && <><People /><Button type="button" variant="outline" className={ROW.replace('justify-start', 'justify-center') + ' [&_svg]:size-6!'} onClick={() => setAdding(true)}><Icon k="plus" />Add person</Button></>}</div>
    <div className="flex shrink-0 gap-2 max-sm:flex-col max-sm:[&>*]:flex-none"><Button type="button" variant="outline" className={big} onClick={darken}><Icon k="moon" />Night</Button>
      {isPaired ? <Button type="button" variant="outline" className={big} onClick={() => setLeaving(true)}>{exit}</Button> : <Button asChild variant="outline" className={big}><a href="#today">{exit}</a></Button>}</div></>)}
    {isLeaving && <Sheet title="Leave tablet view" close={() => setLeaving(false)}><p className="text-base">To come back, this tablet needs a new code.</p><div className="flex justify-end gap-2"><Button variant="outline" size="lg" onClick={() => setLeaving(false)}>Cancel</Button><Button variant="destructive" size="lg" onClick={leave}>Leave</Button></div></Sheet>}</>;
}

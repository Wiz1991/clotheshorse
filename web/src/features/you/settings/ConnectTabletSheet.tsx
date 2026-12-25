import { type FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { renderSVG } from 'uqr';
import type { Tablet } from '../../../../../shared/types.ts';
import { Button } from '../../../components/ui/button.tsx';
import { Sheet } from '../../../components/ui/Sheet.tsx';
import { api } from '../../../lib/api.ts';
import { useApp } from '../../../lib/store.tsx';
import { SheetButtons, SheetProblem } from './SheetParts.tsx';
import { TabletNameField } from './TabletNameField.tsx';

/** A code of six digits that lets another device in. Made straight away, and again with `makeCode` once it has run out. */
function useTabletCode() {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [endsAt, setEndsAt] = useState(0);
  const [, setTick] = useState(0);
  const makeCode = () => {
    setError('');
    api<{ code: string; minutes: number }>('POST', '/api/tablets/code').then(
      answer => {
        setCode(answer.code);
        setEndsAt(Date.now() + answer.minutes * 60_000);
      },
      problem => setError(problem.message),
    );
  };
  useEffect(makeCode, []);
  // draws again every second, so that the code goes away when it has run out
  useEffect(() => {
    const timer = setInterval(() => setTick(tick => tick + 1), 1000);
    return () => clearInterval(timer);
  }, []);
  const isValid = Math.round((endsAt - Date.now()) / 1000) > 0;
  return { code, isValid, error, makeCode };
}

/** Where another device finds this server. Null when only this computer can: it knows no other address of itself. */
function findServerAddress(url: string | null) {
  if (url) {
    return url.replace(/\/+$/, '');
  }
  const isLocal = /^(localhost|127\.|\[?::1)/.test(location.hostname);
  return isLocal ? null : location.origin;
}

/** The tablet that came in after this sheet was opened. */
function useNewTablet(tablets: Tablet[]) {
  const knownIds = useRef(new Set(tablets.map(tablet => tablet.id)));
  return tablets.find(tablet => !knownIds.current.has(tablet.id));
}

interface ConnectTabletSheetProps {
  /** The address the server was given, once it is known. */
  url: string | null;
  close: () => void;
}

export function ConnectTabletSheet({ url, close }: ConnectTabletSheetProps) {
  const { s: state } = useApp();
  const newTablet = useNewTablet(state.tablets);
  const { code, isValid, error, makeCode } = useTabletCode();
  const address = findServerAddress(url);
  if (newTablet) {
    return <TabletConnectedSheet tablet={newTablet} close={close} />;
  }
  return (
    <Sheet title="Connect a tablet" close={close}>
      {!address && (
        <p className="text-sm">
          Other devices cannot open localhost. Set DRESSER_URL on the server to the address they
          use.
        </p>
      )}
      {isValid && (
        <>
          {address && <CodeToScan content={`${address}/#tablet-${code}`} />}
          <CodeToType address={address} code={code} />
        </>
      )}
      <SheetProblem text={error} />
      {!error && code && !isValid && (
        <SheetButtons>
          <Button type="button" onClick={makeCode}>
            New code
          </Button>
        </SheetButtons>
      )}
    </Sheet>
  );
}

function CodeToScan({ content }: { content: string }) {
  const drawing = useMemo(() => renderSVG(content, { border: 2 }), [content]);
  return (
    <>
      <p className="text-sm">Scan this with the tablet's camera.</p>
      <div
        className="mx-auto w-52 bg-white [&>svg]:h-auto [&>svg]:w-full"
        role="img"
        aria-label="Code to scan"
        dangerouslySetInnerHTML={{ __html: drawing }}
      />
    </>
  );
}

function CodeToType({ address, code }: { address: string | null; code: string }) {
  return (
    <p className="text-sm text-muted-foreground">
      {address ? 'Or open ' : 'On the tablet, open Komoda, '}
      {address && (
        <span className="[overflow-wrap:anywhere] text-foreground">
          {address.replace(/^https?:\/\//, '')}
        </span>
      )}
      {address ? ' there, choose Use as tablet and enter' : 'choose Use as tablet and enter'}{' '}
      <span
        className="font-medium whitespace-nowrap text-foreground tabular-nums"
        aria-label={`Code ${code.split('').join(' ')}`}
      >
        {code.slice(0, 3)} {code.slice(3)}
      </span>
    </p>
  );
}

/** It has only just come in, so this is the moment to say where it hangs. */
function TabletConnectedSheet({ tablet, close }: { tablet: Tablet; close: () => void }) {
  const { act } = useApp();
  const [name, setName] = useState('');
  const save = async (event: FormEvent) => {
    event.preventDefault();
    const typed = name.trim();
    if (!typed || (await act('PATCH', `/api/tablets/${tablet.id}`, { name: typed }, 'Saved'))) {
      close();
    }
  };
  return (
    <Sheet title="Tablet connected" close={close}>
      <form className="grid gap-5" onSubmit={save}>
        <TabletNameField
          value={name}
          onChange={setName}
          placeholder={tablet.name === 'Tablet' ? 'Bathroom' : tablet.name}
        />
        <SheetButtons>
          <Button>Done</Button>
        </SheetButtons>
      </form>
    </Sheet>
  );
}

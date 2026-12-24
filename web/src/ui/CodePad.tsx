// Six digits from somebody's phone, on keys large enough for a finger on a wall. A keyboard works as well.
import { useState, type ReactNode } from 'react';
import { Icon } from './kit.tsx';
import { Button } from './shadcn/button.tsx';

const LENGTH = 6;
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
const KEY = 'h-16 text-2xl font-normal sm:h-22 sm:text-[32px] pointer-fine:h-16 sm:pointer-fine:h-22';
const digitsOf = (text: string) => text.replace(/\D/g, '').slice(0, LENGTH);

/** `send` gives back what went wrong, in words, or nothing. */
export function CodePad({ start = '', send, children }: { start?: string; send: (code: string) => Promise<string | undefined>; /** under the keys */ children?: ReactNode }) {
  const [code, setCode] = useState(digitsOf(start));
  const [problem, setProblem] = useState('');
  const [isBusy, setBusy] = useState(false);
  const change = (next: string) => { setCode(digitsOf(next)); setProblem(''); };
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    const wrong = await send(code);
    setBusy(false);
    if (wrong) { setProblem(wrong); setCode(''); }
  };
  return <form onSubmit={submit} className="grid w-full max-w-[400px] gap-6">
    <div className="grid justify-items-center gap-2 text-center"><h2 className="text-xl font-medium sm:text-[28px]">Code from your phone</h2><p className="text-base text-muted-foreground sm:text-2xl">You, Tablet, Another device</p></div>
    <div className="relative mx-auto">
      <input aria-label="Code" aria-invalid={!!problem || undefined} autoFocus autoComplete="one-time-code" inputMode="none" maxLength={LENGTH + 1} value={code} onChange={event => change(event.target.value)} className="absolute inset-0 size-full cursor-default opacity-0" />
      <p aria-hidden="true" className="flex gap-1.5 text-4xl leading-none font-medium tabular-nums sm:text-5xl">{Array.from({ length: LENGTH }, (_, index) => <span key={index} className={'grid h-14 w-9 place-items-center border-b-4 ' + (code[index] ? 'border-transparent' : index === code.length ? 'border-foreground' : 'border-muted-foreground/60') /* the next one stands out, which also says where typing goes */ + (index === LENGTH / 2 ? ' ml-6' : '')}>{code[index]}</span>)}</p></div>
    {problem && <p className="text-center text-base text-destructive sm:text-xl" role="alert">{problem}</p>}
    <div className="grid grid-cols-3 gap-2">
      {KEYS.map(key => <Button key={key} type="button" variant="outline" className={KEY} onClick={() => change(code + key)}>{key}</Button>)}
      <Button type="button" variant="outline" className={KEY + ' [&_svg]:size-7!'} aria-label="Delete" title="Delete" onClick={() => change(code.slice(0, -1))}><Icon k="erase" /></Button>
      <Button type="button" variant="outline" className={KEY} onClick={() => change(code + '0')}>0</Button>
      <Button variant={code.length === LENGTH ? 'default' : 'outline'} className={KEY} disabled={isBusy || code.length < LENGTH}>OK</Button>
    </div>
    {children}
  </form>;
}

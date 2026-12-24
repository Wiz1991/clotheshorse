// Six digits from somebody's phone, on keys large enough for a finger on a wall. A keyboard works as well.
import { clsx } from 'clsx';
import { type FormEvent, type ReactNode, useState } from 'react';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';

const LENGTH = 6;
const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
const KEY =
  'h-16 text-2xl font-normal sm:h-22 sm:text-[32px] pointer-fine:h-16 sm:pointer-fine:h-22';

const keepDigits = (text: string) => text.replace(/\D/g, '').slice(0, LENGTH);

export interface CodePadProps {
  /** What is filled in already. */
  start?: string;
  /** Gives back what went wrong, in words, or nothing. */
  onSubmit: (code: string) => Promise<string | undefined>;
  /** Under the keys. */
  children?: ReactNode;
}

function useCode({ start = '', onSubmit }: CodePadProps) {
  const [code, setCode] = useState(keepDigits(start));
  const [problem, setProblem] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const change = (next: string) => {
    setCode(keepDigits(next));
    setProblem('');
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setIsBusy(true);
    const wrong = await onSubmit(code);
    setIsBusy(false);
    if (wrong) {
      setProblem(wrong);
      setCode('');
    }
  };
  return { code, problem, isBusy, change, submit };
}

export function CodePad(props: CodePadProps) {
  const { code, problem, isBusy, change, submit } = useCode(props);
  const isComplete = code.length === LENGTH;
  return (
    <form onSubmit={submit} className="grid w-full max-w-[400px] gap-6">
      <div className="grid justify-items-center gap-2 text-center">
        <h2 className="text-xl font-medium sm:text-[28px]">Code from your phone</h2>
        <p className="text-base text-muted-foreground sm:text-2xl">You, Tablet, Another device</p>
      </div>
      <CodeField code={code} hasProblem={!!problem} onChange={change} />
      {problem && (
        <p className="text-center text-base text-destructive sm:text-xl" role="alert">
          {problem}
        </p>
      )}
      <div className="grid grid-cols-3 gap-2">
        {DIGITS.map(digit => (
          <DigitKey key={digit} digit={digit} onPress={() => change(code + digit)} />
        ))}
        <Button
          type="button"
          variant="outline"
          className={`${KEY} [&_svg]:size-7!`}
          aria-label="Delete"
          title="Delete"
          onClick={() => change(code.slice(0, -1))}
        >
          <Icon name="erase" />
        </Button>
        <DigitKey digit="0" onPress={() => change(`${code}0`)} />
        <Button
          variant={isComplete ? 'default' : 'outline'}
          className={KEY}
          disabled={isBusy || !isComplete}
        >
          OK
        </Button>
      </div>
      {props.children}
    </form>
  );
}

const DigitKey = ({ digit, onPress }: { digit: string; onPress: () => void }) => (
  <Button type="button" variant="outline" className={KEY} onClick={onPress}>
    {digit}
  </Button>
);

interface CodeFieldProps {
  code: string;
  hasProblem: boolean;
  onChange: (code: string) => void;
}

/** The six places, with a see-through field over them that takes the keyboard. */
const CodeField = ({ code, hasProblem, onChange }: CodeFieldProps) => (
  <div className="relative mx-auto">
    <input
      aria-label="Code"
      aria-invalid={hasProblem || undefined}
      autoFocus
      autoComplete="one-time-code"
      inputMode="none"
      // one more than fits, so that a code pasted with a space goes in whole
      maxLength={LENGTH + 1}
      value={code}
      onChange={event => onChange(event.target.value)}
      className="absolute inset-0 size-full cursor-default opacity-0"
    />
    <p
      aria-hidden="true"
      className="flex gap-1.5 text-4xl leading-none font-medium tabular-nums sm:text-5xl"
    >
      {Array.from({ length: LENGTH }, (_, index) => (
        <span
          key={index}
          className={clsx(
            'grid h-14 w-9 place-items-center border-b-4',
            chooseLine(code, index),
            index === LENGTH / 2 && 'ml-6',
          )}
        >
          {code[index]}
        </span>
      ))}
    </p>
  </div>
);

/** The next one stands out, which also says where typing goes. */
function chooseLine(code: string, index: number) {
  if (code[index]) {
    return 'border-transparent';
  }
  return index === code.length ? 'border-foreground' : 'border-muted-foreground/60';
}

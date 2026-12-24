// What to set on the machine and the dryer, as a list. The largest text, because it is read at the machine.
import type { ReactNode } from 'react';
import {
  degrees,
  minutesText,
  type Setting,
  settingOf,
  settingText,
  type Wash,
} from '../../../../shared/washing.ts';
import { cn } from '../../lib/cn.ts';
import { useApp } from '../../lib/store.tsx';
import { keepTimesTogether } from '../planning/load-words.ts';
import { listDryerLines } from './wash-text.ts';

export interface FactProps {
  name: string;
  isSmall?: boolean;
  isUrgent?: boolean;
  children: ReactNode;
}

export const Fact = ({ name, isSmall, isUrgent, children }: FactProps) => (
  <div className="flex min-h-10 items-center justify-between gap-4 py-1.5">
    <dt className="shrink-0 text-[15px] text-muted-foreground">{name}</dt>
    <dd
      className={cn(
        'text-right [overflow-wrap:anywhere]',
        isSmall ? 'text-[15px]' : 'text-lg leading-snug font-medium',
        isUrgent && 'text-destructive',
      )}
    >
      {children}
    </dd>
  </div>
);

export function MachineFacts({ wash }: { wash: Wash }) {
  if (wash.k === 'clean' || wash.k === 'wipe') {
    return null;
  }
  return wash.set ? <SettingFacts setting={wash.set} /> : <LabelFacts wash={wash} />;
}

const SettingFacts = ({ setting: { programme, temp, spin } }: { setting: Setting }) => (
  <>
    <Fact name="Programme">{programme.name}</Fact>
    <Fact name="Temperature">{degrees(temp)}</Fact>
    {spin !== undefined && <Fact name="Spin">{spin ? `${spin} rpm` : 'Off'}</Fact>}
    {programme.minutes && <Fact name="Time">{minutesText(programme.minutes)}</Fact>}
  </>
);

/** Without a machine, or when nothing on it is safe: what the care labels allow. */
function LabelFacts({ wash }: { wash: Wash }) {
  const isByHand = !!wash.none || wash.k === 'hand';
  return (
    <>
      <Fact name="Wash">{isByHand ? 'By hand' : settingText(wash).split(' · ')[0]}</Fact>
      <Fact name="Temperature">
        {isByHand && 'Up to '}
        {degrees(wash.temp ?? 30)}
      </Fact>
      {!isByHand && wash.spin && <Fact name="Spin">Up to {wash.spin} rpm</Fact>}
    </>
  );
}

export const DryerFacts = ({ wash }: { wash: Wash }) => (
  <>
    {listDryerLines(wash).map((line, index) => (
      <Fact key={line} name={index ? '' : 'Dryer'}>
        {line}
      </Fact>
    ))}
  </>
);

const roundKilos = (kilos: number) => String(Math.round(kilos * 10) / 10);

export function OtherFacts({ wash }: { wash: Wash }) {
  const { s: state } = useApp();
  const extras = wash.tips.filter(tip => !tip.ids).map(tip => tip.text.toLowerCase());
  const drawer = wash.set && state.machine?.drawer.main;
  const detergent = wash.detergent && [
    wash.detergent.replaceAll(' · ', ', '),
    drawer && `drawer ${drawer}`,
    ...extras,
  ];
  const alternative = wash.also ?? wash.both;
  const limit = wash.set?.max;
  const isTooFull = !!limit && wash.kg > limit + 0.01;
  return (
    <>
      {detergent && (
        <Fact name="Detergent" isSmall>
          {detergent.filter(Boolean).join(', ')}
        </Fact>
      )}
      {limit && (
        <Fact name="Weight" isSmall isUrgent={isTooFull}>
          {roundKilos(wash.kg)} of {roundKilos(limit)} kg{isTooFull && ', too full'}
        </Fact>
      )}
      {alternative && (
        <Fact name="Or" isSmall>
          {keepTimesTogether(settingOf(alternative).join(', '))}
        </Fact>
      )}
    </>
  );
}

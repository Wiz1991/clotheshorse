import type { ReactNode } from 'react';
import {
  degrees,
  minutesText,
  type Setting,
  settingText,
  type Wash,
} from '../../../../shared/washing.ts';
import { cn } from '../../lib/cn.ts';

export interface MachineSettingsProps {
  load: Wash;
  /** For the wall. */
  isBig?: boolean;
}

/** What to select, large enough to read from where the machine stands. */
export function MachineSettings({ load, isBig }: MachineSettingsProps) {
  if (load.k === 'clean' || load.k === 'wipe') {
    return <p className={isBig ? 'text-xl' : 'text-sm'}>{settingText(load)}</p>;
  }
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-3">
      {load.set ? (
        <ProgrammeSettings setting={load.set} isBig={isBig} />
      ) : (
        <LabelSettings load={load} isBig={isBig} />
      )}
    </dl>
  );
}

const ProgrammeSettings = ({
  setting: { programme, temp, spin },
  isBig,
}: {
  setting: Setting;
  isBig?: boolean;
}) => (
  <>
    <BigFact name="Programme" isBig={isBig}>
      {programme.name}
    </BigFact>
    <BigFact name="Temperature" isBig={isBig}>
      {degrees(temp)}
    </BigFact>
    {spin !== undefined && (
      <BigFact name="Spin" isBig={isBig}>
        {spin ? `${spin} rpm` : 'Off'}
      </BigFact>
    )}
    {programme.minutes && (
      <BigFact name="Time" isBig={isBig}>
        {minutesText(programme.minutes)}
      </BigFact>
    )}
  </>
);

/** Without a machine, or when nothing on it is safe: what the care labels allow. */
function LabelSettings({ load, isBig }: MachineSettingsProps) {
  const isByHand = load.none || load.k === 'hand';
  return (
    <>
      <BigFact name="Wash" isBig={isBig}>
        {isByHand ? 'By hand' : settingText(load).split(' · ')[0]}
      </BigFact>
      <BigFact name="Temperature" isBig={isBig}>
        {isByHand && 'Up to '}
        {degrees(load.temp ?? 30)}
      </BigFact>
      {!isByHand && load.spin && (
        <BigFact name="Spin" isBig={isBig}>
          Up to {load.spin} rpm
        </BigFact>
      )}
    </>
  );
}

const BigFact = ({
  name,
  isBig,
  children,
}: {
  name: string;
  isBig?: boolean;
  children: ReactNode;
}) => (
  <div className="min-w-0">
    <dt className={cn('text-muted-foreground', isBig ? 'text-base' : 'text-[13px]')}>{name}</dt>
    <dd
      className={cn(
        'font-medium [overflow-wrap:anywhere]',
        isBig ? 'text-3xl leading-tight' : 'text-xl leading-snug',
      )}
    >
      {children}
    </dd>
  </div>
);

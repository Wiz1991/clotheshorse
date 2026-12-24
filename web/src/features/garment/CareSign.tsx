// The usual care symbols, as they are on a label.
import type { ReactNode } from 'react';
import type { Care } from '../../../../shared/types.ts';
import { cn } from '../../lib/cn.ts';

const Cross = () => <path d="M5 3l30 28M35 3L5 31" />;
const Square = () => <path d="M6 3h28v28H6z" />;
const Tub = () => (
  <path d="M3 8l4 22h26l4-22M3 11c3-3 6-3 8.500 0s6 3 8.500 0 6-3 8.500 0 6 3 8.500 0" />
);
const Iron = () => <path d="M4 27c1-8 6-12 14-12h13l4 12zM12 8h16c2 0 2.500 2 3 7" />;

/** One dot is a low heat, two a normal one. */
const HeatDots = ({ heat, y }: { heat: 1 | 2; y: number }) =>
  (heat === 2 ? [17, 23] : [20]).map(x => (
    <circle key={x} cx={x} cy={y} r="1.500" fill="currentColor" stroke="none" />
  ));

const Dryer = ({ heat }: { heat: 1 | 2 }) => (
  <>
    <Square />
    <circle cx="20" cy="17" r="10" />
    <HeatDots heat={heat} y={17} />
  </>
);

/** For after the wash: dryer on low or normal heat, hang, lie flat, iron, iron cool or medium, do not iron. */
const SIGNS = {
  low: <Dryer heat={1} />,
  normal: <Dryer heat={2} />,
  hang: (
    <>
      <Square />
      <path d="M6 5c6 9 22 9 28 0" />
    </>
  ),
  flat: (
    <>
      <Square />
      <path d="M12 17h16" />
    </>
  ),
  iron: <Iron />,
  cool: (
    <>
      <Iron />
      <HeatDots heat={1} y={21.5} />
    </>
  ),
  medium: (
    <>
      <Iron />
      <HeatDots heat={2} y={21.5} />
    </>
  ),
  noiron: (
    <>
      <Iron />
      <Cross />
    </>
  ),
};

export type CareSignName = keyof typeof SIGNS;

const SignFrame = ({ className, children }: { className: string; children: ReactNode }) => (
  <svg
    viewBox="0 0 40 34"
    className={className}
    aria-hidden="true"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.6}
    strokeLinejoin="round"
    strokeLinecap="round"
  >
    {children}
  </svg>
);

export interface CareSignProps {
  name: CareSignName;
  className?: string;
}

export const CareSign = ({ name, className = 'h-6 w-7' }: CareSignProps) => (
  <SignFrame className={cn('shrink-0', className)}>{SIGNS[name]}</SignFrame>
);

const SignLetter = ({ y, size, children }: { y: string; size: string; children: ReactNode }) => (
  <text x="20" y={y} textAnchor="middle" fontSize={size} fill="currentColor" stroke="none">
    {children}
  </text>
);

/** Two bars under the tub for wool, one for a gentle programme. */
function GentleBars({ care }: { care: Care }) {
  if (care.wash === 'wool') {
    return <path d="M9 31.400h22M9 33.400h22" />;
  }
  return care.mild ? <path d="M9 32.600h22" /> : null;
}

function WashSign({ care }: { care: Care }) {
  switch (care.wash) {
    case 'dryclean':
      return (
        <>
          <circle cx="20" cy="17" r="13" />
          <SignLetter y="23" size="17">
            P
          </SignLetter>
        </>
      );
    case 'wipe':
      return (
        <>
          <Tub />
          <Cross />
        </>
      );
    case 'hand':
      return (
        <>
          <Tub />
          <path d="M12 24l5-9c1-1.600 3-.8 2.500 1l-1 3h7.500c1.500 0 2 2 .5 2.500" />
        </>
      );
    default:
      return (
        <>
          <Tub />
          <SignLetter y="25.500" size="13">
            {care.temp ?? 30}
          </SignLetter>
          <GentleBars care={care} />
        </>
      );
  }
}

const NoBleachSign = () => (
  <>
    <path d="M20 4l15 26H5z" />
    <Cross />
  </>
);

function chooseDryingSign(care: Care): CareSignName {
  if (care.tumble) {
    return care.heat === 2 ? 'normal' : 'low';
  }
  return care.wash === 'wool' ? 'flat' : 'hang';
}

function drawCareStep(step: CareStep, care: Care) {
  switch (step) {
    case 'wash':
      return <WashSign care={care} />;
    case 'dry':
      return SIGNS[chooseDryingSign(care)];
    case 'iron':
      return SIGNS[care.iron > 1 ? 'medium' : 'cool'];
    case 'bleach':
      return <NoBleachSign />;
  }
}

export type CareStep = 'wash' | 'dry' | 'iron' | 'bleach';

/** The sign for one step, as the care of a garment asks for it. */
export const CareStepSign = ({ step, care }: { step: CareStep; care: Care }) => (
  <SignFrame className="h-6 w-7 shrink-0">{drawCareStep(step, care)}</SignFrame>
);

import type { ReactNode } from 'react';
import type { ShotKind } from '../photo-queue/index.ts';

const TEE = 'M43 24 25 32 10 54l15 10 8-9v49h54V55l8 9 15-10-15-22-18-8';
const WEAVE = [30, 45, 60, 75, 90]
  .map(top => `M22 ${top}l9.500-9 9.500 9 9.500-9 9.500 9 9.500-9 9.500 9 9.500-9 9.500 9`)
  .join('');

const DRAWINGS: Record<ShotKind, ReactNode> = {
  front: (
    <>
      <path d={TEE} />
      <path d="M43 24c3 14 31 14 34 0" />
    </>
  ),
  back: (
    <>
      <path d={TEE} />
      <path d="M43 24c6 5 28 5 34 0" />
    </>
  ),
  texture: <path d={WEAVE} />,
  label: (
    <>
      <path d="M34 20h52v80H34z" />
      <path d="M44 34h32M44 44h32M44 54h20" />
      <path d="m45 71 3 13h16l3-13M45 73q5.500 4 11 0t11 0" />
    </>
  ),
};

/** What the photo should show, in an empty box. */
export const ShotOutline = ({ kind, className }: { kind: ShotKind; className: string }) => (
  <svg
    viewBox="0 0 120 120"
    className={`text-neutral-400 ${className}`}
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinejoin="round"
    strokeLinecap="round"
    aria-hidden="true"
  >
    {DRAWINGS[kind]}
  </svg>
);

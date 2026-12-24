// The outlines of lib/pose as pictures: over the live camera, and as the example in an empty photo box.
import { cn } from '../../lib/cn.ts';
import { type Kind, POSES, type Pose } from '../../lib/pose/index.ts';

const BUST =
  'M0 243.5C20 238.5 57 229 62 213.5C65 204 62.5 180 59.5 160H140.5C137.5 180 135 204 138 213.5C143 229 180 238.5 200 243.5V300H0Z';
const GREEN = '#4ade80';
const WHITE = '#fff';

export interface PoseGuideProps {
  kind: Kind;
  /** The person stands where they should. */
  isInPlace?: boolean;
  isMirrored?: boolean;
}

/** Where to stand. Everything outside is a little darker. */
export function PoseGuide({ kind, isInPlace, isMirrored }: PoseGuideProps) {
  const pose = POSES[kind];
  const color = isInPlace ? GREEN : WHITE;
  return (
    <svg
      viewBox="0 0 200 300"
      className={cn('absolute inset-0 size-full', isMirrored && '-scale-x-100')}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={`M-1-1H201V301H-1Z${pose.edge}`} fill="#000" fillOpacity=".34" fillRule="evenodd" />
      <path d={pose.edge} stroke="#000" strokeOpacity=".35" strokeWidth="3.6" />
      <path d={pose.edge} stroke={color} strokeWidth="1.7" />
      {pose.inner && <path d={pose.inner} stroke={color} strokeOpacity=".6" strokeWidth="1.1" />}
      {kind === 'face' ? <EyeLine color={color} /> : <Floor feet={pose.floor} color={color} />}
    </svg>
  );
}

/** The eyes go here. */
const EyeLine = ({ color }: { color: string }) => (
  <path
    d="M36 118H52M148 118H164M78 118H90M110 118H122"
    stroke={color}
    strokeOpacity=".85"
    strokeWidth="1.3"
  />
);

/** A line for the floor, and where each foot stands on it. */
const Floor = ({ feet, color }: { feet: Pose['floor']; color: string }) => (
  <>
    <path d="M12 281H188" stroke="#fff" strokeOpacity=".45" strokeWidth=".8" />
    {feet.map(([left, right]) => (
      <path key={left} d={`M${left} 281H${right}`} stroke={color} strokeWidth="2.6" />
    ))}
  </>
);

/** The same pose as a grey figure on a tile. */
export const PosePicture = ({ kind }: { kind: Kind }) => (
  <svg
    viewBox="0 0 200 300"
    preserveAspectRatio={kind === 'face' ? 'xMidYMax slice' : undefined}
    className="absolute inset-0 size-full"
    fill="none"
    strokeLinecap="round"
    aria-hidden="true"
  >
    {kind === 'face' ? <FaceFigure /> : <StandingFigure pose={POSES[kind]} />}
  </svg>
);

const FaceFigure = () => (
  <>
    <path d={BUST} fill="#cfcfcf" />
    <path d={POSES.face.edge} fill="#dcdcdc" stroke="#a6a6a6" strokeWidth="1.5" />
    <path d="M78 118H90M110 118H122" stroke="#a6a6a6" strokeWidth="1.5" />
  </>
);

const StandingFigure = ({ pose }: { pose: Pose }) => (
  <>
    <path d="M30 281H170" stroke="#a6a6a6" strokeOpacity=".6" strokeWidth="1.2" />
    <path d={pose.edge} fill="#cfcfcf" stroke="#a6a6a6" strokeWidth="1.5" strokeLinejoin="round" />
    <path d={pose.inner} stroke="#a6a6a6" strokeWidth="1.2" />
  </>
);

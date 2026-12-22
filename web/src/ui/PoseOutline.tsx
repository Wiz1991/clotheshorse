// The outlines of lib/pose.ts as pictures: over the live camera, and as the example in an empty photo box.
import { POSES, type Kind } from '../lib/pose.ts';
const BUST = 'M0 243.5C20 238.5 57 229 62 213.5C65 204 62.5 180 59.5 160H140.5C137.5 180 135 204 138 213.5C143 229 180 238.5 200 243.5V300H0Z';
/** Where to stand. Everything outside is a little darker. */
export function PoseGuide({ k, ok, mirror }: { k: Kind; ok?: boolean; mirror?: boolean }) {
  const p = POSES[k], col = ok ? '#4ade80' : '#fff';
  return <svg viewBox="0 0 200 300" className={'absolute inset-0 size-full' + (mirror ? ' -scale-x-100' : '')} fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={`M-1-1H201V301H-1Z${p.edge}`} fill="#000" fillOpacity=".34" fillRule="evenodd" />
    <path d={p.edge} stroke="#000" strokeOpacity=".35" strokeWidth="3.6" /><path d={p.edge} stroke={col} strokeWidth="1.7" />
    {p.inner && <path d={p.inner} stroke={col} strokeOpacity=".6" strokeWidth="1.1" />}
    {k === 'face' ? <path d="M36 118H52M148 118H164M78 118H90M110 118H122" stroke={col} strokeOpacity=".85" strokeWidth="1.3" /> // the eyes go here
      : <><path d="M12 281H188" stroke="#fff" strokeOpacity=".45" strokeWidth=".8" />{p.floor.map(([a, b]) => <path key={a} d={`M${a} 281H${b}`} stroke={col} strokeWidth="2.6" />)}</>}
  </svg>;
}
/** The same pose as a grey figure on a tile. */
export const PosePicture = ({ k }: { k: Kind }) => <svg viewBox="0 0 200 300" preserveAspectRatio={k === 'face' ? 'xMidYMax slice' : undefined} className="absolute inset-0 size-full" fill="none" strokeLinecap="round" aria-hidden="true">
  {k === 'face' ? <><path d={BUST} fill="#cfcfcf" /><path d={POSES.face.edge} fill="#dcdcdc" stroke="#a6a6a6" strokeWidth="1.5" /><path d="M78 118H90M110 118H122" stroke="#a6a6a6" strokeWidth="1.5" /></>
    : <><path d="M30 281H170" stroke="#a6a6a6" strokeOpacity=".6" strokeWidth="1.2" /><path d={POSES[k].edge} fill="#cfcfcf" stroke="#a6a6a6" strokeWidth="1.5" strokeLinejoin="round" /><path d={POSES[k].inner} stroke="#a6a6a6" strokeWidth="1.2" /></>}
</svg>;

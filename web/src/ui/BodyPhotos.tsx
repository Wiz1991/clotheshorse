// The photos of the person that try-ons and the stylist work from. They stay on this server until one of the two is asked for.
import { useRef, useState } from 'react';
import type { BodyPhoto } from '../../../shared/types.ts';
import { api, type ApiFail } from '../lib/api.ts';
import { forUpload } from '../lib/photo.ts';
import { MAIN } from '../lib/pose.ts';
import { useApp } from '../lib/store.tsx';
import { BodyCamera } from './BodyCamera.tsx';
import { useConfirm } from './Confirm.tsx';
import { Icon, mediaUrl, Sheet, Spinner } from './kit.tsx';
import { PosePicture } from './PoseOutline.tsx';
import { Button } from './shadcn/button.tsx';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './shadcn/dropdown-menu.tsx';

type Kind = BodyPhoto['kind'];
export const SHOTS: Kind[] = ['front', 'threequarter', 'side', 'back', 'face'];
export const SHOT_NAMES: Record<Kind, string> = { front: 'Front', threequarter: 'Half turned', side: 'Side', back: 'Back', face: 'Face' };
/** The newest photo of each kind is the one that counts. */
export const latestShot = (photos: BodyPhoto[], kind: Kind) => photos.filter(photo => photo.kind === kind).sort((a, b) => b.at - a.at)[0];

function Shot({ kind, isBusy, isLocked, add, camera }: { kind: Kind; isBusy: boolean; isLocked: boolean; add: (file: File) => void; camera: () => void }) {
  const { s, act } = useApp();
  const input = useRef<HTMLInputElement>(null);
  const photo = latestShot(s.bodyPhotos, kind);
  const name = SHOT_NAMES[kind];
  return <li>
    <DropdownMenu>
      <DropdownMenuTrigger className="relative block aspect-[2/3] w-full overflow-hidden bg-tile text-neutral-900" aria-label={`${name} photo`} disabled={isLocked}>
        {photo ? <img src={mediaUrl(photo.id, 480)} alt="" className="absolute inset-0 size-full object-cover object-top" /> : <><PosePicture k={kind} /><span className="absolute inset-0 grid place-items-center"><span className="grid size-10 place-items-center rounded-full bg-white"><Icon k="camera" /></span></span></>}
        {isBusy && <span className="absolute inset-0 grid place-items-center bg-white/80 [&_*]:text-neutral-900"><Spinner /></span>}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start"><DropdownMenuItem className="min-h-11" onSelect={camera}>Take photo</DropdownMenuItem><DropdownMenuItem className="min-h-11" onSelect={() => input.current?.click()}>Choose photo</DropdownMenuItem></DropdownMenuContent>
    </DropdownMenu>
    <input ref={input} type="file" className="hidden" accept="image/jpeg,image/png,image/webp" aria-label={`${photo ? 'Replace' : 'Add'} the photo of your ${name.toLowerCase()}`} disabled={isLocked} onChange={event => { const file = event.target.files?.[0]; if (file) add(file); event.target.value = ''; }} />
    <div className="flex min-h-11 items-center justify-between gap-1 text-[13px]"><span className="truncate">{name}</span>{photo && <Button variant="ghost" size="icon" className="-mr-2 shrink-0" aria-label={`Delete ${name.toLowerCase()} photo`} title="Delete" onClick={() => act('DELETE', `/api/body/photos/${photo.id}`, undefined, 'Deleted')}><Icon k="trash" size={16} /></Button>}</div>
  </li>;
}

export function BodyPhotos({ kinds = SHOTS, className = 'grid-cols-3 sm:grid-cols-5' }: { kinds?: Kind[]; className?: string }) {
  const { say, refresh } = useApp();
  const { first, sheet } = useConfirm();
  const [sending, setSending] = useState<Kind | null>(null);
  const [doubt, setDoubt] = useState<{ kind: Kind; file: File; text: string } | null>(null);
  const [camera, setCamera] = useState<Kind[] | null>(null);
  const add = async (kind: Kind, file: File, anyway = false) => {
    setDoubt(null);
    setSending(kind);
    try {
      const form = new FormData();
      form.append('kind', kind);
      if (anyway) form.append('anyway', '1');
      form.append('file', await forUpload(file), `${kind}.jpg`);
      await api('POST', '/api/body/photos', form);
      await refresh();
      say('Added');
    } catch (error) {
      const failed = error as ApiFail;
      if (failed.code === 'photo_check') setDoubt({ kind, file, text: failed.message });
      else say(failed.message, { bad: true });
    }
    setSending(null);
  };
  return <>
    <ul className={'grid gap-x-2 gap-y-1 ' + className}>{kinds.map(kind => <Shot key={kind} kind={kind} isBusy={sending === kind} isLocked={!!sending} add={file => first(() => add(kind, file), file)} camera={() => setCamera([kind])} />)}</ul>
    {sheet}
    {camera && <BodyCamera kinds={camera} close={() => setCamera(null)} />}
    {doubt && <Sheet title="Check photo" close={() => setDoubt(null)}><p className="text-sm">{doubt.text}</p><div className="flex justify-end gap-2"><Button variant="outline" onClick={() => add(doubt.kind, doubt.file, true)}>Use anyway</Button><Button onClick={() => setDoubt(null)}>Choose another</Button></div></Sheet>}
  </>;
}
/** One after the other with the camera: what is missing, or all of the main ones again. */
export function TakePhotos() {
  const { s } = useApp();
  const [isOpen, setOpen] = useState(false);
  const missing = MAIN.filter(kind => !latestShot(s.bodyPhotos, kind));
  return <><Button variant="outline" onClick={() => setOpen(true)}><Icon k="camera" size={18} />Take photos</Button>{isOpen && <BodyCamera kinds={missing.length ? missing : MAIN} close={() => setOpen(false)} />}</>;
}

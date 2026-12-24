import { useState } from 'react';
import { Button } from '../../components/ui/button.tsx';
import { Icon } from '../../components/ui/Icon.tsx';
import { MAIN } from '../../lib/pose/index.ts';
import { useApp } from '../../lib/store.tsx';
import { findLatestPhoto } from './body-photos.ts';
import { BodyCamera } from './camera/BodyCamera.tsx';

/** One after the other with the camera: what is missing, or all of the main ones again. */
export function TakePhotos() {
  const { s: state } = useApp();
  const [isOpen, setIsOpen] = useState(false);
  const missing = MAIN.filter(kind => !findLatestPhoto(state.bodyPhotos, kind));
  return (
    <>
      <Button variant="outline" onClick={() => setIsOpen(true)}>
        <Icon name="camera" size={18} />
        Take photos
      </Button>
      {isOpen && (
        <BodyCamera kinds={missing.length ? missing : MAIN} close={() => setIsOpen(false)} />
      )}
    </>
  );
}

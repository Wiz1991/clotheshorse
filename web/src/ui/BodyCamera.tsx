// A shim: this moved to features/body/camera, with words for names. New code imports it from there.
import {
  type BodyCameraProps,
  BodyCamera as NewBodyCamera,
} from '../features/body/camera/BodyCamera.tsx';

export const BodyCamera = ({
  files,
  done,
  ...rest
}: Pick<BodyCameraProps, 'kinds' | 'close'> & { files?: boolean; done?: () => void }) => (
  <NewBodyCamera startsWithFiles={files} onSaved={done} {...rest} />
);

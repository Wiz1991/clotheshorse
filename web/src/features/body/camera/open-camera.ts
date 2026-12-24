// Turning the camera on and off, outside React.
import { type CameraProblem, findProblem } from './camera-problem.ts';
import type { WantedCamera } from './camera-settings.ts';

export interface Camera {
  isFront: boolean;
  id?: string;
  /** All cameras of this device. */
  ids: string[];
}

function closeStream(stream: MediaStream | null) {
  for (const track of stream?.getTracks() ?? []) {
    track.onended = null;
    track.stop();
  }
}

/** More than any camera has, so each gives the most it can. */
const FULL_SIZE = { width: { ideal: 4032 }, height: { ideal: 3024 }, ...{ resizeMode: 'none' } };

const requestStream = ({ id, facing }: WantedCamera) =>
  navigator.mediaDevices.getUserMedia({
    audio: false,
    video: {
      ...(id ? { deviceId: { exact: id } } : { facingMode: { ideal: facing } }),
      ...FULL_SIZE,
    },
  });

async function listCameraIds() {
  const devices = await navigator.mediaDevices.enumerateDevices();
  return devices.filter(device => device.kind === 'videoinput').map(device => device.deviceId);
}

export interface CameraEvents {
  /** The live picture came, or went. */
  onChange: (camera: Camera | null) => void;
  onFail: (problem: CameraProblem) => void;
}

/** Shows the camera in the video, only while the page is in front. Gives back what turns it off. */
export function openCamera(
  getVideo: () => HTMLVideoElement | null,
  wanted: WantedCamera,
  { onChange, onFail }: CameraEvents,
) {
  let isClosed = false;
  let isOpening = false;
  let stream: MediaStream | null = null;
  const isUnwanted = () => isClosed || document.hidden;

  const stop = () => {
    closeStream(stream);
    stream = null;
    const video = getVideo();
    if (video) {
      video.srcObject = null;
    }
    onChange(null);
  };
  const show = async (opened: MediaStream) => {
    const video = getVideo()!;
    const [track] = opened.getVideoTracks();
    const { facingMode, deviceId } = track.getSettings();
    track.onended = () => {
      stop();
      onFail('busy');
    };
    video.srcObject = opened;
    await video.play();
    const ids = await listCameraIds();
    if (stream === opened) {
      onChange({ isFront: facingMode !== 'environment', id: deviceId, ids });
    }
  };
  const start = async () => {
    if (stream || isOpening || document.hidden) {
      return;
    }
    isOpening = true;
    try {
      const opened = await requestStream(wanted);
      isOpening = false;
      if (isUnwanted()) {
        closeStream(opened);
        return;
      }
      stream = opened;
      await show(opened);
    } catch (error) {
      isOpening = false;
      if (isUnwanted() || (error as Error).name === 'AbortError') {
        return;
      }
      stop();
      onFail(findProblem(error));
    }
  };

  const followPage = () => (document.hidden ? stop() : void start());
  start();
  document.addEventListener('visibilitychange', followPage);
  // React keeps a screen that was left until the next one has loaded; the camera does not wait for that
  addEventListener('pagehide', stop);
  addEventListener('hashchange', stop);
  return () => {
    isClosed = true;
    document.removeEventListener('visibilitychange', followPage);
    removeEventListener('pagehide', stop);
    removeEventListener('hashchange', stop);
    stop();
  };
}

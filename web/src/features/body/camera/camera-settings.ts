export interface WantedCamera {
  facing?: 'user' | 'environment';
  /** For a laptop, which has no front and back. */
  id?: string;
}

/** Stays as it was set until the app is closed. */
export const lastUsed: { seconds: number; isMuted: boolean; camera: WantedCamera } = {
  seconds: 5,
  isMuted: false,
  camera: { facing: 'user' },
};

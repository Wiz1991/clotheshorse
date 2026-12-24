import { useEffect, useState } from 'react';

export interface Room {
  /** On an iPad everything fits on the screen, phones scroll. */
  isFit: boolean;
  isLandscape: boolean;
}

const measureRoom = (): Room => ({
  isFit: innerWidth >= 640 && innerHeight >= 600,
  isLandscape: innerWidth > innerHeight,
});

export function useRoom(): Room {
  const [room, setRoom] = useState(measureRoom);
  useEffect(() => {
    const update = () =>
      setRoom(before => {
        const next = measureRoom();
        const isSame = next.isFit === before.isFit && next.isLandscape === before.isLandscape;
        return isSame ? before : next;
      });
    addEventListener('resize', update);
    return () => removeEventListener('resize', update);
  }, []);
  return room;
}

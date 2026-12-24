import { useEffect, useState } from 'react';
import { api } from '../../lib/api.ts';

/** The AI services that photos of a person go to. */
export interface PhotoServices {
  read?: string;
  tryon?: string;
}

/** Where photos of a person go. This is the only place that names a service, so it has to be known before anybody can agree. */
export function usePhotoServices(isNeeded: boolean) {
  const [services, setServices] = useState<PhotoServices | null>(null);
  useEffect(() => {
    if (!isNeeded) {
      return;
    }
    api<{ data: PhotoServices }>('GET', '/api/ai/where').then(
      answer => setServices(answer.data),
      () => setServices(null),
    );
  }, [isNeeded]);
  return services;
}

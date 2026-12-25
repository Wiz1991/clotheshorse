import { api } from './api.ts';

/** Stores a picture of a garment and gives back its id. */
export async function uploadMedia(kind: string, file: Blob, name = `${kind}.jpg`) {
  const form = new FormData();
  form.append('kind', kind);
  form.append('file', file, name);
  const { data } = await api<{ data: { id: string } }>('POST', '/api/media', form);
  return data.id;
}

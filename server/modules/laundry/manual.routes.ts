// The manual of a machine: sending it as an address, a PDF or photos of its pages, and opening it.

import type { FastifyRequest } from 'fastify';
import { z } from 'zod';
import { needAI } from '../../ai/language.ts';
import type { Dresser } from '../../core/context.ts';
import type { Media } from '../../core/media.ts';
import { webUrl } from '../../core/safe-fetch.ts';
import { Fail } from '../../core/store.ts';
import { serve } from '../../storage/serve.ts';
import { machine, manualFile, manualNew } from './machine.ts';
import { startReading } from './machine-readings.ts';
import { noMachine, SLOW_ROUTE, whichOf } from './which-machine.ts';

const Address = z.object({ url: z.string().max(2000), title: z.string().max(200).optional() });
const UPLOAD_LIMITS = { fileSize: 60 * 1024 * 1024, files: 12 };
const noManual = () => new Fail(404, 'not_found', 'There is no manual');

export function manualRoutes(dresser: Dresser) {
  const { app, media } = dresser;

  app.post('/api/machine/manual', SLOW_ROUTE, async request => {
    needAI();
    const which = whichOf(request);
    if (!machine(dresser, which)) {
      throw noMachine();
    }
    if (!request.isMultipart()) {
      const { url, title } = Address.parse(request.body);
      webUrl(url);
      return startReading(dresser, which, { from: 'url', url, title });
    }
    const { pdf, title, photos } = await receiveManual(media, request);
    if (pdf) {
      await removeAll(media, photos);
      await media.files.put(manualNew(dresser, which), pdf);
      return startReading(dresser, which, { from: 'file', title: title || 'Manual' });
    }
    return startReading(dresser, which, {
      from: 'photos',
      media: photos,
      title: 'Photos of the manual',
    });
  });

  app.get('/api/machine/manual', async (request, reply) => {
    const key = manualFile(dresser, whichOf(request));
    const file = await media.files.head(key);
    if (!file) {
      throw noManual();
    }
    const open = async (span?: Parameters<typeof media.files.open>[1]) => {
      const opened = await media.files.open(key, span);
      if (!opened) {
        throw noManual();
      }
      return opened.stream;
    };
    return serve(
      request,
      reply,
      {
        type: 'application/pdf',
        etag: `${file.bytes}-${Math.round(file.at)}`,
        load: async () => ({ bytes: file.bytes, open }),
      },
      { 'content-disposition': 'inline; filename="manual.pdf"' },
    );
  });
}

/** Photos are saved as they come in. When something goes wrong none of them stays. */
async function receiveManual(media: Media, request: FastifyRequest) {
  const photos: string[] = [];
  let pdf: Buffer | undefined;
  let title = '';
  try {
    for await (const part of request.parts({ limits: UPLOAD_LIMITS })) {
      if (part.type !== 'file') {
        continue;
      }
      const data = await part.toBuffer();
      if (data.subarray(0, 1024).includes('%PDF-')) {
        pdf = data;
        title = (part.filename ?? '').replace(/\.pdf$/i, '').slice(0, 120);
      } else {
        const { id } = await media.save(data, 'manual', { max: 2600 });
        photos.push(id);
      }
    }
    if (!pdf && !photos.length) {
      throw new Fail(400, 'no_file', 'Choose a PDF or photos');
    }
  } catch (error) {
    await removeAll(media, photos);
    throw error;
  }
  return { pdf, title, photos };
}
async function removeAll(media: Media, ids: string[]) {
  for (const id of ids) {
    await media.remove(id);
  }
}

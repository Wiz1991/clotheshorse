// What is sent to the picture model for a try-on: the person, the clothes, and close-ups of cloth and face.
import type { BodyPhoto, Item } from '../../../../shared/types.ts';
import type { Model } from '../../../ai/picture-models.ts';
import type { Dresser } from '../../../core/context.ts';
import { onGround } from '../ground.ts';
import { referencePhoto } from '../reference-photo.ts';
import { category } from '../try-on-model.ts';
import { inPlainSight } from '../worn-colour.ts';
import { clothCloseup } from './cloth-closeup.ts';
import { board } from './outfit-board.ts';
import { tryPrompt } from './try-on.prompt.ts';

export interface WornGarment {
  item: Item;
  buf: Buffer;
  /** nothing else is in the picture */
  plain: boolean;
}
export interface Dressing {
  model: Model;
  photo: BodyPhoto;
  person: Buffer;
  garments: WornGarment[];
  /** a shop find: a quick look, so nothing extra is sent and paid for */
  isQuick: boolean;
}

/** The person first, then the clothes, then as many close-ups as the model takes: the face before the cloth. */
export async function tryRequest(r: Dresser, dressing: Dressing) {
  const { model, photo, person, garments, isQuick } = dressing;
  const items = garments.map(garment => garment.item);
  const onOneBoard = items.length > 1 && model.refs < items.length + 1;
  const room = onOneBoard || !model.text ? 0 : model.refs - items.length - 1;
  const face = room > 0 && photo.kind !== 'back' ? await faceCloseup(r) : null;
  const cloths = isQuick ? [] : (await clothCloseups(r, garments)).slice(0, room - (face ? 1 : 0));
  const clothes = onOneBoard
    ? [await board(garments)]
    : await Promise.all(garments.map(({ buf, item }) => onGround(buf, item.hex)));
  const settings = r.store.settings();
  const firstCloth = items.length + 2;
  return {
    what: 'tryon' as const,
    prompt: tryPrompt(items, settings.body ?? {}, {
      sizes: settings.sizes,
      board: onOneBoard,
      cloths: cloths.map(({ item }, index) => ({ item, picture: firstCloth + index })),
      face: face ? firstCloth + cloths.length : undefined,
      short: model.from === 'fashn',
    }),
    images: [person, ...clothes, ...cloths.map(cloth => cloth.picture), ...(face ? [face] : [])],
    n: 1,
    category: category(items[0]),
    plain: garments[0].plain,
  };
}

async function faceCloseup({ store, media }: Dresser) {
  const face = store.all('bodyphoto').find(({ kind }) => kind === 'face');
  return face ? referencePhoto(await media.read(face.id)) : null;
}

/** Only of what is not hidden under something else. */
async function clothCloseups({ media }: Dresser, garments: WornGarment[]) {
  const visible = inPlainSight(garments.map(garment => garment.item));
  const closeups = await Promise.all(
    garments
      .filter(({ item }) => visible.includes(item))
      .map(async garment => ({
        item: garment.item,
        picture: await clothCloseup(media, garment.item, garment),
      })),
  );
  return closeups.flatMap(({ item, picture }) => (picture ? [{ item, picture }] : []));
}

// Taking a garment off the person who wears it in a shop's picture: a new picture of only that garment, drawn from all the views the shop has, then compared with them.
// It is only made when the shop has no picture of the garment alone (gallery.ts), it is always marked as made by AI, and the shop's pictures stay.
import sharp from 'sharp';
import { z } from 'zod';
import { kindOf, slot } from '../../../shared/logic.ts';
import type { FlatLay, Item } from '../../../shared/types.ts';
import { ask, hasAI } from '../../ai/language.ts';
import { type Book, choose, make } from '../../ai/picture-models.ts';
import type { Dresser } from '../../core/context.ts';
import { de2000, lab, rgb } from './fidelity/colour.ts';
import { plainCut } from './fidelity/plain-ground.ts';
import type { Check, Verdict } from './fidelity.ts';
import { ground, plainText } from './try-on.ts';

type Lab = [number, number, number];
export const LIFTED = 0.4; // below this it is another garment

/** Background away, on the same canvas as every other tile. The proper cut-out first, the simple one when that is not sure. */
export async function tile(buf: Buffer): Promise<Buffer> {
  try {
    const { cutout } = await import('../capture/cutout.ts');
    const c = await cutout(buf);
    if (c.confident) {
      return await sharp(c.image)
        .resize(1000, 1200, { fit: 'contain', background: '#0000' })
        .png()
        .toBuffer();
    }
  } catch {
    /* not available: the ground is plain, so the simple way works */
  }
  return plainCut(buf);
}
const PATTERN: Record<Item['pattern'], string> = {
  plain: '',
  stripe: 'striped ',
  check: 'checked ',
  print: 'printed ',
  colourblock: 'colour-block ',
};
export function liftPrompt(
  i: Partial<Item> & Pick<Item, 'type'>,
  o: { views: number; parts?: string[]; wrong?: string[] },
): string {
  const s = slot(i);
  const name =
    `${plainText(i.colour ?? '', 30).toLowerCase()} ${PATTERN[i.pattern ?? 'plain'] ?? ''}${kindOf(i as Item)}`.trim();
  const called = i.name && plainText(i.name, 60);
  const lay =
    s === 'shoes'
      ? 'the pair side by side, seen from slightly above'
      : i.type === 'bag'
        ? 'standing upright, seen straight from the front'
        : `laid flat, front side up, seen straight from above, upright and straight${['top', 'mid', 'outer', 'full'].includes(s) ? ', closed as it is made to be closed, sleeves relaxed at the sides' : ''}`;
  return `Picture 1 is from a shop. Somebody wears one garment in it, ${/^[aeiou]/.test(name) ? 'an' : 'a'} ${name}${called ? `, sold as "${called}"` : ''}.${o.views ? ` The other ${o.views === 1 ? 'picture shows' : `${o.views} pictures show`} the same garment: from another side, on somebody else or from close by. Use them to understand how it is made.` : ''}
Make a plain catalogue picture of only this garment, taken off: ${lay}, creases smoothed by hand, the whole piece in the frame with an even margin, on an empty even ground of colour ${ground(i.hex ?? '#808080')}, soft even daylight, almost no shadow.
Leave out the person entirely: no skin, hair, hands, head or body shape inside it. Leave out every other piece of clothing, also what is worn under or over it, and bags, belts and jewellery that are not part of it. No hanger, dummy, props, text, size note, border or watermark.
Where an arm, hair or other clothes cover a part of it, continue the garment as the other pictures show it. Where no picture shows it, continue it plainly and add no details.
It must be the same garment, not a similar one: exact cut, length, width, collar, hood, closure, seams, quilting, pockets, cuffs and hem.${i.pattern && i.pattern !== 'plain' ? ` Keep the ${({ stripe: 'stripes', check: 'checks', print: 'print', colourblock: 'colour blocks' } as Record<string, string>)[i.pattern]} exactly: same colours, same size, same places.` : ''} Keep the colour and the weave of the cloth. Words and logos stay letter for letter, in the same place and size.${o.parts?.length ? ` It has: ${o.parts.map(p => plainText(p, 80)).join('; ')}.` : ''}${o.wrong?.length ? `\nAn earlier try got this wrong, so take special care of it: ${o.wrong.map(w => plainText(w, 120)).join('; ')}.` : ''}`;
}
/** The cloth of a finished picture, measured the same way as on the shop's: small patches, the middle one of many. */
async function clothOf(made: Buffer): Promise<{ at: Lab } | null> {
  const { data, info } = await sharp(made)
    .ensureAlpha()
    .toColourspace('srgb')
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width: W, height: H } = info;
  const d = Math.round(W * 0.015);
  const v: Lab[] = [];
  for (let y = d; y < H - d; y += d * 3) {
    next: for (let x = d; x < W - d; x += d * 3) {
      let r = 0;
      let g = 0;
      let b = 0;
      let n = 0;
      for (let j = -d; j <= d; j += 2) {
        for (let k = -d; k <= d; k += 2) {
          const i = ((y + j) * W + x + k) * 4;
          if (data[i + 3] < 200) {
            continue next;
          }
          r += data[i];
          g += data[i + 1];
          b += data[i + 2];
          n++;
        }
      }
      v.push(lab(Math.round(r / n), Math.round(g / n), Math.round(b / n)));
    }
  }
  if (v.length < 6) {
    return null;
  }
  const mid = (k: number) => {
    const s = v.map(x => x[k]).sort((a, b) => a - b);
    return s[s.length >> 1];
  };
  return { at: [mid(0), mid(1), mid(2)] };
}
/** Moves the whole picture by an even step in colour, the usual warm or cool cast. */
async function moved(made: Buffer, off: Lab): Promise<Buffer> {
  const { data, info } = await sharp(made)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3]) {
      const l = lab(data[i], data[i + 1], data[i + 2]);
      const o = rgb([Math.max(0, Math.min(100, l[0] + off[0])), l[1] + off[1], l[2] + off[2]]);
      data[i] = o[0];
      data[i + 1] = o[1];
      data[i + 2] = o[2];
    }
  }
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
    .png()
    .toBuffer();
}
const Parts = z.object({ parts: z.array(z.string().max(80)).max(16) });
const Judged = z.object({
  person: z.boolean(),
  others: z.boolean(),
  parts: z
    .array(
      z.object({
        part: z.string().max(60),
        same: z.boolean(),
        note: z.string().max(140).nullable(),
      }),
    )
    .max(20),
  overall: z.enum(['same', 'close', 'different']),
});
/** One picture of the garment alone, or null when no try came close enough. `tint`: its cloth as measured on the shop's picture. */
export async function lift(
  r: Dresser,
  i: Partial<Item> & Pick<Item, 'type'>,
  shots: Buffer[],
  o: { book: Book; key: string; tint?: Lab | null; tell?: (step: string) => void },
): Promise<FlatLay['candidates'][number] | null> {
  const model = choose('flat');
  if (!model || !shots.length) {
    return null;
  }
  const plain = (b: Buffer, max: number) =>
    sharp(b)
      .rotate()
      .resize({ width: max, height: max, fit: 'inside', withoutEnlargement: true })
      .flatten({ background: '#fff' })
      .jpeg({ quality: 93 })
      .toBuffer();
  const pics = await Promise.all(shots.slice(0, 4).map((b, k) => plain(b, k ? 1024 : 1536)));
  const smart = hasAI();
  const name = plainText(i.name ?? kindOf(i as Item), 60);
  let parts: string[] = [];
  let wrong: string[] = [];
  if (smart) {
    try {
      parts = (
        await ask(r, {
          what: 'judge',
          images: pics,
          schema: Parts,
          text: `These pictures from a shop show one garment, "${name}", worn by somebody or from close by. List every part a picture of the front of the garment alone must have, one short phrase each, with counts and places: collar, hood or neckline, closure, buttons, pockets, cuffs, hem, quilting, seams that show, pattern, logo, print, visible words. Only what belongs to this garment, nothing of the person or of other clothes.`,
        })
      ).parts
        .map(p => p.replace(/[^\p{L}\p{N} .,'"()°%/-]/gu, '').trim())
        .filter(Boolean);
    } catch {
      /* the pictures alone have to do */
    }
  }
  let best: { cut: Buffer; v: Verdict } | null = null;
  for (let n = 0; n < 2; n++) {
    o.tell?.(n ? 'Extracting the clothing again' : 'Extracting the clothing');
    const [raw] = await make(
      r,
      model,
      {
        what: 'flatlay',
        prompt: liftPrompt(i, { views: pics.length - 1, parts, wrong }),
        images: pics,
        n: 1,
        ratio: 5 / 6,
      },
      o.book,
      `${o.key}:${n}:`,
    );
    if (!raw) {
      break;
    }
    let cut = await tile(await r.media.read(raw));
    const v: Verdict = { score: 1, checks: [] };
    const add = (c: Check, most: number) => {
      v.checks.push(c);
      if (!c.ok) {
        v.score = Math.min(v.score, most);
      }
    };
    const now = o.tint && (await clothOf(cut));
    if (o.tint && now) {
      const d = de2000(o.tint, now.at);
      if (d > 2 && d <= 12) {
        cut = await moved(cut, [0, 1, 2].map(k => o.tint![k] - now.at[k]) as Lab);
      }
      add(
        {
          name: 'Colour',
          ok: d <= 12,
          ...(d > 12
            ? { note: 'The colour is not the one in the shop.' }
            : d > 2 && { note: 'Brought to the colour in the shop.' }),
        },
        0.3,
      );
    }
    if (smart) {
      try {
        const j = await ask(r, {
          what: 'judge',
          images: [
            ...pics,
            await sharp(cut)
              .flatten({ background: ground(i.hex ?? '#808080') })
              .jpeg({ quality: 92 })
              .toBuffer(),
          ],
          schema: Judged,
          text: `The first ${pics.length === 1 ? 'picture is' : `${pics.length} pictures are`} from a shop and show one garment, "${name}", worn by somebody or from close by. The last picture is computer-made and should show that very same garment alone, laid flat. person: any part of a person can be seen in the last picture. others: another piece of clothing can be seen in it. Then compare the garment part by part${parts.length ? `, also each of these: ${parts.join('; ')}` : ''}. Creases, light, and how open or closed it is may differ, and so may parts that no shop picture shows. For each part say whether it is the same; if not, say in at most 12 plain words what differs. overall: "same" if nobody would notice a difference, "close" for one small difference, "different" otherwise.`,
        });
        const diff = j.parts.filter(p => !p.same);
        add(
          {
            name: 'Only the garment',
            ok: !j.person && !j.others,
            ...(j.person
              ? { note: 'Part of the person is still there.' }
              : j.others && { note: 'Other clothes are still there.' }),
          },
          0.2,
        );
        add(
          {
            name: 'Second look',
            ok: !diff.length && j.overall === 'same',
            note: diff.length
              ? diff
                  .slice(0, 3)
                  .map(p =>
                    (p.note
                      ? `${p.part}: ${p.note}`
                      : `The ${p.part.toLowerCase()} differs`
                    ).replace(/[.\s]*$/, '.'),
                  )
                  .join(' ')
              : j.overall === 'same'
                ? 'Every part matches.'
                : 'Something small is different.',
          },
          j.overall === 'different' ? (diff.length > 2 ? 0.3 : 0.5) : 0.65,
        );
        wrong = [
          ...(j.person ? ['a part of the person was still visible'] : []),
          ...(j.others ? ['other clothes were still visible'] : []),
          ...diff.map(p => `${p.part}: ${p.note ?? 'was different'}`),
        ].slice(0, 6);
      } catch {
        /* the measured checks still count */
      }
    }
    r.log.info(
      { model: model.id, score: v.score, failed: v.checks.filter(c => !c.ok).map(c => c.name) },
      'extracted garment checked',
    );
    if (!best || v.score > best.v.score) {
      best = { cut, v };
    }
    if (v.score >= 0.6) {
      break; // good enough: a second one costs as much again
    }
  }
  return best && best.v.score >= LIFTED
    ? {
        media: (await r.media.save(best.cut, 'flat')).id,
        model: model.id,
        score: best.v.score,
        checks: best.v.checks,
      }
    : null;
}

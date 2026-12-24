// Job draft.receipt: pictures (parts of one receipt), a PDF, a saved email or text. The draft that stands for the receipt gives way to one draft per garment.
import { cap, NOT_KEPT } from '../../../../shared/logic.ts';
import type { Draft } from '../../../../shared/types.ts';
import { hasAI } from '../../../ai/language.ts';
import type { Dresser } from '../../../core/context.ts';
import { Fail } from '../../../core/store.ts';
import { canRead, readPrint } from '../../capture/ocr.ts';
import { typeOf, unkept } from '../../wardrobe/garment-words.ts';
import { askReceipt, dateIn, type Line, type Order, orderId } from '../orders.ts';
import { shopNamed } from '../product/shops.ts';
import { changeDraft, failDraft } from './drafts.ts';
import { orderIn, parseMail, pdfText, picturesInside } from './mail-message.ts';
import { addLines } from './order-drafts.ts';
import { receiptLines } from './receipt-lines.ts';
import { forgetUploads, readUpload, type Upload } from './uploads.ts';

/** What came out of the parts of a receipt so far. */
interface Reading {
  dresser: Dresser;
  made: Draft[];
  /** clothes were on it, new or not */
  hasLines: boolean;
  /** why nothing was added */
  problem: string;
}

interface ReceiptJob {
  id: string;
  media?: string[];
  files?: Upload[];
  text?: string;
}

export async function runReceipt(
  dresser: Dresser,
  { id: draftId, media = [], files = [], text }: ReceiptJob,
) {
  if (!dresser.store.get('draft', draftId)) {
    await forgetUploads(dresser, files);
    return;
  }
  const say = (step: string) => changeDraft(dresser, draftId, { step });
  const reading: Reading = { dresser, made: [], hasLines: false, problem: '' };
  if (text?.trim()) {
    say('Reading the text');
    await readWords(reading, text);
  }
  for (const file of files) {
    const data = await readUpload(dresser, file);
    if (data) {
      say(`Reading ${file.name}`);
      await (file.type === 'mail' ? readMail(reading, data) : readPdf(reading, data));
    }
  }
  if (media.length) {
    say(media.length > 1 ? `Reading ${media.length} pictures` : 'Reading the picture');
    await readPictures(reading, media);
    keepWithGarments(reading, media);
  }
  // what was read must not be read again because of this
  await forgetUploads(dresser, files).catch(error => dresser.log.error(error));
  if (reading.made.length) {
    dresser.store.change(() => dresser.store.del('draft', draftId));
    return;
  }
  failDraft(
    dresser,
    draftId,
    reading.hasLines
      ? 'Everything on it is already here.'
      : reading.problem || 'No clothes were found on it. Try a sharper picture, or paste the text.',
  );
}

type Purchase = Parameters<typeof addLines>[1];
type Source = Parameters<typeof addLines>[2];
function add(reading: Reading, purchase: Purchase, source: Source) {
  reading.hasLines ||= purchase.lines.length > 0;
  reading.made.push(...addLines(reading.dresser, purchase, source));
}

/** Asks a model. Null when it could not help; an AI that is down is worth another try of the job. */
async function askAbout(reading: Reading, receipt: Parameters<typeof askReceipt>[1]) {
  try {
    return await askReceipt(reading.dresser, receipt);
  } catch (error) {
    if (!(error instanceof Fail) || error.code === 'ai_down') {
      throw error;
    }
    reading.problem = error.message;
    return null;
  }
}

/* ---------- text ---------- */
/** `scan`: a PDF without words, which only a model can read. */
async function readWords(reading: Reading, text: string, scan?: Buffer) {
  const { currency } = reading.dresser.store.settings();
  const lines = receiptLines(text, currency, shopIn(text));
  const found = { shop: shopIn(text), at: dateIn(text), lines, isSure: !scan && areClear(lines) };
  if (!found.isSure && hasAI()) {
    const answer = await askAbout(reading, scan && !text.trim() ? { pdfs: [scan] } : { text });
    if (answer?.said.kind === 'return' || answer?.said.kind === 'cancel') {
      reading.problem = 'That is a return, so nothing was added.';
      return;
    }
    if (answer) {
      found.lines = answer.lines;
      found.at ??= answer.at;
      found.shop ||= answer.said.shop ?? '';
      found.isSure = true;
    }
  }
  if (!found.lines.length && namesUnkeptThing(text)) {
    reading.problem ||= NOT_KEPT;
  }
  add(
    reading,
    { shop: found.shop, id: orderId(text), at: found.at ?? Date.now(), lines: found.lines },
    { from: 'receipt', doubt: !found.isSure },
  );
}

/** The rules read every line completely, so no model has to be asked. */
const areClear = (lines: Line[]) =>
  lines.length > 0 &&
  lines.every(line => typeOf(line.name) && line.price !== undefined && line.size);
/** Whether a line is about something Dresser does not keep. */
const namesUnkeptThing = (text: string) =>
  text.split('\n').some(line => unkept(line.replace(/[\d.,€£$]+/g, ' ')));

/** The shop stands at the top of a receipt, often in capitals and with its legal form. */
function shopIn(text: string) {
  const firstLines = text.split('\n').slice(0, 5);
  const atTop = firstLines
    .map(line => {
      const name = line
        .trim()
        .toLowerCase()
        .replace(/\s+(?:plc|ltd|limited|gmbh|retail)\b.*$/, '');
      return shopNamed(cap(name));
    })
    .find(Boolean);
  const shop = atTop ?? shopNamed(text.slice(0, 600)) ?? shopNamed(text);
  return shop?.name ?? '';
}

/* ---------- files ---------- */
async function readMail(reading: Reading, source: Buffer) {
  const mail = await parseMail(source);
  const order: Order = await orderIn(reading.dresser, mail);
  if (order.kind === 'return' || order.kind === 'cancel') {
    reading.problem = 'That email is about a return, so nothing was added.';
    return;
  }
  if (!order.lines.length) {
    await readWords(reading, `${mail.subject ?? ''}\n${mail.text ?? ''}`);
    return;
  }
  const pics = await picturesInside(reading.dresser, mail, order.lines);
  add(reading, order, { from: 'mail', pics });
}

async function readPdf(reading: Reading, pdf: Buffer) {
  const text = await pdfText(pdf).catch(() => '');
  if (text.replace(/\s/g, '').length > 40) {
    await readWords(reading, text);
  } else if (hasAI()) {
    await readWords(reading, '', pdf);
  } else {
    reading.problem = 'That PDF is a scan without text. Take a photo of the receipt instead.';
  }
}

/* ---------- pictures ---------- */
async function readPictures(reading: Reading, media: string[]) {
  const { dresser } = reading;
  const pictures = await Promise.all(media.map(id => dresser.media.read(id)));
  const answer = hasAI() ? await askAbout(reading, { images: pictures }) : null;
  if (answer) {
    const { said, lines, at } = answer;
    const shop = shopNamed(said.shop ?? '')?.name ?? said.shop ?? '';
    const id = said.orderId?.toUpperCase();
    add(reading, { shop, id, at: at ?? Date.now(), lines }, { from: 'receipt' });
    return;
  }
  if (!canRead()) {
    reading.problem ||=
      'Pictures cannot be read on this server. Paste the text of the receipt instead.';
    return;
  }
  const { country, currency } = dresser.store.settings();
  const text = await readPrint(pictures, country);
  const shop = shopIn(text);
  const lines = receiptLines(text, currency, shop);
  add(
    reading,
    { shop, id: orderId(text), at: dateIn(text) ?? Date.now(), lines },
    { from: 'receipt', doubt: true },
  );
}

/** The receipt itself stays with its garments, as proof of purchase. */
function keepWithGarments({ dresser, made }: Reading, media: string[]) {
  for (const { id } of made) {
    changeDraft(dresser, id, ({ item }) => ({
      item: { ...item, photos: { ...item.photos, more: [...(item.photos?.more ?? []), ...media] } },
    }));
  }
}

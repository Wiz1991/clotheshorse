// Pictures for the tests, drawn here so nobody's photos are needed: a shirt on a bed, its cloth close up, its care label, a drawn person, a receipt.
//   node tests/e2e/support/pictures.ts <folder>      by hand: writes them there, to look at
import { writeFileSync } from 'node:fs';
import sharp from 'sharp';

type Picture = Promise<Buffer>;

/* ---------- how a drawing becomes a photo ---------- */

interface Drawing {
  width: number;
  height: number;
  /** What stands between <svg> and </svg>. */
  svg: string;
  /** How strong the noise is, 0 to 1. */
  noise?: number;
}

const drawn = new Map<string, Picture>();
/** Draws a picture the first time it is asked for. */
function once(name: string, draw: () => Picture) {
  if (!drawn.has(name)) {
    drawn.set(name, draw());
  }
  return drawn.get(name)!;
}

/** Even, repeatable noise: real cloth and real cameras are never perfectly flat. */
function drawGrain(width: number, height: number, amount: number) {
  const pixels = Buffer.alloc(width * height * 3);
  let random = 7;
  for (let pixel = 0; pixel < width * height; pixel++) {
    random = (random * 1103515245 + 12345) & 0x7fffffff;
    const deviation = ((random >> 16) % 255) - 127;
    const grey = Math.max(0, Math.min(255, 128 + deviation * amount));
    pixels.fill(grey, pixel * 3, pixel * 3 + 3);
  }
  return sharp(pixels, { raw: { width, height, channels: 3 } })
    .png()
    .toBuffer();
}

async function photograph({ width, height, svg, noise = 0.1 }: Drawing) {
  const drawing = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${svg}</svg>`;
  const grain = await drawGrain(width, height, noise);
  return sharp(Buffer.from(drawing))
    .resize(width, height)
    .composite([{ input: grain, blend: 'soft-light' }])
    .jpeg({ quality: 93 })
    .toBuffer();
}

/* ---------- a garment ---------- */

const BLUE = '#2f5a86';
const TEE_OUTLINE =
  'M560 380 L420 430 L190 760 L390 900 L470 800 L470 1720 L1130 1720 L1130 800 L1210 900 L1410 760 L1180 430 L1040 380 Q800 520 560 380Z';

/** A garment laid flat on a pale sheet. */
export const garment = (colour = BLUE) =>
  once(`garment ${colour}`, () =>
    photograph({
      width: 1600,
      height: 2100,
      svg: `
        <defs>
          <pattern id="weave" width="10" height="10" patternUnits="userSpaceOnUse">
            <rect width="10" height="10" fill="${colour}"/>
            <path d="M0 0L10 10M10 0L0 10" stroke="#000" stroke-opacity=".28" stroke-width="2"/>
            <path d="M5 0V10" stroke="#fff" stroke-opacity=".16" stroke-width="1.5"/>
          </pattern>
          <linearGradient id="light" x1="0" x2="1" y2="1">
            <stop stop-color="#fff" stop-opacity=".12"/>
            <stop offset="1" stop-opacity=".12"/>
          </linearGradient>
        </defs>
        <!-- the sheet and its creases -->
        <rect width="1600" height="2100" fill="#e9e7e2"/>
        <path d="M0 300C500 240 900 420 1600 330M0 1900C600 1830 1000 1990 1600 1900" stroke="#d9d6cf" stroke-width="10" fill="none"/>
        <!-- the shadow, the cloth, the light on it -->
        <path d="${TEE_OUTLINE}" transform="translate(10 14)" fill="#000" fill-opacity=".14"/>
        <path d="${TEE_OUTLINE}" fill="url(#weave)"/>
        <path d="${TEE_OUTLINE}" fill="url(#light)"/>
        <!-- the collar and the folds -->
        <path d="M560 380Q800 560 1040 380" fill="none" stroke="#000" stroke-opacity=".35" stroke-width="16"/>
        <path d="M640 900L610 1500M960 860L1000 1480M800 700L790 1300" stroke="#000" stroke-opacity=".18" stroke-width="12" fill="none"/>`,
    }),
  );

/** The cloth from close by. */
export const texture = () =>
  once('texture', () =>
    photograph({
      width: 1600,
      height: 1600,
      noise: 0.2,
      svg: `
        <defs>
          <pattern id="weave" width="26" height="26" patternUnits="userSpaceOnUse">
            <rect width="26" height="26" fill="${BLUE}"/>
            <path d="M0 0H13V13H0ZM13 13H26V26H13Z" fill="#fff" fill-opacity=".22"/>
            <path d="M0 13H26M13 0V26" stroke="#000" stroke-opacity=".45" stroke-width="3"/>
          </pattern>
        </defs>
        <rect width="1600" height="1600" fill="url(#weave)"/>`,
    }),
  );

/* ---------- things to read ---------- */

interface TextBlock {
  lines: string[];
  size: number;
  x: number;
  y: number;
  lineHeight: number;
  weight?: number;
}
const writeLines = ({ lines, size, x, y, lineHeight, weight = 400 }: TextBlock) =>
  lines
    .map(
      (line, index) =>
        `<text x="${x}" y="${y + index * lineHeight}" font-family="Helvetica, Arial, DejaVu Sans, sans-serif" font-size="${size}" font-weight="${weight}" fill="#17181c">${line}</text>`,
    )
    .join('');

export const label = () =>
  once('label', () =>
    photograph({
      width: 1500,
      height: 2000,
      noise: 0.05,
      svg: `
        <rect width="1500" height="2000" fill="#31507a"/>
        <rect x="230" y="160" width="1040" height="1680" fill="#faf9f5"/>
        ${writeLines({
          lines: [
            'ARKET',
            'SIZE M',
            '80% COTTON',
            '20% POLYAMIDE',
            'MACHINE WASH 30',
            'DO NOT BLEACH',
            'DO NOT TUMBLE DRY',
            'IRON MEDIUM',
            'MADE IN PORTUGAL',
          ],
          size: 80,
          x: 330,
          y: 380,
          lineHeight: 165,
          weight: 600,
        })}`,
    }),
  );

export const receipt = () =>
  once('receipt', () =>
    photograph({
      width: 1200,
      height: 1900,
      noise: 0.04,
      svg: `
        <rect width="1200" height="1900" fill="#8f8577"/>
        <rect x="180" y="120" width="840" height="1660" fill="#fdfdfb"/>
        ${writeLines({
          lines: [
            'UNIQLO',
            '311 Oxford Street, London',
            '12/12/2026  14:31',
            '',
            'Merino crew neck  M  Navy',
            '1 x 39.90',
            'Oxford shirt  M  White',
            '1 x 34.90',
            '',
            'TOTAL GBP  74.80',
            'VISA **** 1234',
          ],
          size: 54,
          x: 240,
          y: 270,
          lineHeight: 120,
        })}`,
    }),
  );

/* ---------- somebody ---------- */

/** A drawn figure standing front on, for try-on. */
export const person = () =>
  once('person', () =>
    photograph({
      width: 1200,
      height: 2000,
      noise: 0.08,
      svg: `
        <!-- the wall and the floor -->
        <rect width="1200" height="2000" fill="#dfe3e6"/>
        <rect y="1800" width="1200" height="200" fill="#c4b8a6"/>
        <!-- head, neck and arms -->
        <g fill="#c98f6b">
          <circle cx="600" cy="270" r="105"/>
          <rect x="560" y="350" width="80" height="80"/>
          <rect x="330" y="560" width="75" height="520" rx="36"/>
          <rect x="795" y="560" width="75" height="520" rx="36"/>
        </g>
        <!-- hair, eyes and mouth -->
        <path d="M495 230Q600 110 705 230L705 200Q600 80 495 200Z" fill="#2b2019"/>
        <circle cx="565" cy="265" r="9"/>
        <circle cx="635" cy="265" r="9"/>
        <path d="M565 320Q600 340 635 320" stroke="#6d3b2c" stroke-width="7" fill="none"/>
        <!-- shirt, trousers and shoes -->
        <path d="M420 430H780L870 640L790 680V1060H410V680L330 640Z" fill="#8e979f"/>
        <path d="M415 1050H785L770 1800H640L600 1240L560 1800H430Z" fill="#39424f"/>
        <rect x="420" y="1790" width="150" height="60" rx="20" fill="#22252b"/>
        <rect x="630" y="1790" width="150" height="60" rx="20" fill="#22252b"/>`,
    }),
  );

/** The colours of the drawn face are known, so what the app measures can be checked. */
export const FACE = { skin: '#c98f6b', hair: '#3b2a1e', eyes: '#4f7a4a' };

const drawEye = (x: number) => `
  <ellipse cx="${x}" cy="760" rx="78" ry="46" fill="#f6f4f1"/>
  <circle cx="${x}" cy="760" r="42" fill="${FACE.eyes}"/>
  <circle cx="${x}" cy="760" r="15" fill="#0c0c0c"/>
  <path d="M${x - 85} 680Q${x} 640 ${x + 85} 680" stroke="${FACE.hair}" stroke-width="20" fill="none"/>`;

/** A drawn face in even light with a white card beside it. */
export const face = () =>
  once('face', () =>
    photograph({
      width: 1200,
      height: 1600,
      noise: 0.04,
      svg: `
        <!-- the wall and the white card -->
        <rect width="1200" height="1600" fill="#8b95a0"/>
        <rect width="220" height="320" fill="#fdfdfd"/>
        <!-- shoulders and neck -->
        <path d="M180 1600Q200 1330 480 1290V1150H720V1290Q1000 1330 1020 1600Z" fill="#5d6673"/>
        <rect x="480" y="1080" width="240" height="250" fill="${FACE.skin}"/>
        <!-- hair, the face, and the hair that falls over it -->
        <path d="M250 900Q200 200 600 190Q1000 200 950 900Z" fill="${FACE.hair}"/>
        <ellipse cx="600" cy="780" rx="295" ry="400" fill="${FACE.skin}"/>
        <path d="M300 640Q330 330 600 340Q870 330 900 640Q760 460 600 470Q440 460 300 640Z" fill="${FACE.hair}"/>
        ${drawEye(470)}
        ${drawEye(730)}
        <!-- nose and mouth -->
        <path d="M600 800L570 930H630" stroke="#9c6647" stroke-width="10" fill="none"/>
        <path d="M490 1030Q600 1090 710 1030" stroke="#9a4d42" stroke-width="22" fill="none"/>`,
    }),
  );

/* ---------- handing them over ---------- */

/** What a file chooser wants. */
export const asFile = async (name: string, picture: Picture) => ({
  name: `${name}.jpg`,
  mimeType: 'image/jpeg',
  buffer: await picture,
});

/** What the API wants. */
export async function asForm(picture: Picture, fields: Record<string, string> = {}) {
  const form = new FormData();
  for (const [name, value] of Object.entries(fields)) {
    form.set(name, value);
  }
  // the fields come first: the server reads the form from top to bottom
  form.set('file', new Blob([new Uint8Array(await picture)], { type: 'image/jpeg' }), 'photo.jpg');
  return form;
}

if (import.meta.main) {
  const folder = process.argv[2] ?? '.';
  const pictures = { garment, texture, label, person, face, receipt };
  for (const [name, draw] of Object.entries(pictures)) {
    writeFileSync(`${folder}/${name}.jpg`, await draw());
  }
}

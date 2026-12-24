// Simple drawn clothes and a drawn figure for tests. Never photos of people.
import sharp from 'sharp';
import { type Kind, POSES } from '../../web/src/lib/pose/index.ts';
export interface Look {
  fill?: string;
  w?: number;
  stripes?: number;
  vertical?: boolean;
  stripe?: string;
  pocket?: boolean;
  buttons?: number;
  print?: string;
  noise?: number;
  turn?: number;
  ground?: string | null;
  sleeves?: boolean;
  shade?: number;
  blur?: number;
  hem?: number;
  creases?: number;
}
/** A T-shirt with or without sleeves, 1000 x 1200, transparent unless a ground colour is given. */
export async function shirt(o: Look = {}): Promise<Buffer> {
  const w = 300 * (o.w ?? 1);
  const l = 500 - w;
  const r = 500 + w;
  const s = o.sleeves !== false;
  const hem = o.hem ?? 1080;
  const body = s
    ? `M${500 - 90},130 Q500,190 ${500 + 90},130 L${r - 20},180 L${r + 120},420 L${r + 10},470 L${r},400 L${r},${hem} L${l},${hem} L${l},400 L${l - 10},470 L${l - 120},420 L${l + 20},180 Z`
    : `M${500 - 90},130 Q500,190 ${500 + 90},130 L${r - 40},180 L${r},330 L${r},${hem} L${l},${hem} L${l},330 L${l + 40},180 Z`;
  const n = o.stripes ?? 0;
  const bars = Array.from({ length: n }, (_, i) =>
    o.vertical
      ? `<rect x="${l - 120 + ((i + 0.25) * (2 * w + 240)) / n}" y="0" width="${(2 * w + 240) / n / 2}" height="1200"/>`
      : `<rect x="0" y="${130 + ((i + 0.25) * (hem - 130)) / n}" width="1000" height="${(hem - 130) / n / 2}"/>`,
  ).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1200"><defs><clipPath id="c"><path d="${body}"/></clipPath><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="${o.shade ?? 0}"/><stop offset="1" stop-color="#000" stop-opacity="${o.shade ?? 0}"/></linearGradient><filter id="b"><feGaussianBlur stdDeviation="9"/></filter></defs>${o.ground ? `<rect width="1000" height="1200" fill="${o.ground}"/>` : ''}<g ${o.turn ? `transform="rotate(${o.turn} 500 600)"` : ''}><path d="${body}" fill="${o.fill ?? '#2f4a78'}"/><g clip-path="url(#c)" fill="${o.stripe ?? '#f2f0e8'}">${bars}</g>${o.pocket ? `<path d="M${500 + 60},330 h130 v150 l-65,30 l-65,-30 Z" fill="none" stroke="#0a1020" stroke-opacity=".75" stroke-width="5"/>` : ''}${Array.from({ length: o.buttons ?? 0 }, (_, i) => `<circle cx="500" cy="${230 + i * 120}" r="11" fill="#fff" stroke="#555" stroke-width="3"/>`).join('')}${o.print ? `<text x="500" y="560" font-size="90" font-family="Helvetica, Arial, sans-serif" font-weight="700" text-anchor="middle" fill="#f4f1e6">${o.print}</text>` : ''}${
    o.creases
      ? `<g clip-path="url(#c)" filter="url(#b)" fill="none" stroke-width="16">${[
          [330, 420, 520, 520],
          [640, 380, 480, 640],
          [300, 760, 620, 700],
          [420, 900, 700, 980],
          [560, 620, 740, 860],
        ]
          .map(
            ([a, b, c, d], i) =>
              `<path d="M${a},${b} Q${(a + c) / 2 + 40},${(b + d) / 2 - 50} ${c},${d}" stroke="${i % 2 ? '#fff' : '#000'}" stroke-opacity="${o.creases}"/>`,
          )
          .join('')}</g>`
      : ''
  }<path d="${body}" fill="url(#g)"/></g></svg>`;
  let img = sharp(Buffer.from(svg));
  if (o.blur) {
    img = sharp(await img.png().toBuffer()).blur(o.blur);
  }
  if (!o.noise) {
    return img.png().toBuffer();
  }
  const { data, info } = await img.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  let z = 7;
  for (let i = 0; i < data.length; i += 4) {
    z = (z * 16807) % 2147483647;
    const d = (z / 2147483647 - 0.5) * 2 * o.noise;
    for (let c = 0; c < 3; c++) {
      data[i + c] = Math.max(0, Math.min(255, data[i + c] + d));
    }
  }
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
    .png()
    .toBuffer();
}
/** A plain drawn figure standing in front of a wall, 900 x 1600. */
export async function figure(
  o: { wall?: string; skin?: string; top?: string; legs?: string; face?: 'a' | 'b' } = {},
): Promise<Buffer> {
  const skin = o.skin ?? '#c99a78';
  const b = o.face === 'b';
  return sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1600"><rect width="900" height="1600" fill="${o.wall ?? '#d9d6cf'}"/><rect y="1500" width="900" height="100" fill="#b9b3a8"/><ellipse cx="450" cy="190" rx="${b ? 95 : 78}" ry="${b ? 95 : 105}" fill="${skin}"/><path d="M${b ? 350 : 372},170 q78,${b ? -170 : -130} ${b ? 200 : 156},0 q-78,${b ? 10 : -50} -${b ? 200 : 156},0" fill="${b ? '#d8b04a' : '#2c2019'}"/><circle cx="${b ? 408 : 420}" cy="${b ? 200 : 185}" r="${b ? 14 : 9}" fill="#1b1b1b"/><circle cx="${b ? 492 : 480}" cy="${b ? 200 : 185}" r="${b ? 14 : 9}" fill="#1b1b1b"/><path d="M425,235 q25,${b ? -22 : 18} 50,0" stroke="#7a3b30" stroke-width="7" fill="none"/><rect x="418" y="280" width="64" height="50" fill="${skin}"/><path d="M300,330 h300 l70,440 h-70 l-40,-300 v380 h-220 v-380 l-40,300 h-70 Z" fill="${o.top ?? '#8f9499'}"/><path d="M330,850 h240 l-10,650 h-90 l-20,-520 l-20,520 h-90 Z" fill="${o.legs ?? '#4a4f57'}"/></svg>`,
    ),
  )
    .jpeg({ quality: 92 })
    .toBuffer();
}
/** Somebody standing in the outline of the camera screen, or beside it: `x` and `y` move them in its units (200 by 300 is the picture), `size` 1 fills it. `kind` null is the empty room. As wide a picture as asked for; the app cuts the upright middle out. */
export async function posed(
  kind: Exclude<Kind, 'face'> | null,
  o: { x?: number; y?: number; size?: number; w?: number; h?: number; wall?: string } = {},
): Promise<Buffer> {
  const W = o.w ?? 1080;
  const H = o.h ?? 1620;
  const tall = Math.min(H, W * 1.5);
  const k = tall / 300;
  const top = (H - tall) / 2;
  const p = kind && POSES[kind];
  const body = p
    ? `<g transform="translate(${W / 2 + (o.x ?? 0) * k} ${top + (276 + (o.y ?? 0)) * k}) scale(${k * (o.size ?? 1)}) translate(-100 -276)"><clipPath id="c"><path d="${p.edge}"/></clipPath><g clip-path="url(#c)"><rect width="200" height="300" fill="#b98463"/><rect width="200" height="40" fill="#33251d"/><rect x="50" y="64" width="100" height="84" fill="#5f7d70"/><path d="M73 146H127V262H60V200Z" fill="#2f3a4d"/><rect y="256" width="200" height="44" fill="#4a3a30"/></g></g>`
    : '';
  return sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><linearGradient id="w" x1="0" x2="1" y2=".3"><stop stop-color="#dcd9d3"/><stop offset="1" stop-color="#c9c6c0"/></linearGradient></defs><rect width="${W}" height="${H}" fill="${o.wall ?? 'url(#w)'}"/><rect y="${top + 262 * k}" width="${W}" height="${H}" fill="#a8937a"/><rect y="${top + 256 * k}" width="${W}" height="${6 * k}" fill="#efede9"/>${body}</svg>`,
    ),
  )
    .jpeg({ quality: 88 })
    .toBuffer();
}

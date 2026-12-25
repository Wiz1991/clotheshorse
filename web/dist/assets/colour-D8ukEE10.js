import { nr as e } from './index-BPINVgin.js';

var t = [
  [`Black`, `#1b1c20`],
  [`Grey`, `#8d9096`],
  [`White`, `#f7f6f1`],
  [`Beige`, `#d9c9a9`],
  [`Brown`, `#6b4a34`],
  [`Navy`, `#25315c`],
  [`Blue`, `#5b8cc4`],
  [`Green`, `#5f7350`],
  [`Yellow`, `#e3b93c`],
  [`Orange`, `#d9772f`],
  [`Red`, `#a9252f`],
  [`Pink`, `#e3a3b1`],
  [`Purple`, `#75558f`],
];
function n(t) {
  const { h: n, s: r, l: i } = e(t);
  return i < 0.1 || (i < 0.17 && r < 0.3)
    ? `Black`
    : i > 0.94 || (i > 0.88 && r < 0.35)
      ? `White`
      : r < 0.1
        ? `Grey`
        : n < 14 || n >= 342
          ? i > 0.68
            ? `Pink`
            : r < 0.3 && i < 0.4
              ? `Brown`
              : `Red`
          : n < 46
            ? i < 0.42
              ? `Brown`
              : r > 0.6 && i < 0.68
                ? n < 40
                  ? `Orange`
                  : `Yellow`
                : `Beige`
            : n < 70
              ? r > 0.45
                ? `Yellow`
                : i > 0.6
                  ? `Beige`
                  : `Green`
              : n < 186
                ? `Green`
                : n < 256
                  ? i < 0.33
                    ? `Navy`
                    : r < 0.14
                      ? `Grey`
                      : `Blue`
                  : n < 318
                    ? `Purple`
                    : i > 0.5
                      ? `Pink`
                      : `Red`;
}
var r = {
  'off-white': `#f3f2ee`,
  'off white': `#f3f2ee`,
  white: `#fafafa`,
  ecru: `#efede6`,
  ivory: `#f4efe2`,
  cream: `#f1e8d3`,
  oatmeal: `#d6cbb6`,
  beige: `#d9c9a9`,
  sand: `#d3bf9c`,
  stone: `#cbc4b4`,
  taupe: `#a3937f`,
  camel: `#c19a63`,
  tan: `#c49a6c`,
  khaki: `#a59a72`,
  'light grey': `#c9cbce`,
  'dark grey': `#4a4c52`,
  'grey marl': `#a4a7ab`,
  grey: `#8d9096`,
  gray: `#8d9096`,
  charcoal: `#3b3d42`,
  anthracite: `#33353a`,
  black: `#1b1c20`,
  'light brown': `#a07a55`,
  'dark brown': `#46301f`,
  brown: `#6b4a34`,
  chocolate: `#46301f`,
  cognac: `#9a5a2b`,
  rust: `#a6502a`,
  navy: `#26304f`,
  'light blue': `#a9c0dc`,
  'sky blue': `#a9c0dc`,
  'dark blue': `#26375e`,
  indigo: `#2f3b63`,
  denim: `#46618c`,
  blue: `#3f6fae`,
  teal: `#2f6b6b`,
  turquoise: `#45a6a3`,
  mint: `#b5d8c5`,
  sage: `#a3ae95`,
  olive: `#6a6b3f`,
  moss: `#5b6247`,
  'dark green': `#2a4634`,
  'forest green': `#2a4634`,
  green: `#3f7a52`,
  yellow: `#e3b93c`,
  mustard: `#c4922c`,
  orange: `#d9772f`,
  coral: `#e8806a`,
  terracotta: `#b5603f`,
  red: `#b3262f`,
  burgundy: `#6d2430`,
  wine: `#6d2430`,
  bordeaux: `#6d2430`,
  pink: `#e3a3b1`,
  rose: `#cf8c98`,
  fuchsia: `#c33a7e`,
  lilac: `#bba6d0`,
  lavender: `#bba6d0`,
  purple: `#75558f`,
  aubergine: `#43293f`,
  silver: `#c0c2c6`,
  gold: `#c8a24a`,
};
var i = Object.keys(r).sort((e, t) => t.length - e.length);
function a(e) {
  const t = e.toLowerCase();
  let n = 1 / 0;
  let a = null;
  for (const e of i) {
    const i = t.search(RegExp(`(^|[^a-z])${e}([^a-z]|$)`));
    i >= 0 && i < n && ((n = i), (a = r[e]));
  }
  return a;
}

export { a as r, n, t };

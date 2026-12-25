var e = e => Math.round((e / 2.54) * 4) / 4;
var t = e => Math.round(e * 10) / 10;
var n = (n, r) => (r === `in` ? `${e(n)} in` : `${t(n)} cm`);
function r(n, r) {
  const i = r === `in` ? e(n) : t(n);
  return `${i > 0 ? `+` : i < 0 ? `−` : ``}${Math.abs(i)} ${r}`;
}

export { n, r as t };

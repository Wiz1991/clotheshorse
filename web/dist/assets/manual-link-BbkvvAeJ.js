function e(e, t, n = `machine`) {
  const r = e?.manual;
  const i = t ? `#page=${t}` : ``;
  return r?.file
    ? `/api/machine/manual${n === `dryer` ? `?of=dryer` : ``}${i}`
    : r?.url && /^https?:/i.test(r.url)
      ? r.url + i
      : void 0;
}

export { e as t };

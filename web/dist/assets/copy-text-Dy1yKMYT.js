async function e(e) {
  try {
    return (await navigator.clipboard.writeText(e), !0);
  } catch {
    return t(e);
  }
}
function t(e) {
  const t = document.createElement(`textarea`);
  (t.value = e),
    t.setAttribute(`readonly`, ``),
    (t.style.cssText = `position:fixed;top:0;opacity:0`),
    document.body.append(t),
    t.select(),
    t.setSelectionRange(0, e.length);
  let n = !1;
  try {
    n = document.execCommand(`copy`);
  } catch {}
  return (t.remove(), n);
}

export { e as t };

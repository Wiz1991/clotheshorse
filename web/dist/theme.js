// The theme picked in Settings. A file of its own because it must run before the first paint and the content policy allows no inline script.
window.dresserTheme = function (v) {
  var on = v === 'light' || v === 'dark' ? v : '';
  var bars = document.querySelectorAll('meta[name=theme-color]');
  if (on) {
    document.documentElement.dataset.theme = on;
  } else {
    delete document.documentElement.dataset.theme;
  }
  for (var i = 0; i < bars.length; i++) {
    bars[i].content = (on || (i ? 'dark' : 'light')) === 'dark' ? '#0a0a0a' : '#ffffff';
  }
};
try {
  window.dresserTheme(localStorage.getItem('dresser.theme'));
} catch (e) {
  /* storage is switched off: follow the system */
}

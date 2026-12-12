(function () {
  try {
    var raw = window.localStorage.getItem('bozkiredu_sinav_settings_v1');
    var root = document.documentElement;
    if (!raw) {
      root.dataset.theme = 'pure-white';
      root.dataset.lowRam = 'false';
      return;
    }
    var parsed = JSON.parse(raw);
    var allowed = [
      'pure-white',
      'pure-black',
      'warm-paper',
      'slate-ink',
      'chalkboard',
      'high-contrast',
    ];
    root.dataset.theme = allowed.indexOf(parsed.theme) >= 0 ? parsed.theme : 'pure-white';
    root.dataset.lowRam = parsed.lowRamMode ? 'true' : 'false';
  } catch (e) {
    document.documentElement.dataset.theme = 'pure-white';
    document.documentElement.dataset.lowRam = 'false';
  }
})();

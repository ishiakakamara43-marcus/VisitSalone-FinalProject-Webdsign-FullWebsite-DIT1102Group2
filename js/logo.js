/* Applies the logo chosen in logo-config.js to the header, footer and browser tab.
   If the image cannot be loaded, the default logo stays. */
(function () {
  var cfg = window.SITE_LOGO || {};
  if (!cfg.src) return;

  var img = new Image();
  img.onload = function () {
    document.querySelectorAll('[data-site-logo]').forEach(function (el) {
      el.removeAttribute('width');
      el.removeAttribute('height');
      el.src = cfg.src;
      var name = el.nextElementSibling;
      if (cfg.showName === false && name) {
        name.hidden = true;
        el.alt = 'Visit Salone';
      }
    });
    setTabIcon();
  };
  img.onerror = function () { console.warn('Logo not found: ' + cfg.src); };
  img.src = cfg.src;

  // Centre the logo on a square canvas so the tab icon is never stretched
  function setTabIcon() {
    var link = document.querySelector('link[rel="icon"]');
    if (!link) return;
    try {
      var size = 128, c = document.createElement('canvas');
      var w = img.naturalWidth || size, h = img.naturalHeight || size;
      var scale = Math.min(size / w, size / h);
      c.width = c.height = size;
      c.getContext('2d').drawImage(img, (size - w * scale) / 2, (size - h * scale) / 2, w * scale, h * scale);
      var url = c.toDataURL('image/png');
      link.type = 'image/png';
      link.href = url;
    } catch (e) {
      // Browsers block this when a page is opened straight from disk; the default icon stays
    }
  }
})();

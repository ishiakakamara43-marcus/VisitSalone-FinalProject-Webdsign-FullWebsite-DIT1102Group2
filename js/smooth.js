/* Visit Salone — motion helpers. Loaded in <head> (not deferred) so it is ready before the first paint. */
(function () {
  'use strict';
  // Browsers without page-to-page view transitions get the CSS entrance fade.
  if (!('onpagereveal' in window)) document.documentElement.classList.add('vs-enter');
  // Lets iPhone Safari show the pressed state on touch.
  document.addEventListener('touchstart', function () {}, { passive: true });
  // Photos that arrive late fade in instead of popping.
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  document.addEventListener('load', function (e) {
    var img = e.target;
    if (!img || img.tagName !== 'IMG' || !img.animate || (reduce && reduce.matches)) return;
    if (performance.now() < 350 || !img.closest('.image-container')) return;
    img.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350, easing: 'ease-out' });
  }, true);
})();

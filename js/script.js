/* Visit Salone — shared script. Loaded on all five pages; every
   feature first checks that its elements exist on the current page. */
(function () {
  'use strict';


  var SERVICES = {
    'tour-packages': {
      title: 'Tour Packages', tag: 'Guided destination tours',
      text: 'Packaged itineraries that combine several destinations into one organised trip.',
      points: ['Choose a city, wildlife or heritage focus', 'Group and private options', 'Itineraries can be adjusted to your dates']
    },
    'travel-tips': {
      title: 'Travel Tips', tag: 'Practical advice',
      text: 'Useful guidance for planning your trip to Sierra Leone.',
      points: ['Check visa, health and entry requirements with official sources before travelling', 'Plan around the dry and rainy seasons', 'Carry some cash and respect local customs']
    },
    'transportation': {
      title: 'Transportation', tag: 'Safe and reliable travel',
      text: 'Help arranging how to get between the airport, cities and destinations.',
      points: ['Airport transfers', 'Road transport between towns', 'Boat transfers where destinations are reached by water']
    },
    'accommodation': {
      title: 'Accommodation Assistance', tag: 'Stays for every budget',
      text: 'Guidance on finding places to stay that match your budget and travel style.',
      points: ['Budget guesthouses', 'Mid-range hotels', 'Beachside and eco-style stays']
    },
    'guided-tours': {
      title: 'Guided Tours', tag: 'Local guides',
      text: 'Local guides who know the history, wildlife and culture of each place and can plan the day with you.',
      points: ['Half-day and full-day tours', 'Cultural and historical commentary', 'Small-group experiences']
    },
    'support': {
      title: 'Support & Assistance', tag: 'Before and during your trip',
      text: 'Help with questions before you travel and while you are in the country.',
      points: ['Pre-trip planning questions', 'Assistance with bookings and changes', 'A contact point during your stay']
    }
  };

  function qs(s, c) { return (c || document).querySelector(s); }
  function qsa(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }

  /* ---------- Toast ---------- */
  var toastTimer;
  function toast(message) {
    var t = qs('.toast');
    if (!t) {
      t = document.createElement('div');
      t.className = 'toast';
      t.setAttribute('role', 'status');
      document.body.appendChild(t);
    }
    t.textContent = message;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 3500);
  }

  /* ---------- Mobile navigation ---------- */
  function initNav() {
    var toggle = qs('.nav-toggle');
    var nav = qs('#site-nav');
    if (!toggle || !nav) return;
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
    });
    qsa('a', nav).forEach(function (a) {
      a.addEventListener('click', function () {
        nav.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('open')) {
        nav.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.focus();
      }
    });
  }

  /* ---------- Image fallback (missing / failed URLs) ---------- */
  function initImages() {
    qsa('.image-container img').forEach(function (img) {
      var box = img.closest('.image-container');
      function missing() { box.classList.add('img-missing'); }
      function ok() { box.classList.remove('img-missing'); }
      var src = img.getAttribute('src') || '';
      if (!src || src.indexOf('PASTE_') !== -1) { missing(); return; }
      img.addEventListener('error', missing);
      img.addEventListener('load', function () { if (img.naturalWidth > 0) ok(); });
      if (img.complete && img.naturalWidth === 0) missing();
    });
  }

  /* ---------- Modal ---------- */
  var modal = null, lastFocus = null;

  function openModal(data, opener, ctaLabel) {
    if (!modal || !data) return;
    lastFocus = opener || document.activeElement;
    qs('#modal-title', modal).textContent = data.title;
    qs('#modal-tag', modal).textContent = data.tag;
    qs('#modal-text', modal).textContent = data.text;
    var list = qs('#modal-points', modal);
    list.textContent = '';
    data.points.forEach(function (p) {
      var li = document.createElement('li');
      li.textContent = p;
      list.appendChild(li);
    });
    qs('#modal-cta', modal).textContent = ctaLabel;
    modal.hidden = false;
    document.body.classList.add('modal-open');
    qs('.modal-close', modal).focus();
  }

  function closeModal() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove('modal-open');
    if (location.hash) {
      try { history.replaceState(null, '', location.pathname + location.search); } catch (err) { /* ignore */ }
    }
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function initModal() {
    modal = qs('#info-modal');
    if (!modal) return;
    qsa('[data-modal-close]', modal).forEach(function (b) { b.addEventListener('click', closeModal); });
    modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
    document.addEventListener('keydown', function (e) {
      if (modal.hidden) return;
      if (e.key === 'Escape') { closeModal(); return; }
      if (e.key === 'Tab') {
        var f = qsa('button, a[href]', modal);
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  function initServices() {
    if (!modal) return;
    qsa('[data-service]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var id = btn.getAttribute('data-service');
        openModal(SERVICES[id], btn, 'Ask about this service');
        qs('#modal-cta', modal).setAttribute('href', 'contact.html?service=' + encodeURIComponent(id) + '#enquiry');
      });
    });
  }

  /* ---------- Social placeholder links ---------- */
  function initPlaceholderLinks() {
    qsa('a[href*="PASTE_"]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        e.preventDefault();
        toast('This link has not been set yet. Replace the PASTE_ URL in contact.html.');
      });
    });
  }

  /* The Login link is swapped for the member's photo and name by js/account.js. */

  /* ---------- Footer: FOLLOW US ----------
     Built once here for every page. Profile URLs live in js/config.js (VS_CONFIG.SOCIAL).
     Brand icons: Simple Icons (CC0); LinkedIn: Font Awesome Free (CC BY 4.0). */
  var SOCIAL_ICONS = {
    facebook: { name: 'Facebook', viewBox: '0 0 24 24', path: 'M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z' },
    instagram: { name: 'Instagram', viewBox: '0 0 24 24', path: 'M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077' },
    x: { name: 'X (Twitter)', viewBox: '0 0 24 24', path: 'M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z' },
    linkedin: { name: 'LinkedIn', viewBox: '0 0 448 512', path: 'M100.28 448H7.4V148.9h92.88zM53.79 108.1C24.09 108.1 0 83.5 0 53.8a53.79 53.79 0 0 1 107.58 0c0 29.7-24.1 54.3-53.79 54.3zM447.9 448h-92.68V302.4c0-34.7-.7-79.2-48.29-79.2-48.29 0-55.69 37.7-55.69 76.7V448h-92.78V148.9h89.08v40.8h1.3c12.4-23.5 42.69-48.3 87.88-48.3 94 0 111.28 61.9 111.28 142.3V448z' },
    tiktok: { name: 'TikTok', viewBox: '0 0 24 24', path: 'M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z' },
    youtube: { name: 'YouTube', viewBox: '0 0 24 24', path: 'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z' }
  };
  var SOCIAL_ORDER = ['facebook', 'instagram', 'x', 'linkedin', 'tiktok', 'youtube'];
  function socialUrl(key) {
    var cfg = (window.VS_CONFIG && window.VS_CONFIG.SOCIAL) || {};
    return /^https?:\/\//i.test(cfg[key] || '') ? cfg[key] : '';
  }
  function initSocial() {
    var footer = qs('.site-footer'); if (!footer) return;
    var NS = 'http://www.w3.org/2000/svg';
    if (!qs('.footer-social', footer)) {
      var wrap = document.createElement('div');
      wrap.className = 'container footer-social';
      var h = document.createElement('h2'); h.id = 'follow-us-title'; h.textContent = 'Follow Us';
      var ul = document.createElement('ul'); ul.className = 'footer-social-list'; ul.setAttribute('aria-labelledby', 'follow-us-title');
      SOCIAL_ORDER.forEach(function (key) {
        var ic = SOCIAL_ICONS[key], li = document.createElement('li'), a = document.createElement('a');
        a.className = 'social-link social-' + key;
        a.href = socialUrl(key) || '#'; a.target = '_blank'; a.rel = 'noopener noreferrer';
        a.setAttribute('aria-label', 'Visit Salone on ' + ic.name + ' (opens in a new tab)');
        a.title = ic.name;
        var svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('viewBox', ic.viewBox); svg.setAttribute('fill', 'currentColor');
        svg.setAttribute('aria-hidden', 'true'); svg.setAttribute('focusable', 'false');
        var p = document.createElementNS(NS, 'path'); p.setAttribute('d', ic.path); svg.appendChild(p);
        a.appendChild(svg); li.appendChild(a); ul.appendChild(li);
      });
      wrap.appendChild(h); wrap.appendChild(ul);
      var bottom = qs('.footer-bottom', footer);
      footer.insertBefore(wrap, bottom);
    }
    // Same URLs everywhere: also point the Contact page's own social list at the configured profiles.
    var hosts = { facebook: 'facebook.com', instagram: 'instagram.com', x: 'x.com', linkedin: 'linkedin.com', tiktok: 'tiktok.com', youtube: 'youtube.com' };
    qsa('.social-list a[href^="http"]').forEach(function (a) {
      SOCIAL_ORDER.forEach(function (key) { if (a.hostname.replace(/^www\./, '') === hosts[key] && socialUrl(key)) a.href = socialUrl(key); });
    });
  }

  /* ---------- Header shadow on scroll ---------- */
  function initHeaderShadow() {
    var header = qs('.site-header');
    if (!header) return;
    function onScroll() { header.classList.toggle('scrolled', window.scrollY > 8); }
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ---------- Subtle reveal-on-scroll (skipped if reduced motion) ---------- */
  function initReveal() {
    var items = qsa('.reveal');
    if (!items.length) return;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !('IntersectionObserver' in window)) {
      items.forEach(function (el) { el.classList.add('in'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12 });
    items.forEach(function (el) { io.observe(el); });
  }

  document.addEventListener('DOMContentLoaded', function () {
    initNav();
    initHeaderShadow();
    initSocial();
    initReveal();
    initImages();
    initModal();
    initServices();
    initPlaceholderLinks();
  });
})();

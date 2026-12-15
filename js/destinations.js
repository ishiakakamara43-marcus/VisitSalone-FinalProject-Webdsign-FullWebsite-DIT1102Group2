/* Visit Salone — Destinations page (search + filter) and Destination Details page.
   Depends on js/destinations-data.js. All text is inserted with textContent. */
(function () {
  'use strict';
  var DATA = window.VS_DESTINATIONS || [];
  var CATS = window.VS_CATEGORIES || [];

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function byId(id) {
    for (var i = 0; i < DATA.length; i++) if (DATA[i].id === id) return DATA[i];
    return null;
  }
  function photo(d, n, alt, eager) {
    var suffix = n > 1 ? '-' + n : '';
    var box = el('div', 'image-container');
    box.setAttribute('data-label', d.name);
    var img = document.createElement('img');
    img.addEventListener('error', function () { box.classList.add('img-missing'); });
    img.addEventListener('load', function () { if (img.naturalWidth > 0) box.classList.remove('img-missing'); });
    var extra = n > 1 && d.gallery && d.gallery[n - 2];
    img.alt = extra ? extra.alt : alt || (d.name + ', Sierra Leone');
    img.loading = eager ? 'eager' : 'lazy';
    img.src = 'images/destinations/' + (extra ? extra.src : (n === 1 && d.photo || d.id) + suffix + '.jpg');
    if (extra && extra.zoom) { // close-up view of an existing photo
      img.style.objectPosition = img.style.transformOrigin = extra.pos;
      img.style.transform = 'scale(' + extra.zoom + ')';
      box.style.overflow = 'hidden';
    }
    box.appendChild(img);
    return box;
  }
  function detailUrl(d) { return 'destination-details.html?id=' + encodeURIComponent(d.id); }

  function card(d) {
    var a = el('article', 'destination-card');
    a.appendChild(photo(d, 1));
    var body = el('div', 'destination-card-body');
    body.appendChild(el('span', 'card-cat', d.categories[0] + ' \u00b7 ' + d.region));
    body.appendChild(el('h3', 'card-title', d.name));
    body.appendChild(el('p', 'card-text', d.short));
    var tags = el('ul', 'tag-list');
    d.categories.forEach(function (c) { tags.appendChild(el('li', 'tag', c)); });
    body.appendChild(tags);
    var link = el('a', 'btn btn-outline', 'View Details');
    link.href = detailUrl(d);
    link.setAttribute('aria-label', 'View details for ' + d.name);
    body.appendChild(link);
    a.appendChild(body);
    return a;
  }

  /* ---------------- Destinations list ---------------- */
  function initList() {
    var grid = document.getElementById('dest-results');
    if (!grid) return;
    var search = document.getElementById('dest-search');
    var chips = document.getElementById('dest-filters');
    var count = document.getElementById('dest-count');
    var empty = document.getElementById('dest-empty');
    var resetBtn = document.getElementById('dest-reset');
    var state = { q: '', cat: 'All' };

    ['All'].concat(CATS).forEach(function (c) {
      var b = el('button', 'chip', c);
      b.type = 'button';
      b.setAttribute('data-cat', c);
      b.setAttribute('aria-pressed', c === 'All' ? 'true' : 'false');
      b.addEventListener('click', function () { state.cat = c; render(); });
      chips.appendChild(b);
    });

    function matches(d) {
      if (state.cat !== 'All' && d.categories.indexOf(state.cat) === -1) return false;
      var q = state.q.trim().toLowerCase();
      if (!q) return true;
      var hay = [d.name, d.region, d.short, d.categories.join(' '), d.attractions.join(' '), d.activities.join(' ')].join(' ').toLowerCase();
      return q.split(/\s+/).every(function (w) { return hay.indexOf(w) !== -1; });
    }

    function render() {
      var list = DATA.filter(matches);
      grid.textContent = '';
      list.forEach(function (d) { grid.appendChild(card(d)); });
      Array.prototype.forEach.call(chips.children, function (b) {
        b.setAttribute('aria-pressed', String(b.getAttribute('data-cat') === state.cat));
      });
      count.textContent = 'Showing ' + list.length + ' of ' + DATA.length + ' destinations';
      empty.hidden = list.length > 0;
    }

    search.addEventListener('input', function () { state.q = search.value; render(); });
    search.closest('form').addEventListener('submit', function (e) { e.preventDefault(); });
    resetBtn.addEventListener('click', function () {
      state.q = ''; state.cat = 'All'; search.value = ''; render(); search.focus();
    });

    // allow links like destinations.html?category=Wildlife
    var qc = new URLSearchParams(location.search).get('category');
    if (qc && CATS.indexOf(qc) !== -1) state.cat = qc;
    // search terms sent from the homepage search bar
    var qs = new URLSearchParams(location.search).get('q');
    if (qs) { search.value = qs; state.q = qs; }
    render();
  }

  /* ---------------- Destination details ---------------- */
  function listBlock(title, items) {
    var s = el('section', 'detail-block');
    s.appendChild(el('h2', null, title));
    var ul = el('ul', 'checklist');
    items.forEach(function (t) { ul.appendChild(el('li', null, t)); });
    s.appendChild(ul);
    return s;
  }

  function notFound(root) {
    document.title = 'Destination not found | Visit Salone';
    root.textContent = '';
    var box = el('section', 'container not-found');
    box.appendChild(el('h1', null, 'We couldn\u2019t find that destination'));
    box.appendChild(el('p', null, 'The link may be incorrect or the destination may have been removed. Choose one of our destinations instead.'));
    var a = el('a', 'btn', 'Browse Destinations');
    a.href = 'destinations.html';
    box.appendChild(a);
    root.appendChild(box);
  }

  function initDetails() {
    var root = document.getElementById('destination-detail');
    if (!root) return;
    var id = new URLSearchParams(location.search).get('id');
    var d = id ? byId(id) : null;
    if (!d) { notFound(root); return; }

    document.title = d.name + ' | Visit Salone';
    var meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute('content', d.short);
    root.textContent = '';

    // Hero
    var hero = el('section', 'detail-hero');
    var heroBox = photo(d, 1, d.name + ', Sierra Leone', true);
    hero.appendChild(heroBox);
    var overlay = el('div', 'detail-hero-text');
    var wrap = el('div', 'container');
    var crumbs = el('nav', 'breadcrumb');
    crumbs.setAttribute('aria-label', 'Breadcrumb');
    [['Home', 'index.html'], ['Destinations', 'destinations.html']].forEach(function (c) {
      var a = el('a', null, c[0]); a.href = c[1];
      crumbs.appendChild(a); crumbs.appendChild(el('span', null, ' / '));
    });
    crumbs.appendChild(el('span', null, d.name));
    wrap.appendChild(crumbs);
    wrap.appendChild(el('h1', null, d.name));
    wrap.appendChild(el('p', 'detail-location', d.region + ', Sierra Leone'));
    var tags = el('ul', 'tag-list tag-light');
    d.categories.forEach(function (c) { tags.appendChild(el('li', 'tag', c)); });
    wrap.appendChild(tags);
    overlay.appendChild(wrap);
    hero.appendChild(overlay);
    root.appendChild(hero);

    // Body
    var body = el('div', 'container detail-layout');
    var main = el('div', 'detail-main');
    var intro = el('section', 'detail-block');
    intro.appendChild(el('p', 'lead', d.intro));
    d.description.forEach(function (p) { intro.appendChild(el('p', null, p)); });
    main.appendChild(intro);
    main.appendChild(listBlock('Attractions', d.attractions));
    main.appendChild(listBlock('Activities', d.activities));

    var gal = el('section', 'detail-block');
    gal.appendChild(el('h2', null, 'Photo Gallery'));
    var g = el('div', 'detail-gallery');
    for (var n = 2; n <= 4; n++) g.appendChild(photo(d, n, d.name + ' photo ' + (n - 1)));
    gal.appendChild(g);
    main.appendChild(gal);
    body.appendChild(main);

    // Sidebar: travel info + actions
    var side = el('aside', 'detail-side');
    var trav = el('div', 'side-card');
    trav.appendChild(el('h2', null, 'Travel Information'));
    var dl = el('dl', 'travel-info');
    [['Location', d.travel.location], ['Getting there', d.travel.getting], ['Best time to visit', d.travel.best], ['Tips', d.travel.tips]].forEach(function (r) {
      dl.appendChild(el('dt', null, r[0]));
      dl.appendChild(el('dd', null, r[1]));
    });
    trav.appendChild(dl);
    side.appendChild(trav);

    var act = el('div', 'side-card side-cta');
    act.appendChild(el('h2', null, 'Plan your visit'));
    act.appendChild(el('p', null, 'Tell us when you would like to go and we will help you plan it.'));
    var plan = el('a', 'btn btn-gold', 'Plan Your Visit');
    plan.href = 'contact.html?destination=' + encodeURIComponent(d.id) + '#booking';
    var enq = el('a', 'btn btn-outline-light', 'Tour Enquiry');
    enq.href = 'contact.html?destination=' + encodeURIComponent(d.id) + '#enquiry';
    act.appendChild(plan); act.appendChild(enq);
    side.appendChild(act);
    body.appendChild(side);
    root.appendChild(body);

    // Related
    var rel = DATA.filter(function (o) { return o.id !== d.id; }).map(function (o) {
      var shared = o.categories.filter(function (c) { return d.categories.indexOf(c) !== -1; }).length;
      return { o: o, s: shared };
    }).sort(function (a, b) { return b.s - a.s; }).slice(0, 3);
    var relSec = el('section', 'section section-alt');
    var relWrap = el('div', 'container');
    relWrap.appendChild(el('h2', null, 'Related Destinations'));
    var rg = el('div', 'card-grid grid-3');
    rel.forEach(function (r) { rg.appendChild(card(r.o)); });
    relWrap.appendChild(rg);
    relSec.appendChild(relWrap);
    root.appendChild(relSec);
  }

  document.addEventListener('DOMContentLoaded', function () { initList(); initDetails(); });
})();

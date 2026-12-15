/* Visit Salone — Gallery: category filter + accessible lightbox.
   PHOTOS: save files in images/gallery/ using the file names below.
   Captions describe the SUBJECT each photo is meant to show, so please
   keep each photo matched to its caption (or edit the caption here). */
(function () {
  'use strict';
  var CATEGORIES = ['Beaches', 'Islands', 'Wildlife', 'Mountains & Landscapes', 'Historical Landmarks', 'Culture', 'Local Experiences'];
  var ITEMS = [
    { cat: 'Beaches', file: 'lumley-beach-freetown.jpeg', caption: 'Lumley Beach, Freetown', description: 'One of Freetown’s best-known coastal spots, Lumley Beach is a lively place to enjoy the Atlantic shoreline, take a relaxing walk, watch the sunset and experience the city’s beachside atmosphere. Visitors can also explore nearby restaurants and cafés.' },
    { cat: 'Beaches', file: '../destinations/bureh-beach.jpg', caption: 'Bureh Beach', description: 'Bureh Beach is known for its wide sandy shoreline and surf-friendly waves. It is a rewarding place to relax by the ocean, learn or watch surfing, enjoy the coastal scenery and spend time in a quieter beach setting.' },
    { cat: 'Islands', file: '../destinations/turtle-islands.jpg', caption: 'Turtle Islands', description: 'The Turtle Islands offer a remote island experience surrounded by clear water and natural coastal scenery. A visit can be an opportunity to enjoy boat travel, discover island life, swim where conditions are safe and appreciate the quiet marine environment.' },
    { cat: 'Islands', file: '../destinations/banana-islands.jpg', caption: 'Banana Islands', description: 'The Banana Islands are celebrated for their tropical scenery, beaches and historic coastal communities. Visitors can explore the islands by boat, enjoy snorkelling and swimming where conditions permit, and learn about the area’s history and local way of life.' },
    { cat: 'Wildlife', file: '../destinations/tacugama-chimpanzee-sanctuary.jpg', caption: 'Tacugama Chimpanzee Sanctuary', description: 'Located in the forested hills near Freetown, Tacugama is a sanctuary dedicated to rescuing and caring for chimpanzees. A guided visit helps guests learn about chimpanzee behaviour, forest habitats and the importance of wildlife conservation.' },
    { cat: 'Wildlife', file: 'tiwai-island-wildlife.jpg', caption: 'Tiwai Island wildlife', description: 'Tiwai Island is a community-based wildlife sanctuary known for its rich rainforest biodiversity. Visitors can join guided nature walks and learn about the island’s primates, birds, forest plants and conservation work.' },
    { cat: 'Mountains & Landscapes', file: '../destinations/kamberi-hills.jpg', caption: 'Kamberi Hills', description: 'Kamberi Hills showcase Sierra Leone’s open highland scenery, rolling slopes and broad views across the landscape. It is a destination for appreciating nature, photography and peaceful outdoor exploration.' },
    { cat: 'Mountains & Landscapes', file: 'freetown-peninsula-hills.jpeg', caption: 'Freetown Peninsula hills', description: 'The hills of the Freetown Peninsula combine green mountain scenery with views towards the city and Atlantic coast. Exploring the area offers opportunities for hiking, photography and discovering the peninsula’s natural environment.' },
    { cat: 'Historical Landmarks', file: '../destinations/bonthe.jpg', caption: 'Bonthe old town', description: 'Bonthe is a historic coastal town on Sherbro Island, with a distinctive waterfront setting and traces of its past as an important trading centre. Visitors can experience its architecture, local community life and island atmosphere.' },
    { cat: 'Historical Landmarks', file: 'bunce-island.jpeg', caption: 'Bunce Island', description: 'Bunce Island is an important heritage site connected to the transatlantic slave trade. A guided visit provides an opportunity to learn about this painful history, remember the people affected and understand Sierra Leone’s place in the wider story.' },
    { cat: 'Culture', file: 'local-market-life.jpeg', caption: 'Local market life', description: 'Local markets offer a close look at everyday life in Sierra Leone. Visitors can discover fresh produce, regional ingredients, handmade goods and the energy of trading, while engaging respectfully with local vendors.' },
    { cat: 'Culture', file: 'music-and-dance.jpeg', caption: 'Music and dance', description: 'Music and dance are vibrant parts of Sierra Leonean cultural expression. Visitors may encounter traditional rhythms, community performances and contemporary sounds that share stories, celebrate occasions and bring people together.' },
    { cat: 'Local Experiences', file: 'boat-trip-along-the-coast.jpeg', caption: 'Boat trip along the coast', description: 'A coastal boat trip reveals Sierra Leone from the water, with views of beaches, fishing communities and offshore islands. Choose a reputable local operator, follow safety guidance and enjoy the scenery at a relaxed pace.' },
    { cat: 'Local Experiences', file: 'fresh-seafood-by-the-shore.jpeg', caption: 'Fresh seafood by the shore', description: 'Enjoying freshly prepared seafood by the coast is a memorable way to experience Sierra Leone’s food culture. Visitors can sample local flavours, support coastal businesses and take in the ocean atmosphere.' }
  ];

  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; }
  function qs(s, c) { return (c || document).querySelector(s); }
  function qsa(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }

  function init() {
    var grid = qs('#gallery-grid');
    if (!grid) return;
    var chips = qs('#gallery-filters'), count = qs('#gallery-count');
    var lb = qs('#lightbox'), lbBox = qs('.lb-image', lb), lbImg = qs('.lb-image img', lb);
    var lbCap = qs('#lb-caption'), lbCat = qs('#lb-category'), lbDesc = qs('#lb-description'), lbCount = qs('#lb-count');
    var btnClose = qs('.lb-close', lb), btnPrev = qs('.lb-prev', lb), btnNext = qs('.lb-next', lb);
    var state = { cat: 'All', list: [], index: 0, opener: null };

    function altFor(it) { return it.caption + ', Sierra Leone (' + it.cat + ')'; }

    /* ----- filters ----- */
    ['All'].concat(CATEGORIES).forEach(function (c) {
      var b = el('button', 'chip', c);
      b.type = 'button'; b.setAttribute('data-cat', c);
      b.setAttribute('aria-pressed', String(c === 'All'));
      b.addEventListener('click', function () { state.cat = c; render(); });
      chips.appendChild(b);
    });

    function render() {
      state.list = ITEMS.filter(function (it) { return state.cat === 'All' || it.cat === state.cat; });
      grid.textContent = '';
      state.list.forEach(function (it, i) {
        var li = el('li', 'gallery-item');
        var btn = el('button', 'gallery-tile');
        btn.type = 'button';
        btn.setAttribute('aria-label', 'Open image: ' + it.caption + ', ' + it.cat);
        btn.setAttribute('aria-haspopup', 'dialog');
        var box = el('div', 'image-container');
        box.setAttribute('data-label', it.caption);
        var img = document.createElement('img');
        img.addEventListener('error', function () { box.classList.add('img-missing'); });
        img.addEventListener('load', function () { if (img.naturalWidth > 0) box.classList.remove('img-missing'); });
        img.alt = ''; // decorative: the button already carries the label
        img.loading = 'lazy';
        img.src = 'images/gallery/' + it.file;
        box.appendChild(img);
        btn.appendChild(box);
        var cap = el('span', 'gallery-caption');
        cap.appendChild(el('strong', null, it.caption));
        cap.appendChild(el('small', null, it.cat));
        btn.appendChild(cap);
        btn.addEventListener('click', function () { open(i, btn); });
        li.appendChild(btn);
        grid.appendChild(li);
      });
      qsa('.chip', chips).forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-cat') === state.cat)); });
      count.textContent = 'Showing ' + state.list.length + ' photo' + (state.list.length === 1 ? '' : 's') + (state.cat === 'All' ? '' : ' in ' + state.cat);
    }

    /* ----- lightbox ----- */
    function show(i) {
      var n = state.list.length;
      state.index = (i + n) % n;
      var it = state.list[state.index];
      lbBox.classList.remove('img-missing');
      lbBox.setAttribute('data-label', it.caption);
      lbImg.alt = altFor(it);
      lbImg.src = 'images/gallery/' + it.file;
      lbCap.textContent = it.caption;
      lbCat.textContent = it.cat;
      lbDesc.textContent = it.description;
      lbCount.textContent = (state.index + 1) + ' of ' + n;
      var many = n > 1;
      btnPrev.hidden = !many; btnNext.hidden = !many;
    }
    function open(i, opener) {
      state.opener = opener;
      show(i);
      lb.hidden = false;
      document.body.classList.add('modal-open');
      btnClose.focus();
    }
    function close() {
      if (lb.hidden) return;
      lb.hidden = true;
      document.body.classList.remove('modal-open');
      lbImg.removeAttribute('src');
      if (state.opener && document.body.contains(state.opener)) state.opener.focus();
    }
    lbImg.addEventListener('error', function () { lbBox.classList.add('img-missing'); });
    lbImg.addEventListener('load', function () { if (lbImg.naturalWidth > 0) lbBox.classList.remove('img-missing'); });
    btnClose.addEventListener('click', close);
    btnPrev.addEventListener('click', function () { show(state.index - 1); });
    btnNext.addEventListener('click', function () { show(state.index + 1); });
    lb.addEventListener('click', function (e) { if (e.target === lb || e.target.classList.contains('lb-stage')) close(); });

    document.addEventListener('keydown', function (e) {
      if (lb.hidden) return;
      if (e.key === 'Escape') { close(); }
      else if (e.key === 'ArrowLeft') { show(state.index - 1); }
      else if (e.key === 'ArrowRight') { show(state.index + 1); }
      else if (e.key === 'Tab') {
        var f = qsa('button', lb).filter(function (b) { return !b.hidden; });
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });

    // touch swipe
    var x0 = null;
    lb.addEventListener('touchstart', function (e) { x0 = e.changedTouches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 50) show(state.index + (dx < 0 ? 1 : -1));
    }, { passive: true });

    var qc = new URLSearchParams(location.search).get('category');
    if (qc && CATEGORIES.indexOf(qc) !== -1) state.cat = qc;
    render();
  }
  document.addEventListener('DOMContentLoaded', init);
})();

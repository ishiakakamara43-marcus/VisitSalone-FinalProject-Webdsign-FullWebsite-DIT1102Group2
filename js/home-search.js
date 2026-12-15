/* Homepage destination search: searches the site's existing destination catalogue. */
(function () {
  'use strict';
  var form = document.getElementById('hero-search-form');
  var input = document.getElementById('hero-q');
  var panel = document.getElementById('hero-search-results');
  var status = document.getElementById('hero-search-status');
  var list = document.getElementById('hero-search-result-list');
  if (!form || !input || !panel || !status || !list) return;

  function normalize(value) {
    return String(value || '').toLocaleLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  }
  function destinationMatches(destination, query) {
    var searchable = [destination.name, destination.region, destination.short, destination.intro]
      .concat(destination.categories || [], destination.attractions || [], destination.activities || []);
    var haystack = normalize(searchable.join(' '));
    var terms = normalize(query).split(/\s+/).filter(Boolean);
    return terms.length > 0 && terms.every(function (term) { return haystack.indexOf(term) !== -1; });
  }
  function clearResults() {
    while (list.firstChild) list.removeChild(list.firstChild);
  }
  function renderResults(query) {
    var data = Array.isArray(window.VS_DESTINATIONS) ? window.VS_DESTINATIONS : [];
    var matches = data.filter(function (destination) { return destinationMatches(destination, query); });
    clearResults();
    panel.hidden = false;

    if (!matches.length) {
      status.textContent = 'Place not found. Please try another destination.';
      status.className = 'hero-search-status is-empty';
      return;
    }

    status.textContent = matches.length === 1 ? '1 destination found' : matches.length + ' destinations found';
    status.className = 'hero-search-status is-found';
    matches.slice(0, 6).forEach(function (destination) {
      var link = document.createElement('a');
      link.className = 'hero-search-result';
      link.href = 'destination-details.html?id=' + encodeURIComponent(destination.id);

      var image = document.createElement('img');
      image.className = 'hero-search-result-image';
      image.src = 'images/destinations/' + (destination.photo || destination.id) + '.jpg';
      image.alt = '';
      image.loading = 'lazy';
      image.addEventListener('error', function () { image.classList.add('is-missing'); image.removeAttribute('src'); });

      var copy = document.createElement('span');
      copy.className = 'hero-search-result-copy';
      var name = document.createElement('strong');
      name.textContent = destination.name;
      var description = document.createElement('small');
      description.textContent = (destination.region ? destination.region + ' · ' : '') + (destination.short || 'Explore this destination.');
      copy.appendChild(name);
      copy.appendChild(description);
      var arrow = document.createElement('span');
      arrow.className = 'hero-search-result-arrow';
      arrow.setAttribute('aria-hidden', 'true');
      arrow.textContent = '›';
      link.appendChild(image);
      link.appendChild(copy);
      link.appendChild(arrow);
      list.appendChild(link);
    });
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var query = input.value.trim();
    if (!query) {
      panel.hidden = false;
      clearResults();
      status.textContent = 'Please enter a place to search.';
      status.className = 'hero-search-status is-empty';
      input.focus();
      return;
    }
    renderResults(query);
  });

  input.addEventListener('input', function () {
    if (!input.value.trim()) {
      panel.hidden = true;
      clearResults();
      status.textContent = '';
    }
  });
})();

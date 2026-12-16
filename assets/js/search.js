/*
 * jk-theme : recherche dans le cours (pied de page)
 *
 * JavaScript natif, sans dépendance. Chargé dans _includes/script.html
 *
 * - L'index (assets/search.json, généré par Jekyll) n'est téléchargé
 *   qu'au premier usage du champ de recherche.
 * - Une entrée par section de page : un résultat mène à l'intertitre.
 * - Recherche sans tenir compte des majuscules ni des accents ;
 *   tous les mots saisis doivent être présents.
 * - Entrée ouvre le premier résultat ; Échap vide le champ.
 */

(function () {

  var form = document.querySelector('.footer-search-form');
  if (!form || !window.fetch) return;

  var input = form.querySelector('input[type="search"]');
  var status = form.querySelector('.footer-search-status');
  var list = form.querySelector('.footer-search-results');
  var words = (form.getAttribute('data-results') || '').split('|');
  var MAX_RESULTS = 10;
  var EXCERPT = 80; // caractères de contexte avant et après le mot trouvé

  form.closest('.footer-search').hidden = false;

  var entries = null;   // index, une fois chargé
  var loading = null;   // promesse du chargement

  // Minuscules, sans accents (é → e), pour comparer
  function fold(text) {
    return text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  }

  function loadIndex() {
    if (!loading) {
      status.textContent = form.getAttribute('data-loading');
      loading = fetch(form.getAttribute('data-index'))
        .then(function (response) {
          if (!response.ok) throw new Error(response.status);
          return response.json();
        })
        .then(function (data) {
          entries = data.map(function (entry) {
            // Forme NFC : le texte « plié » garde les mêmes positions
            entry.title = entry.title.normalize('NFC');
            entry.heading = entry.heading.normalize('NFC');
            entry.text = entry.text.normalize('NFC');
            entry.foldedTitle = fold(entry.title);
            entry.foldedHeading = fold(entry.heading);
            entry.foldedText = fold(entry.text);
            return entry;
          });
          status.textContent = '';
        })
        .catch(function () {
          status.textContent = form.getAttribute('data-error');
          loading = null; // nouvel essai au prochain usage
        });
    }
    return loading;
  }


  // Recherche
  // *********

  function search(query) {
    var terms = fold(query).split(/\s+/).filter(Boolean);
    var results = [];
    entries.forEach(function (entry) {
      var score = 0;
      var all = terms.every(function (term) {
        var inTitle = entry.foldedTitle.indexOf(term) !== -1;
        var inHeading = entry.foldedHeading.indexOf(term) !== -1;
        var inText = entry.foldedText.indexOf(term) !== -1;
        if (inTitle) score += 10;
        if (inHeading) score += 6;
        if (inText) score += 1 + Math.min(4, entry.foldedText.split(term).length - 2);
        return inTitle || inHeading || inText;
      });
      if (all) results.push({ entry: entry, score: score });
    });
    results.sort(function (a, b) { return b.score - a.score; });
    return { terms: terms, results: results };
  }

  // Texte avec les mots trouvés dans des <mark> (construit en DOM,
  // sans innerHTML : le texte de l'index n'est jamais interprété)
  function highlight(parent, text, terms) {
    var folded = fold(text);
    var pos = 0;
    while (pos < text.length) {
      var next = -1, length = 0;
      terms.forEach(function (term) {
        var i = folded.indexOf(term, pos);
        if (i !== -1 && (next === -1 || i < next)) { next = i; length = term.length; }
      });
      if (next === -1) break;
      parent.appendChild(document.createTextNode(text.slice(pos, next)));
      var mark = document.createElement('mark');
      mark.textContent = text.slice(next, next + length);
      parent.appendChild(mark);
      pos = next + length;
    }
    parent.appendChild(document.createTextNode(text.slice(pos)));
  }

  // Extrait du texte autour du premier mot trouvé
  function excerpt(entry, terms) {
    var text = entry.text;
    var first = -1;
    terms.forEach(function (term) {
      var i = entry.foldedText.indexOf(term);
      if (i !== -1 && (first === -1 || i < first)) first = i;
    });
    if (first === -1) first = 0;
    var start = Math.max(0, first - EXCERPT);
    var end = Math.min(text.length, first + EXCERPT * 2);
    // Couper à une espace, pas au milieu d'un mot
    if (start > 0) start = text.indexOf(' ', start) + 1;
    if (end < text.length) end = Math.max(text.lastIndexOf(' ', end), first + 1);
    return (start > 0 ? '… ' : '') + text.slice(start, end) + (end < text.length ? ' …' : '');
  }

  function render(query) {
    list.textContent = '';
    if (query.trim().length < 2) {
      status.textContent = query.trim() ? form.getAttribute('data-hint') : '';
      return;
    }
    var found = search(query);
    var count = found.results.length;
    status.textContent = count
      ? count + ' ' + (count > 1 ? words[0] : words[1])
      : words[2].replace('%s', query.trim());

    found.results.slice(0, MAX_RESULTS).forEach(function (result) {
      var entry = result.entry;
      var item = document.createElement('li');
      var link = document.createElement('a');
      link.href = entry.url + (entry.anchor ? '#' + encodeURIComponent(entry.anchor) : '');

      var title = document.createElement('span');
      title.className = 'footer-search-title';
      highlight(title, entry.title, found.terms);
      if (entry.heading) {
        var separator = document.createElement('span');
        separator.className = 'footer-search-separator';
        separator.setAttribute('aria-hidden', 'true');
        separator.textContent = ' › ';
        title.appendChild(separator);
        var heading = document.createElement('span');
        highlight(heading, entry.heading, found.terms);
        title.appendChild(heading);
      }
      link.appendChild(title);

      var text = document.createElement('span');
      text.className = 'footer-search-excerpt';
      highlight(text, excerpt(entry, found.terms), found.terms);
      link.appendChild(text);

      item.appendChild(link);
      list.appendChild(item);
    });
  }


  // Événements
  // **********

  var timer = null;
  input.addEventListener('focus', loadIndex);
  input.addEventListener('input', function () {
    clearTimeout(timer);
    timer = setTimeout(function () {
      loadIndex().then(function () {
        if (entries) render(input.value);
      });
    }, 150);
  });

  // Entrée : ouvrir le premier résultat
  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var first = list.querySelector('a');
    if (first) window.location.href = first.href;
  });

  input.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && input.value) {
      event.preventDefault();
      input.value = '';
      render('');
    }
  });

})();

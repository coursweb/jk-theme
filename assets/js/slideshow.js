/*
 * jk-theme : mode présentation (slideshow)
 * Transforme le contenu de la page en présentation Reveal.js.
 * JavaScript natif, sans dépendance. Chargé dans _includes/script.html
 */

(function () {

  var REVEAL = 'https://cdnjs.cloudflare.com/ajax/libs/reveal.js/4.1.0/';

  var trigger = document.getElementById('slideshow');
  if (!trigger) return;

  function addStylesheet(href) {
    var link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = href;
    document.head.appendChild(link);
  }

  function removeAll(selector) {
    document.querySelectorAll(selector).forEach(function (el) { el.remove(); });
  }

  function wrap(el, tagName) {
    var wrapper = document.createElement(tagName);
    el.parentNode.insertBefore(wrapper, el);
    wrapper.appendChild(el);
  }

  // Remplace un élément par un autre de type tagName,
  // en gardant ses attributs et son contenu.
  function renameTag(el, tagName) {
    var replacement = document.createElement(tagName);
    Array.prototype.forEach.call(el.attributes, function (attr) {
      replacement.setAttribute(attr.name, attr.value);
    });
    while (el.firstChild) replacement.appendChild(el.firstChild);
    el.parentNode.replaceChild(replacement, el);
  }

  trigger.addEventListener('click', function (event) {
    event.preventDefault();

    document.documentElement.classList.add('is-slideshow');

    // Remplacer les feuilles de style du site par celles de Reveal
    removeAll('link[rel=stylesheet]');
    addStylesheet(REVEAL + 'reveal.min.css');
    addStylesheet(REVEAL + 'theme/solarized.min.css');
    addStylesheet(REVEAL + 'plugin/highlight/zenburn.min.css');

    var content = document.getElementById('post-content');

    // Le titre de la page devient la première diapositive
    var title = document.querySelector('h1.post-title');
    if (title) content.insertBefore(title.cloneNode(true), content.firstChild);

    // Retirer tout ce qui n'est pas le contenu
    removeAll('.site-header, .secondary-menu, .site-footer, .post-header, #post-footer');
    removeAll('#post-content > hr');

    // Chaque bloc de premier niveau devient une diapositive
    content.querySelectorAll(
      ':scope > div, :scope > p, :scope > figure, :scope > blockquote, ' +
      ':scope > h1, :scope > h2, :scope > h3, :scope > h4, :scope > h5, ' +
      ':scope > iframe, :scope > table, :scope > pre'
    ).forEach(function (el) { wrap(el, 'section'); });

    // Listes : chaque élément devient une diapositive verticale
    content.querySelectorAll(':scope > ul > li, :scope > ol > li')
      .forEach(function (li) { renameTag(li, 'section'); });
    content.querySelectorAll(':scope > ul, :scope > ol')
      .forEach(function (list) { renameTag(list, 'section'); });

    // Charger Reveal puis démarrer la présentation
    var script = document.createElement('script');
    script.src = REVEAL + 'reveal.min.js';
    script.onload = function () {
      Reveal.initialize({
        width: '90%',
        height: '100%',
        margin: 0.2,
        minScale: 0.5,
        maxScale: 1,
        backgroundTransition: 'zoom'
      });
      document.querySelectorAll('.reveal.center').forEach(function (el) {
        el.style.height = '95vh';
      });
    };
    document.head.appendChild(script);
  });

})();

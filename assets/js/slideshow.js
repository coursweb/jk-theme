/*
 * jk-theme : mode présentation (slideshow)
 *
 * Transforme le contenu de la page en présentation Reveal.js.
 * JavaScript natif, sans dépendance. Chargé dans _includes/script.html
 *
 * Fonctionnement :
 * - la présentation est construite dans un conteneur séparé, à partir
 *   d'une copie du contenu : la page elle-même n'est pas modifiée ;
 * - la feuille de style du site est désactivée (pas supprimée) ;
 * - on quitte avec le bouton « Quitter » ou la touche Échap :
 *   la page revient telle quelle, à la même position.
 */

(function () {

  var REVEAL = 'https://cdn.jsdelivr.net/npm/reveal.js@6.0.2/dist/';
  var REVEAL_THEME = 'solarized';

  var trigger = document.getElementById('slideshow');
  var source = document.getElementById('post-content');
  if (!trigger || !source) return;

  var isEnglish = (document.documentElement.lang || '').indexOf('en') === 0;
  var labels = {
    exit: isEnglish ? 'Exit' : 'Quitter',
    exitHint: isEnglish ? 'Exit the slideshow (Esc)' : 'Quitter la présentation (Échap)'
  };

  var state = null; // présentation en cours


  // Chargement des ressources (une seule fois)
  // ******************************************

  var loaded = {};

  function loadStylesheet(href) {
    if (!loaded[href]) {
      loaded[href] = new Promise(function (resolve, reject) {
        var link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = href;
        link.setAttribute('data-slideshow', '');
        link.onload = function () { resolve(link); };
        link.onerror = reject;
        document.head.appendChild(link);
      });
    }
    return loaded[href];
  }

  function loadScript(src) {
    if (!loaded[src]) {
      loaded[src] = new Promise(function (resolve, reject) {
        var script = document.createElement('script');
        script.src = src;
        script.onload = resolve;
        script.onerror = reject;
        document.head.appendChild(script);
      });
    }
    return loaded[src];
  }

  // Les feuilles de style de Reveal ne sont actives que pendant la présentation.
  function setSlideshowStyles(enabled) {
    document.querySelectorAll('link[data-slideshow]').forEach(function (link) {
      link.disabled = !enabled;
    });
  }

  function setThemeStyles(enabled) {
    var theme = document.getElementById('jk-theme-css');
    if (theme) theme.disabled = !enabled;
  }


  // Construction des diapositives
  // *****************************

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

  function buildSlides() {
    var slides = document.createElement('div');
    slides.className = 'slides';

    // Le titre de la page devient la première diapositive
    var title = document.querySelector('h1.post-title');
    if (title) slides.appendChild(title.cloneNode(true));

    Array.prototype.forEach.call(source.childNodes, function (node) {
      slides.appendChild(node.cloneNode(true));
    });

    // Pas d'id en double avec la page (masquée mais toujours présente)
    slides.querySelectorAll('[id]').forEach(function (el) { el.removeAttribute('id'); });
    // Pas d'ancres anchor-js dans les titres
    slides.querySelectorAll('.anchorjs-link').forEach(function (el) { el.remove(); });

    slides.querySelectorAll(':scope > hr').forEach(function (el) { el.remove(); });

    // Chaque bloc de premier niveau devient une diapositive
    slides.querySelectorAll(
      ':scope > div, :scope > p, :scope > figure, :scope > blockquote, ' +
      ':scope > h1, :scope > h2, :scope > h3, :scope > h4, :scope > h5, ' +
      ':scope > iframe, :scope > table, :scope > pre'
    ).forEach(function (el) { wrap(el, 'section'); });

    // Listes : chaque élément devient une diapositive verticale
    slides.querySelectorAll(':scope > ul > li, :scope > ol > li')
      .forEach(function (li) { renameTag(li, 'section'); });
    slides.querySelectorAll(':scope > ul, :scope > ol')
      .forEach(function (list) { renameTag(list, 'section'); });

    // Ce qui reste hors d'une section (espaces, commentaires) est retiré
    Array.prototype.slice.call(slides.childNodes).forEach(function (node) {
      if (node.nodeName !== 'SECTION') node.remove();
    });

    return slides;
  }


  // Démarrer / quitter
  // ******************

  function start() {
    if (state) return;
    state = { scrollY: window.scrollY };
    trigger.setAttribute('aria-busy', 'true');

    Promise.all([
      loadStylesheet(REVEAL + 'reveal.css'),
      loadStylesheet(REVEAL + 'theme/' + REVEAL_THEME + '.css'),
      loadStylesheet(trigger.getAttribute('data-slideshow-css')),
      loadScript(REVEAL + 'reveal.js')
    ]).then(function () {
      trigger.removeAttribute('aria-busy');
      setSlideshowStyles(true);
      setThemeStyles(false);
      document.documentElement.classList.add('is-slideshow');

      var container = document.createElement('div');
      container.className = 'reveal jk-slideshow';
      container.appendChild(buildSlides());

      var exitButton = document.createElement('button');
      exitButton.type = 'button';
      exitButton.className = 'jk-slideshow-exit';
      exitButton.textContent = labels.exit;
      exitButton.title = labels.exitHint;
      exitButton.addEventListener('click', stop);

      // Le bouton est dans le conteneur : le reste de <body> est masqué.
      container.appendChild(exitButton);
      document.body.appendChild(container);
      window.scrollTo(0, 0);

      var deck = new Reveal(container, {
        width: '90%',
        height: '100%',
        margin: 0.2,
        minScale: 0.5,
        maxScale: 1,
        backgroundTransition: 'zoom',
        hash: false,
        history: false,
        // Échap quitte la présentation (la vue d'ensemble reste sur la touche O)
        keyboard: { 27: stop }
      });

      state.deck = deck;
      state.container = container;

      return deck.initialize().then(function () {
        container.style.height = '95vh';
      });
    }).catch(function (error) {
      // En cas d'échec (hors ligne…), on revient à la page.
      console.error('Slideshow :', error);
      trigger.removeAttribute('aria-busy');
      stop();
    });
  }

  function stop() {
    if (!state) return;
    var current = state;
    state = null;

    if (current.deck) {
      try { current.deck.destroy(); } catch (e) { /* déjà détruite */ }
    }
    if (current.container) current.container.remove();

    document.documentElement.classList.remove('is-slideshow');
    setSlideshowStyles(false);
    setThemeStyles(true);

    window.scrollTo(0, current.scrollY || 0);
    trigger.focus({ preventScroll: true });
  }

  trigger.addEventListener('click', function (event) {
    event.preventDefault();
    start();
  });

})();

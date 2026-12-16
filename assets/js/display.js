/*
 * jk-theme : panneau « Affichage » (thème, police, taille du texte)
 *
 * JavaScript natif, sans dépendance. Chargé dans _includes/script.html
 *
 * - Le thème et la police sont des attributs sur <html> : data-theme,
 *   data-font (voir style.css, section « Variables »). Une valeur par
 *   défaut n'ajoute pas d'attribut : sans data-theme, le thème suit
 *   le réglage du système.
 * - La taille du texte est un facteur continu (0,85 à 1,5) donné à la
 *   variable CSS --font-scale, dans l'attribut style de <html>.
 * - Ils sont mémorisés dans localStorage, donc partagés entre les cours
 *   publiés sur le même domaine, et appliqués avant l'affichage par un
 *   petit script dans _includes/head.html.
 */

(function () {

  var KEY = 'jk-theme-display';
  var DEFAULTS = { theme: 'auto', font: 'sans', size: '1' };
  var ALLOWED = {
    theme: ['auto', 'light', 'sepia', 'dark'],
    font: ['sans', 'serif', 'legible', 'source']
  };
  var SIZE_MIN = 0.85;
  var SIZE_MAX = 1.5;
  var SIZE_KEY_STEP = 0.05; /* pas des flèches du clavier */
  /* Anciens réglages par paliers (0 à 4) */
  var OLD_SIZES = { '0': '0.88', '2': '1.13', '3': '1.25', '4': '1.38' };

  var root = document.documentElement;
  var dialog = document.getElementById('display-settings');
  var trigger = document.getElementById('display-settings-button');
  if (!dialog || !trigger) return;

  // Navigateur sans <dialog> : on retire le bouton
  if (typeof dialog.showModal !== 'function') {
    trigger.parentNode.hidden = true;
    return;
  }

  var form = dialog.querySelector('form');
  var sizeInput = form.elements.size;
  var sizeOutput = dialog.querySelector('.display-size-label output');
  var percentSign = /^fr/i.test(root.lang) ? '\u202f%' : '%';


  // Lecture, application, enregistrement
  // ************************************

  // Taille : nombre arrondi au centième, dans les limites, sinon '1'
  function cleanSize(value) {
    value = String(value);
    if (OLD_SIZES[value]) return OLD_SIZES[value];
    var number = Math.round(parseFloat(value) * 100) / 100;
    if (!(number >= SIZE_MIN && number <= SIZE_MAX)) return DEFAULTS.size;
    return String(number);
  }

  function read() {
    var stored = {};
    try { stored = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { /* valeur illisible */ }
    var settings = {};
    Object.keys(ALLOWED).forEach(function (key) {
      var value = String(stored[key]);
      settings[key] = ALLOWED[key].indexOf(value) !== -1 ? value : DEFAULTS[key];
    });
    settings.size = cleanSize(stored.size);
    return settings;
  }

  function apply(settings) {
    Object.keys(ALLOWED).forEach(function (key) {
      if (settings[key] === DEFAULTS[key]) {
        root.removeAttribute('data-' + key);
      } else {
        root.setAttribute('data-' + key, settings[key]);
      }
    });
    if (settings.size === DEFAULTS.size) {
      root.style.removeProperty('--font-scale');
      if (!root.getAttribute('style')) root.removeAttribute('style');
    } else {
      root.style.setProperty('--font-scale', settings.size);
    }
  }

  // Seules les valeurs différentes des valeurs par défaut sont gardées
  function save(settings) {
    var stored = {};
    Object.keys(DEFAULTS).forEach(function (key) {
      if (settings[key] !== DEFAULTS[key]) stored[key] = settings[key];
    });
    try {
      if (Object.keys(stored).length) {
        localStorage.setItem(KEY, JSON.stringify(stored));
      } else {
        localStorage.removeItem(KEY);
      }
    } catch (e) { /* stockage indisponible (navigation privée…) */ }
  }

  // « 110 % » : affiché à côté du libellé et lu par les lecteurs d'écran
  function updateSizeText() {
    var text = Math.round(Number(sizeInput.value) * 100) + percentSign;
    sizeInput.setAttribute('aria-valuetext', text);
    if (sizeOutput) sizeOutput.textContent = text;
  }

  function syncForm(settings) {
    form.elements.theme.value = settings.theme;
    form.elements.font.value = settings.font;
    sizeInput.value = settings.size;
    updateSizeText();
  }

  var settings = read();
  apply(settings);


  // Panneau
  // *******

  trigger.addEventListener('click', function () {
    syncForm(settings);
    dialog.showModal();
    trigger.setAttribute('aria-expanded', 'true');
    // Le focus va sur le thème choisi plutôt que sur « Fermer »
    var checked = form.querySelector('input[name="theme"]:checked');
    if (checked) checked.focus();
  });

  // Fermeture (Échap, bouton, clic à côté) : le focus revient sur « Aa »,
  // même si le bouton n'avait pas reçu le focus au clic (Safari).
  dialog.addEventListener('close', function () {
    trigger.setAttribute('aria-expanded', 'false');
    trigger.focus();
  });

  // Un clic en dehors du panneau le ferme
  dialog.addEventListener('click', function (event) {
    if (event.target === dialog) dialog.close();
  });

  // Chaque changement s'applique tout de suite
  form.addEventListener('input', function (event) {
    var name = event.target.name;
    if (!DEFAULTS.hasOwnProperty(name)) return;
    settings[name] = name === 'size' ? cleanSize(event.target.value) : event.target.value;
    apply(settings);
    save(settings);
    if (name === 'size') updateSizeText();
  });

  // Flèches du clavier : pas de 5 % (le curseur, réglé au centième pour
  // glisser en continu, n'avancerait sinon que de 1 % par touche)
  sizeInput.addEventListener('keydown', function (event) {
    var direction = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[event.key];
    if (!direction || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    var value = Math.round((Number(sizeInput.value) + direction * SIZE_KEY_STEP) / SIZE_KEY_STEP) * SIZE_KEY_STEP;
    sizeInput.value = Math.min(SIZE_MAX, Math.max(SIZE_MIN, value)).toFixed(2);
    sizeInput.dispatchEvent(new Event('input', { bubbles: true }));
  });

  form.querySelector('.display-reset').addEventListener('click', function () {
    settings = Object.assign({}, DEFAULTS);
    apply(settings);
    save(settings);
    syncForm(settings);
  });

  // Réglages modifiés dans un autre onglet
  window.addEventListener('storage', function (event) {
    if (event.key !== KEY && event.key !== null) return;
    settings = read();
    apply(settings);
    syncForm(settings);
  });

})();

/*
 * jk-theme : panneau « Affichage » (thème, police, taille du texte)
 *
 * JavaScript natif, sans dépendance. Chargé dans _includes/script.html
 *
 * - Les choix sont des attributs sur <html> : data-theme, data-font,
 *   data-size (voir style.css, section « Variables »). Une valeur par
 *   défaut n'ajoute pas d'attribut : sans data-theme, le thème suit
 *   le réglage du système.
 * - Ils sont mémorisés dans localStorage, donc partagés entre les cours
 *   publiés sur le même domaine, et appliqués avant l'affichage par un
 *   petit script dans _includes/head.html.
 */

(function () {

  var KEY = 'jk-theme-display';
  var DEFAULTS = { theme: 'auto', font: 'sans', size: '1' };
  var ALLOWED = {
    theme: ['auto', 'light', 'sepia', 'dark'],
    font: ['sans', 'serif', 'legible', 'source'],
    size: ['0', '1', '2', '3', '4']
  };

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
  var sizeLabels = (sizeInput.getAttribute('data-labels') || '').split('|');


  // Lecture, application, enregistrement
  // ************************************

  function read() {
    var stored = {};
    try { stored = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { /* valeur illisible */ }
    var settings = {};
    Object.keys(DEFAULTS).forEach(function (key) {
      var value = String(stored[key]);
      settings[key] = ALLOWED[key].indexOf(value) !== -1 ? value : DEFAULTS[key];
    });
    return settings;
  }

  function apply(settings) {
    Object.keys(DEFAULTS).forEach(function (key) {
      if (settings[key] === DEFAULTS[key]) {
        root.removeAttribute('data-' + key);
      } else {
        root.setAttribute('data-' + key, settings[key]);
      }
    });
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

  function updateSizeText() {
    var label = sizeLabels[Number(sizeInput.value)];
    if (label) sizeInput.setAttribute('aria-valuetext', label);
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
    settings[name] = event.target.value;
    apply(settings);
    save(settings);
    if (name === 'size') updateSizeText();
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

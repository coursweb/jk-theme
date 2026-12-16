/*
 * jk-theme : position dans la page
 *
 * JavaScript natif, sans dépendance. Chargé dans _includes/script.html
 *
 * - Grands écrans : sous la cartouche de la page en cours, dans le menu
 *   latéral, la liste des intertitres (h2, et h3 en sous-liste) de la
 *   page. Celui de la section qu'on lit est mis en évidence
 *   (aria-current="location").
 * - Tous les écrans : une fine barre de progression de la lecture en
 *   haut de la fenêtre (décorative, masquée aux lecteurs d'écran).
 */

(function () {

  var content = document.querySelector('.post-content');
  if (!content) return;

  var isEnglish = (document.documentElement.lang || '').indexOf('en') === 0;


  // Liste des sections dans le menu latéral
  // ***************************************

  var sectionLinks = [];
  var headings = Array.prototype.filter.call(content.querySelectorAll('h2, h3'), function (h) {
    return h.id;
  });
  var currentItem = document.querySelector('#secondary-menu a[aria-current="page"]');

  // Au moins une section, et pas sur la page d'accueil (menu en haut)
  if (currentItem && headings.length && !document.body.classList.contains('homepage')) {
    var list = document.createElement('ul');
    list.className = 'page-sections';
    list.setAttribute('aria-label', isEnglish ? 'Sections of this page' : 'Sections de la page');

    var lastH2Item = null; // élément de liste qui reçoit les h3 suivants

    headings.forEach(function (heading) {
      // Texte du titre, sans le lien d'ancre ajouté par anchor.js
      var copy = heading.cloneNode(true);
      Array.prototype.forEach.call(copy.querySelectorAll('.anchorjs-link'), function (a) {
        a.remove();
      });
      var link = document.createElement('a');
      link.href = '#' + heading.id;
      link.textContent = copy.textContent.trim();
      var item = document.createElement('li');
      item.appendChild(link);
      sectionLinks.push(link);

      if (heading.tagName === 'H3' && lastH2Item) {
        var sublist = lastH2Item.querySelector('ul');
        if (!sublist) {
          sublist = document.createElement('ul');
          lastH2Item.appendChild(sublist);
        }
        sublist.appendChild(item);
      } else {
        list.appendChild(item);
        if (heading.tagName === 'H2') lastH2Item = item;
      }
    });

    currentItem.parentNode.appendChild(list);
  }


  // Barre de progression
  // ********************

  var bar = document.createElement('div');
  bar.className = 'reading-progress';
  bar.setAttribute('aria-hidden', 'true');
  document.body.insertBefore(bar, document.body.firstChild);


  // Mise à jour au défilement
  // *************************

  var current = -1;

  function update() {
    var root = document.documentElement;
    var scrollable = root.scrollHeight - window.innerHeight;
    var progress = scrollable > 0 ? Math.min(1, Math.max(0, window.scrollY / scrollable)) : 0;
    bar.style.setProperty('--progress', progress);
    bar.hidden = scrollable <= 0;

    if (!sectionLinks.length) return;

    // Section en cours : le dernier h2 ou h3 passé au-dessus du premier quart
    // de la fenêtre ; tout en bas de la page, la dernière section.
    var index = -1;
    var line = window.innerHeight * 0.25;
    headings.forEach(function (heading, i) {
      if (heading.getBoundingClientRect().top <= line) index = i;
    });
    if (scrollable > 0 && window.scrollY >= scrollable - 2) index = headings.length - 1;

    if (index === current) return;
    if (current !== -1) sectionLinks[current].removeAttribute('aria-current');
    if (index !== -1) sectionLinks[index].setAttribute('aria-current', 'location');
    current = index;
  }

  // Une mise à jour par image affichée, au plus
  var pending = false;
  function schedule() {
    if (pending) return;
    pending = true;
    window.requestAnimationFrame(function () {
      pending = false;
      update();
    });
  }

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('load', schedule); // images chargées : hauteur finale
  update();

})();

/*
 * jk-theme : position dans la page
 *
 * JavaScript natif, sans dépendance. Chargé dans _includes/script.html
 *
 * - Grands écrans : sous la cartouche de la page en cours, dans le menu
 *   latéral, la liste des intertitres (h2) de la page. Celui de la
 *   section qu'on lit est mis en évidence (aria-current="location").
 */

(function () {

  var content = document.querySelector('.post-content');
  if (!content) return;

  var isEnglish = (document.documentElement.lang || '').indexOf('en') === 0;


  // Liste des sections dans le menu latéral
  // ***************************************

  var sectionLinks = [];
  var headings = Array.prototype.filter.call(content.querySelectorAll('h2'), function (h) {
    return h.id;
  });
  var currentItem = document.querySelector('#secondary-menu a[aria-current="page"]');

  // Au moins deux sections, et pas sur la page d'accueil (menu en haut)
  if (currentItem && headings.length > 1 && !document.body.classList.contains('homepage')) {
    var list = document.createElement('ul');
    list.className = 'page-sections';
    list.setAttribute('aria-label', isEnglish ? 'Sections of this page' : 'Sections de la page');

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
      list.appendChild(item);
      sectionLinks.push(link);
    });

    currentItem.parentNode.appendChild(list);
  }


  // Mise à jour au défilement
  // *************************

  var current = -1;

  function update() {
    var scrollable = document.documentElement.scrollHeight - window.innerHeight;

    // Section en cours : le dernier h2 passé au-dessus du premier quart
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

  if (!sectionLinks.length) return;

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('load', schedule); // images chargées : hauteur finale
  update();

})();

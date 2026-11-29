/*
 * jk-theme : améliorations du contenu des pages
 * JavaScript natif, sans dépendance.
 * Chargé dans _includes/script.html
 */

(function () {

  var lang = document.documentElement.lang || 'fr';
  var isEnglish = lang.indexOf('en') === 0;
  var labels = {
    newTab: isEnglish ? ' (new tab)' : ' (nouvel onglet)',
    zoom: isEnglish ? 'Enlarge image' : "Agrandir l'image",
    close: isEnglish ? 'Close' : 'Fermer'
  };

  var content = document.querySelector('.post-content');


  // Liens sortants dans un nouvel onglet
  // ************************************
  // Le texte masqué annonce le nouvel onglet aux lecteurs d'écran.
  // (S'exécute avant la création des liens d'agrandissement des images.)

  Array.prototype.forEach.call(document.links, function (a) {
    if (a.host !== location.host) {
      a.target = '_blank';
      a.rel = 'noopener';
      if (a.textContent.trim() !== '') {
        var hint = document.createElement('span');
        hint.className = 'visually-hidden';
        hint.textContent = labels.newTab;
        a.appendChild(hint);
      }
    }
  });


  // Images : <figure>, légende et lien d'agrandissement
  // ***************************************************
  //
  // Markdown produit <p><img alt="…"></p>. On remplace ce paragraphe par :
  //
  //   <figure class="figure-auto">
  //     <a class="image-link" href="image.jpg"><img alt="…"></a>
  //     <figcaption class="figcaption" aria-hidden="true">…</figcaption>
  //   </figure>
  //
  // Légende : le texte en italique qui suit l'image dans le même paragraphe
  // (![alt](img.jpg) puis *légende* à la ligne), sinon l'attribut alt.
  // Les images qui partagent un paragraphe avec du texte ou d'autres images
  // restent en place, sans légende.
  // Les <figure> écrites à la main ne sont pas modifiées.

  function isBlank(node) {
    return node.nodeType === Node.TEXT_NODE && node.textContent.trim() === '';
  }

  // Renvoie { img, legend } si le paragraphe ne contient qu'une image
  // (éventuellement suivie de <br> et d'une légende en <em>), sinon null.
  function parseImageParagraph(p) {
    var nodes = Array.prototype.filter.call(p.childNodes, function (n) {
      return !isBlank(n);
    });
    if (nodes.length === 0 || nodes[0].nodeName !== 'IMG') return null;
    var img = nodes[0];
    var rest = nodes.slice(1).filter(function (n) { return n.nodeName !== 'BR'; });
    if (rest.length === 0) return { img: img, legend: null };
    if (rest.length === 1 && rest[0].nodeName === 'EM') return { img: img, legend: rest[0] };
    return null;
  }

  function makeCaption(img, legend) {
    var alt = (img.getAttribute('alt') || '').trim();
    var caption = document.createElement('figcaption');
    caption.className = 'figcaption';

    if (legend) {
      while (legend.firstChild) caption.appendChild(legend.firstChild);
    } else if (alt) {
      caption.textContent = alt;
    } else {
      return null;
    }

    // Si la légende répète l'attribut alt, les lecteurs d'écran
    // l'ont déjà entendue : on évite la double lecture.
    if (caption.textContent.trim() === alt) {
      caption.setAttribute('aria-hidden', 'true');
    }
    return caption;
  }

  function wrapInZoomLink(img) {
    if (img.classList.contains('large-image') || img.closest('a')) return;
    var link = document.createElement('a');
    link.className = 'image-link';
    link.href = img.currentSrc || img.src;
    link.setAttribute('aria-haspopup', 'dialog');
    if (!(img.getAttribute('alt') || '').trim()) {
      link.setAttribute('aria-label', labels.zoom);
    }
    img.parentNode.insertBefore(link, img);
    link.appendChild(img);
  }

  if (content) {

    content.querySelectorAll('p').forEach(function (p) {
      var found = parseImageParagraph(p);
      if (!found) return;

      var figure = document.createElement('figure');
      figure.className = 'figure-auto';
      figure.appendChild(found.img);
      var caption = makeCaption(found.img, found.legend);
      if (caption) figure.appendChild(caption);

      p.parentNode.replaceChild(figure, p);
      wrapInZoomLink(found.img);
    });

    // Images restées dans un paragraphe (plusieurs images, image dans le texte)
    content.querySelectorAll('p > img').forEach(wrapInZoomLink);
  }


  // Visionneuse d'images (élément <dialog> natif)
  // *********************************************
  // Échap, le bouton ou un clic n'importe où ferment la visionneuse.
  // Le <dialog> gère le focus et le rend à l'image à la fermeture.

  var lightbox = null;

  function getLightbox() {
    if (lightbox) return lightbox;
    lightbox = document.createElement('dialog');
    lightbox.className = 'lightbox';
    lightbox.innerHTML =
      '<button type="button" class="lightbox-close" aria-label="' + labels.close + '">×</button>' +
      '<figure class="lightbox-figure"><img class="lightbox-img" alt=""><figcaption class="lightbox-caption"></figcaption></figure>';
    lightbox.addEventListener('click', function () { lightbox.close(); });
    document.body.appendChild(lightbox);
    return lightbox;
  }

  document.addEventListener('click', function (event) {
    var link = event.target.closest('a.image-link');
    if (!link) return;
    // Clic avec modificateur (nouvel onglet…) : comportement normal du lien.
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();

    // En mode présentation, pas de visionneuse.
    if (document.documentElement.classList.contains('is-slideshow')) return;

    var img = link.querySelector('img');
    var box = getLightbox();
    var boxImg = box.querySelector('.lightbox-img');
    var boxCaption = box.querySelector('.lightbox-caption');
    var figure = link.closest('figure');
    var caption = figure && figure.querySelector('.figcaption');

    boxImg.src = link.href;
    boxImg.alt = img ? img.alt : '';
    var captionText = '';
    if (caption) {
      // Sans le texte masqué « (nouvel onglet) » des liens éventuels
      var copy = caption.cloneNode(true);
      copy.querySelectorAll('.visually-hidden').forEach(function (n) { n.remove(); });
      captionText = copy.textContent.trim();
    }
    boxCaption.textContent = captionText;
    boxCaption.hidden = !boxCaption.textContent.trim();
    box.showModal();
  });


  // Listes de cartes
  // ****************
  // Un élément .cards donne la classe .card-list à l'élément qui le suit.

  document.querySelectorAll('.cards').forEach(function (card) {
    var sibling = card.nextElementSibling;
    if (sibling) sibling.classList.add('card-list');
  });


  // Listes de tâches cliquables
  // ***************************

  document.querySelectorAll('.task-list-item-checkbox').forEach(function (box) {
    box.removeAttribute('disabled');
  });


  // Boutons d'action (modifier / slideshow) visibles après défilement
  // *****************************************************************
  // L'effet n'est visible que sur grand écran (voir style.css, section « Boutons d'action »).

  var source = document.querySelector('.source');

  if (source) {
    var ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        source.classList.toggle('is-hidden', window.scrollY <= 200);
        ticking = false;
      });
    }, { passive: true });
  }

})();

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
    close: isEnglish ? 'Close' : 'Fermer',
    copy: isEnglish ? 'Copy code' : 'Copier le code',
    copied: isEnglish ? 'Code copied' : 'Code copié',
    copyFailed: isEnglish ? 'Copy failed' : 'Échec de la copie'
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


  // Blocs de code : bouton « Copier »
  // **********************************
  // Chaque bloc <pre><code> reçoit un bouton qui copie son contenu.
  // Le bouton est placé dans un conteneur .code-block (position relative).
  // Une zone role="status" annonce le résultat aux lecteurs d'écran.

  var ICON_COPY = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">' +
    '<rect x="9" y="9" width="11" height="11" rx="2" fill="none" stroke="currentColor" stroke-width="2"/>' +
    '<path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
  var ICON_DONE = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">' +
    '<path d="M5 12l5 5 9-10" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  var copyStatus = null;

  function announce(message) {
    if (!copyStatus) {
      copyStatus = document.createElement('div');
      copyStatus.className = 'visually-hidden';
      copyStatus.setAttribute('role', 'status');
      document.body.appendChild(copyStatus);
    }
    copyStatus.textContent = '';
    // Léger délai pour que le même message soit annoncé à chaque fois
    setTimeout(function () { copyStatus.textContent = message; }, 50);
  }

  // Copie de secours (page sans HTTPS, ancien navigateur)
  function copyWithTextarea(text) {
    var previousFocus = document.activeElement;
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    area.remove();
    if (previousFocus && previousFocus.focus) previousFocus.focus();
    return ok ? Promise.resolve() : Promise.reject(new Error('execCommand'));
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(function () {
        return copyWithTextarea(text);
      });
    }
    return copyWithTextarea(text);
  }

  if (content) {
    content.querySelectorAll('pre').forEach(function (pre) {
      var code = pre.querySelector('code');
      if (!code || pre.closest('.code-block')) return;

      var wrapper = document.createElement('div');
      wrapper.className = 'code-block';
      pre.parentNode.insertBefore(wrapper, pre);
      wrapper.appendChild(pre);

      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'code-copy';
      button.setAttribute('aria-label', labels.copy);
      button.title = labels.copy;
      button.innerHTML = ICON_COPY;
      wrapper.appendChild(button);

      var resetTimer = null;
      button.addEventListener('click', function () {
        var text = code.textContent.replace(/\n$/, '');
        copyText(text).then(function () {
          button.classList.add('is-copied');
          button.innerHTML = ICON_DONE;
          button.title = labels.copied;
          announce(labels.copied);
        }, function () {
          button.title = labels.copyFailed;
          announce(labels.copyFailed);
        });
        clearTimeout(resetTimer);
        resetTimer = setTimeout(function () {
          button.classList.remove('is-copied');
          button.innerHTML = ICON_COPY;
          button.title = labels.copy;
        }, 2000);
      });
    });
  }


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

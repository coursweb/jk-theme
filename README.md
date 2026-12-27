# jk-theme

Un thème Jekyll pour [cours-web.ch](https://cours-web.ch/), créé pour publier facilement des supports de cours avec Github Pages.

Un explicatif vidéo du fonctionnement de ce thème Jekyll: [https://www.youtube.com/watch?v=ISvUpva_Ovc](https://www.youtube.com/watch?v=ISvUpva_Ovc)

## Utiliser ce thème avec Github Pages

Pour utiliser ce thème dans un site [Github Pages](https://cours-web.ch/git/github-pages.html), ajouter le code suivant dans le fichier `_config.yml` :

```
remote_theme: coursweb/jk-theme

title: Titre exemple

description: Description de cet exemple

lang: fr-FR

robots: noindex, nofollow

# menu 
chapters:
 - title: Cours-Web
   url: https://cours-web.ch/
 - title: MDN
   url: https://developer.mozilla.org/fr/

# pied de page   
footer_col_1: <ul class="contact-list">
  <li>Eracom, Lausanne</li>
  <li>2022</li></ul>
footer_col_2: <ul class="social-media-list"><li><a href="https://github.com/">Lien Github</a></li></ul>
```

## Configurer les menus

Ce thème produit deux menus de navigation:

- Un menu de **premier niveau**, destiné à envoyer vers d'autres cours ou à un index global. Configurable dans `_config.yml`.
- Un menu de **deuxième niveau**, qui contient les différentes pages du site. Toutes les pages utilisant `layout: page` sont automatiquement prises en compte.

Pour le menu de premier niveau, voici comment déclarer les pages:

```
chapters:
 - title: Cours-web
   url: https://cours-web.ch/
 - title: Serveurs
   url: https://cours-web.ch/serveurs/
```


## Créer des pages

Pour ajouter des pages au site, vous devez créer des fichiers au format Markdown. Ces fichiers devront avoir l'extention `.md`, et doivent commencer par quelques lignes de code selon le format suivant:

```
---
layout: page
title: Titre de la page
permalink: url-de-la-page.html
---
```

Le paramètre `permalink` est optionnel.

### Ordre des pages

Les pages apparaissent dans le menu selon l'ordre alphabétique des noms de fichiers (sans tenir compte des majuscules). Utilisez une numérotation dans les noms de fichiers pour déterminer l'ordre, par exemple : `10-typographie.md`, `20-webfonts.md`, `30-sources.md`, etc.

Le même ordre est utilisé pour les liens « Précédent / Suivant » affichés en bas de chaque page. Pour les masquer sur une page, ajoutez `prev_next: false` dans son en-tête (front matter).

⚠️ **Important:** La page que vous utilisez comme page d'accueil devra avoir comme valeur `permalink: index.html`. Sans cela, votre page d'accueil affichera le contenu du README avec une mise en page cassée.

Pour voir des exemples, vous pouvez consulter les différents dossiers sous https://github.com/coursweb

Si vous voulez inclure le contenu du README, p.ex. dans votre page d'accueil, vous pouvez le faire avec cette ligne de code:

```
{% include_relative README.md %}
```

## Configurer le pied de page

Sur grand écran, le pied de page a trois colonnes : `footer_col_3` (à défaut, la `description` du site) avec `footer_col_1` en dessous, puis `footer_col_2`, puis « Autres cours » (voir plus bas). Le contenu peut être renseigné dans `_config.yml` de la façon suivante:

```
footer_col_1: <ul class="contact-list">
  <li>Contact Information</li>
  <li>2017–2021</li></ul>
footer_col_2: <ul class="social-media-list"><li><a href="https://github.com/github-link">Github Link</a></li></ul>
footer_col_3: Un cours sur diverses procédures pour gérer un serveur web.
```

Une colonne « Autres cours » reprend les liens du menu principal (`chapters`), sans le cours actuel (titre modifiable avec `nav_footer_label`).

### Informations de publication

Plus bas, une ligne discrète (à gauche sous le menu à partir de 1400px de large) indique :

- la date et l'heure de génération de la page ;
- la version publiée, avec un lien vers le commit sur GitHub ;
- des liens vers le dépôt : « Signaler une erreur » (ouvre une issue GitHub avec le titre de la page déjà rempli) et « Proposer une modification » ;
- les contributeurs du dépôt, avec leur avatar GitHub, et leur nombre de commits (sans les robots) ;
- « Réalisé avec Jekyll et le thème jk-theme ».

Les informations GitHub sont fournies par GitHub Pages lors de la publication : elles n'apparaissent pas en local.

Par défaut, GitHub Pages donne l'heure en UTC. Pour l'heure suisse, ajouter dans `_config.yml` :

```
timezone: Europe/Zurich
```

Pour afficher la licence du contenu :

```
license: CC BY-SA 4.0
```

Pour les licences Creative Commons (`CC BY…`, `CC0`), le lien vers le texte de la licence est ajouté automatiquement. Pour une autre licence, indiquer son adresse avec `license_url`.

Pour masquer ce bloc : `footer_meta: false`.

### Recherche dans le cours

Un champ « Rechercher dans le cours » apparaît dans le pied de page, sous le titre. La recherche se fait dans le navigateur, sans service externe :

- Jekyll génère à chaque publication un index `assets/search.json`, avec une entrée par section de page (le texte avant le premier `h2`, puis chaque `h2`) ;
- l'index n'est téléchargé qu'au premier usage du champ ;
- les majuscules et les accents sont ignorés (« evitement » trouve « Évitement ») et tous les mots saisis doivent être présents ;
- chaque résultat mène directement à l'intertitre concerné ; Entrée ouvre le premier résultat, Échap vide le champ.

Seules les pages `layout: page` avec un `title` sont indexées. Pour exclure une page : `search: false` dans son en-tête.

Pour désactiver la recherche sur tout le site : `search: false` dans `_config.yml`.

## Boutons de la page et réglages d'affichage

Chaque page affiche, en bas à droite, une pastille avec trois boutons :

- **modifier** la page sur GitHub ;
- lancer la **présentation** (slideshow, sur grand écran seulement) ;
- **Aa** : ouvre le panneau « Affichage », pour choisir le thème de couleurs (auto, clair, sépia, sombre), la police (sans serif, serif, lisible, Source Sans) et la taille du texte.

Par défaut, le thème suit le réglage clair / sombre du système. Les choix des visiteurs sont mémorisés dans leur navigateur et valent pour tous les cours publiés sur le même domaine.

Les libellés de la pastille et du panneau sont en français, ou en anglais si `lang` commence par `en` dans `_config.yml`.

## Libellés d'accessibilité

Les textes destinés aux lecteurs d'écran ont une valeur par défaut en français. On peut les remplacer dans `_config.yml` :

```
skip_menu: Aller au menu secondaire          # lien d'évitement vers le menu
nav_second_label: Pages du cours             # nom du menu des pages
nav_second_label_bottom: Pages du cours (bas de page)
nav_prev_next_label: Page précédente et suivante  # nom des liens Précédent / Suivant
nav_footer_label: Autres cours               # titre de la colonne « Autres cours » du pied de page
```

## Page d'erreur 404

Chaque cours a automatiquement une page « Page introuvable » (`/404.html`, fichier `assets/404.html` du thème). GitHub Pages l'affiche pour toute adresse inexistante du cours. Elle propose la recherche, le menu, un lien vers l'accueil et un lien pour signaler l'adresse sur GitHub.

Pour la remplacer dans un cours, y créer un fichier `assets/404.html` avec `permalink: /404.html` dans son en-tête.

## Bloquer l'indexation

L'indexation par les moteurs de recherche peut être empêchée en ajoutant le paramètre suivant à `_config.yml`:

```
robots: noindex, nofollow
```

Pour une seule page, mettre `robots: noindex` dans son en-tête.

## Licence

Ce thème est sous licence MIT, il est donc open-source. C'est la licence généralement utilisée par les thèmes Jekyll.

## Processeur Markdown

Il est possible de spécifier le processeur dans `_config.yml`, avec cette ligne: `markdown: GFM`. Cette variante nommée GitHub-flavored Markdown (GFM) a quelques avantages, notamment: chaque URL devient un lien, même sans la syntaxe markdown. Parmi les inconvénients: certaines balises sont prohibées, comme la balise `iframe`. Cela rend impossible l'intégration de vidéos Youtube.

## Liens

- Documentation Jekyll: https://jekyllrb.com/docs/themes/
- Documentation Github Pages: https://cours-web.ch/git/github-pages.html

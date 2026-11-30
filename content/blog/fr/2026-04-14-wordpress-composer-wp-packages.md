---
layout: post.njk
title: "WordPress a un nouveau registre de paquets, et ça me soulage"
description: "WPackagist s'est fait racheter, alors Roots a sorti WP Packages en quatre jours. Petite histoire de pourquoi on fait tourner WordPress via Composer, et pourquoi le registre derrière ça a soudain compté."
date: 2026-04-14
tags: [wordpress, composer, php, tooling]
poster: /assets/content/packages-blocks.webp
ogImage: /assets/content/packages-blocks.jpg
---

> **En bref :** Faire tourner WordPress via **Composer**, c'est traiter les plugins comme les dépendances qu'ils sont : déclarées, épinglées, verrouillées, hors du dépôt. Le registre qui rendait ça possible, WPackagist, s'est fait racheter par un hébergeur adossé au private equity ; [Roots](https://roots.io/) a sorti **WP Packages** en remplacement, en quatre jours. Pourquoi utiliser Composer avec WordPress, et pourquoi posséder le registre sous son build, ça compte vraiment.

Il y a deux genres de développeurs : ceux qui installent leurs plugins WordPress en cliquant sur un bouton dans `/wp-admin`, et ceux qui préféreraient manger du verre. Moi, je suis du second genre, malheureusement. Le PHP, chez moi, c'est 80% de Laravel, mais les missions WordPress continuent d'arriver. Et sur chacune, le premier réflexe, c'est d'arracher l'installeur de plugins pour le remplacer par un `composer.json`.

Alors quand la plomberie derrière ce workflow s'est fait *racheter* en mars, j'ai tendu l'oreille. Puis [Roots](https://roots.io/) a sorti un remplaçant en quatre jours, et j'en parle parce que tout l'épisode résume bien pourquoi on ne veut pas qu'un hébergeur adossé au private equity possède le registre dont dépend son build.

## Pourquoi utiliser Composer avec WordPress ?

Si vous n'avez géré WordPress que depuis le tableau de bord, vous vous demandez probablement où est le problème. Laissez-moi vous expliquer, parce que c'est précisément pour ça que le registre compte.

Par défaut, WordPress traite vos plugins et vos thèmes comme du *contenu* : vous cliquez sur « installer », le fichier atterrit dans `wp-content/plugins/`, et il fait désormais partie du site, au même titre qu'un article de blog. Deux issues possibles : soit il est commité dans le dépôt git (et vous embarquez quelques centaines de mégaoctets de code que vous ne lirez jamais), soit il n'est suivi nulle part et votre « déploiement », c'est quelqu'un qui fait du SFTP en production à 23h. J'ai hérité des deux cas. Aucun n'est un système.

[Composer](https://getcomposer.org/) est le gestionnaire de dépendances de PHP. L'idée, c'est de traiter les plugins pour ce qu'ils sont vraiment : des **dépendances**. On les déclare, on les épingle, on les verrouille, et le code lui-même ne rentre jamais dans le dépôt :

```json
{
  "require": {
    "wp-plugin/woocommerce": "^9.0",
    "wp-plugin/wordpress-seo": "^24.0",
    "wp-theme/twentytwentyfive": "^1.0"
  }
}
```

Le `composer.lock` qui l'accompagne, c'est la pièce qui justifie tout le reste. Il fige la version *exacte* résolue de chaque plugin : le site que je construis sur mon laptop est identique, octet pour octet, à celui que construit la CI, identique à celui qui atterrit en production. Plus de « ça marche sur ma machine ». Plus de mystère sur la version mineure de WooCommerce réellement en ligne. Les plugins eux-mêmes sont dans le `.gitignore` et reconstitués au déploiement, en une commande :

```bash
composer install --no-dev --optimize-autoloader
```

C'est le socle que prêche depuis dix ans [**Bedrock**, le projet de Roots](https://roots.io/bedrock/) : WordPress réorganisé en projet sain, où `wp-config` devient des variables d'environnement façon twelve-factor et où chaque dépendance passe par Composer. Une fois là, l'automatisation suit toute seule : Dependabot ouvre une PR dès qu'un plugin sort un patch de sécurité, la CI fait tourner les tests sur la mise à jour avant qu'elle ne touche la prod, et un rollback, c'est un `git revert` suivi d'un redéploiement, pas une prière. C'est l'argument en entier, et la raison pour laquelle on le fait.

## WordPress.org ne parle pas Composer

L'annuaire de plugins et de thèmes de WordPress.org (des dizaines de milliers de paquets) est servi via **SVN** et une API maison. Il n'a jamais parlé Composer. Du coup, pour que tout ce qui précède fonctionne, il faut bien que quelque chose s'intercale, réplique tout l'annuaire wp.org, et le réexpose comme un vrai dépôt Composer.

Pendant onze ans, ce quelque chose s'appelait **[WPackagist](https://wpackagist.org/)**.

Construit en 2013 par [Outlandish](https://outlandish.com/), une coopérative de développeurs britannique, WPackagist était de l'infrastructure discrète et essentielle - le genre de chose à laquelle personne ne pense, jusqu'à ce qu'elle bouge. Il répliquait chaque plugin et chaque thème, les exposait sous `wpackagist-plugin/*` et `wpackagist-theme/*`, et c'était devenu le standard. Si vous faisiez tourner WordPress via Composer, vous passiez par WPackagist, point final.

Mais il avait aussi vieilli. Les mises à jour traînaient environ 90 minutes derrière l'annuaire wp.org, agaçant quand le patch de sécurité dont vous avez besoin est sorti vingt minutes plus tôt. Il reposait encore sur les vieilles métadonnées `provider-includes` de Composer v1, qui obligent Composer à télécharger d'énormes fichiers d'index avant de pouvoir résoudre quoi que ce soit. Et il continuait à servir des plugins *fermés* (ceux que wp.org avait retirés pour raison de sécurité ou d'abandon) sans prévenir, si bien qu'un `composer update` pouvait joyeusement réinstaller un plugin qui venait d'être retiré pour une CVE active. De la maintenance différée, en somme. Pardonnable, pour un projet coopératif bénévole qui portait tout un écosystème sur le dos.

## Puis il s'est fait racheter

En mars 2026, **WP Engine**, un hébergeur WordPress adossé au private equity, a racheté WPackagist.

On peut discuter du bien-fondé de l'opération. Ce qui ne se discute pas, c'est la première chose qu'ils ont faite : glisser un avis dans le champ `info` de Composer, si bien que *« WPackagist is now maintained by WP Engine »* s'affichait dans le terminal de chaque développeur, à chaque installation. Un détail, mais un détail qui en dit long. Le registre dont dépendaient mes builds automatisés venait de devenir un panneau publicitaire, possédé par une boîte avec un intérêt commercial direct sur la provenance de mes plugins, et elle avait prouvé, dès le premier jour, qu'elle utiliserait mon terminal comme espace pub. C'est le moment précis où une dépendance ennuyeuse devient un risque.

## Roots a sorti la réponse en quatre jours

[Ben Word](https://roots.io/) (le type derrière Roots, derrière Bedrock, Sage et Trellis) avait visiblement vu venir le coup. Il avait discrètement commencé à construire un remplaçant de WPackagist dès août 2025. Quand l'accord avec WP Engine est tombé, il s'est contenté de livrer. **Le 16 mars, quatre jours après le rachat**, entièrement open source sur GitHub.

Le projet est sorti sous le nom « WP Composer », et a immédiatement buté sur l'accroc le plus savoureux possible : **Nils Adermann, co-créateur de Composer lui-même**, a pris contact pour signaler que le nom était à la fois confus et empiétait sur une marque. Sa remarque mérite d'être citée, parce que c'est un bel exemple de philosophie de design d'API appliquée au *nommage* :

> We just generally try to keep Composer referring to CLI/client side things and Packagist for the server/repository. Otherwise people just end up getting even more confused by these tools. Eg right now just based on the name I would expect WP Composer to be some Composer fork or plugin.

Dit comme ça, difficile de contredire. WP Composer est donc devenu **[WP Packages](https://wp-packages.org/)**, a déménagé vers `wp-packages.org`, et a gardé le reste à l'identique. « Composer », c'est le client ; « Packagist », le registre. WP *Packages*, lui, est bien du côté registre de cette distinction. J'apprécie un projet qui prend ses leçons de nommage directement auprès de la personne qui a inventé la chose.

## Ce qu'on y gagne

Ça va plus loin qu'un simple clone sous nouveau propriétaire : c'est WPackagist tel qu'il aurait pu être si quelqu'un s'en était occupé sérieusement.

- **Résolutions à froid environ 17 fois plus rapides.** WP Packages parle le protocole `metadata-url` de Composer v2 : Composer ne récupère les métadonnées *que* pour les paquets que votre projet nomme, au lieu de télécharger tout l'index d'abord. Le chiffre avancé par Roots (0,7s contre 12,3s pour résoudre dix plugins à froid) correspond à ce que j'ai constaté. Sur un runner CI sans cache, cet écart-là, c'est directement le temps de votre pipeline.
- **Synchronisation en cinq minutes** avec wp.org, contre 90 avant. Dès qu'un plugin reçoit un correctif de sécurité, il devient installable presque tout de suite.
- **Des espaces de noms qui ont du sens.** `wp-plugin/*` et `wp-theme/*`, sans le préfixe `wpackagist-` qui alourdissait votre bloc `require`.
- **Il respecte les plugins fermés.** Quand wp.org retire un plugin, WP Packages le retire aussi, donc Composer *ne peut pas* réinstaller en silence une version vulnérable qu'on vient de retirer. Une vraie amélioration de sécurité.
- **Entièrement ouvert, de bout en bout.** Le code de l'application, la doc, et même la config de déploiement Ansible sont publics : on peut monter son propre registre Composer pour WordPress à partir de la même recette. Et Ben s'est engagé publiquement à ne jamais faire passer de pub ou d'upsell par le champ `info` de Composer, exactement ce qui a déclenché toute cette histoire.

Financé via GitHub Sponsors. Indépendant, comme cette couche d'infrastructure devrait probablement l'être.

## Basculer en une commande

Pour pointer un projet vers lui, c'est la déclaration de dépôt habituelle :

```bash
composer config repositories.wp-packages composer https://repo.wp-packages.org
```

Ce qui écrit exactement le bloc qu'on ajouterait à la main :

```json
{
  "repositories": [
    { "type": "composer", "url": "https://repo.wp-packages.org" }
  ]
}
```

Ensuite, `composer require wp-plugin/woocommerce`, et c'est réglé. Migrer un projet WPackagist existant se résume à un chercher-remplacer sur les espaces de noms plus la nouvelle URL (Roots fournit même un script pour ça), et si vous êtes sur Bedrock ou Radicle, la dernière version y pointe déjà par défaut. J'ai basculé deux projets clients en un après-midi : les diffs étaient ennuyeux, ce qui est le plus beau compliment qu'on puisse faire à une migration.

## La partie que personne n'a résolue

Tout ça existe parce que **WordPress.org ne parle toujours pas Composer nativement**, onze ans après le début du contournement. Tout ce qui précède, c'est l'écosystème qui bâtit un réseau de distribution parallèle autour d'un `.org` qui refuse d'aller là où vit le PHP moderne. WPackagist a colmaté la fissure pendant dix ans ; WP Packages la colmate plus vite et plus honnêtement, mais ça reste du papier sur la même fissure.

Et les alternatives continuent de caler. Le projet [FAIR Package Manager](https://fair.pm/) (une approche fédérée et décentralisée pour distribuer WordPress) a perdu Joost de Valk et Karim Marucchi le mois dernier, après que des hébergeurs ont refusé de le financer. Ce printemps, pour du WordPress professionnel, reproductible et automatisable, on passe par Composer, et le meilleur registre pour ça est aujourd'hui un sprint de quatre jours signé Roots, plutôt qu'un actif au bilan de WP Engine.

Je prends. Ennuyeux, rapide, ouvert, et ça ne viendra pas me faire de la pub depuis mon propre terminal. Pour de l'infrastructure, c'est tout le cahier des charges.

---

*Sources pour la chronologie et les citations : [l'annonce de lancement de Roots](https://roots.io/introducing-wp-composer-as-a-wpackagist-replacement/), [le billet de renommage WP Composer → WP Packages](https://roots.io/wp-composer-is-now-wp-packages/), [WP Packages vs WPackagist](https://wp-packages.org/wp-packages-vs-wpackagist), [la couverture de WordPress.org](https://wordpress.org/news/2026/03/wp-packages/), et [The Repository](https://www.therepository.email/roots-launches-wp-composer-as-open-source-alternative-to-wpackagist).*

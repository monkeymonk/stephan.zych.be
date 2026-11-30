---
layout: post.njk
title: "La CI, c'est là où je range ce que je ne veux pas devoir me rappeler"
description: "La plupart de ce que je mets dans la CI n'est pas là pour m'épargner quelques frappes. C'est là pour que la réponse à une question simple sur un système en production ne dépende plus de qui est disponible à ce moment-là : des vérifications d'assets qui ne tournent qu'à la release, une détection de dérive entre trois représentations d'une même décision, et une règle d'architecture qui s'était déjà dégradée une fois."
date: 2026-09-18
tags: [ci, tooling, architecture, process]
poster: /assets/content/wire-room.webp
ogImage: /assets/content/wire-room.jpg
---

> **En bref :** *« Est-ce que c'est en ligne ? »* était autrefois une question pour la dernière personne qui avait touché au serveur. Aujourd'hui, la CI me sert à bien plus qu'à des builds : c'est là que je range les décisions mécaniques, une fois fatigué de compter sur la mémoire de quelqu'un. Reste à savoir lesquelles méritent d'y aller, et lesquelles ont encore besoin d'une personne.

*« Est-ce que c'est en ligne ? »*

Pendant une bonne partie de ma carrière, la vraie réponse, c'était la mémoire de quelqu'un. Les déploiements se faisaient à la main : connexion, upload, on croise les doigts. Si la personne qui s'en était occupée était déjà rentrée, il fallait regarder les dates de modification des fichiers et se faire sa propre idée. L'upload en lui-même n'a jamais été le problème. Trois minutes, quelques fois par semaine, personne n'a jamais mis ça sur un planning. Le problème, c'est qu'une question aussi simple sur un système en production ne pouvait trouver de réponse qu'auprès d'un humain, et seulement si cet humain s'en souvenait correctement.

```mermaid
flowchart LR
  hand["déploiement à la main"] --> server["serveur"]
  server --> memory["'probablement en ligne'"]
  commit["commit"] --> checks["build + vérifications"]
  checks --> image["image taguée avec son commit"]
  image --> known["état connu"]
```

C'est un problème que je retrouve régulièrement, sur mes propres projets comme sur quinze ans de projets d'autres gens. Pas « c'est inefficace ». Plutôt ceci : l'information existe, le système pourrait la garder, et à la place elle vit dans la tête de quelqu'un qui est actuellement dans un train.

## Rendre le déploiement ennuyeux

Mon site tourne en deux runtimes sur un seul répertoire `content/` : un build Eleventy servi par Caddy, et un TUI en Go qu'on peut [atteindre en SSH](/fr/blog/terminal-over-ssh/). Chaque push sur `main` construit les deux en images, et un job de déploiement réinitialise ensuite le checkout du serveur, tire les images et relance la stack. Le pipeline est un fichier du dépôt : la manière dont ce truc se déploie, n'importe qui peut la lire en ouvrant le dépôt, y compris moi dans deux ans.

Chaque image reçoit deux tags : `latest`, et le SHA du commit qui l'a produite. Le second est celui qui compte, parce que « qu'est-ce qui tourne réellement ? » devient une recherche plutôt qu'un interrogatoire.

La faille est un bon exemple de la façon dont ces choses se passent vraiment : mon fichier compose tire encore `:latest`, alors que les images de base dans les deux Dockerfiles sont épinglées par digest. Le code tiers est verrouillé plus fort que le mien, et il reste exactement un endroit où la version en cours est une cible mouvante. Le tag SHA existe ; l'habitude de s'en servir, pas encore.

## Puis le pipeline a commencé à se souvenir d'autres choses

Si le déploiement était tout ce que faisait la CI, ce serait un `rsync` un peu grandiloquent. Ce qui la rend vraiment utile, c'est qu'un pipeline est un bon endroit pour loger des décisions.

```text
push sur main
├── build des images (web, tui)
├── contenu : posters + jumeaux og présents ?
├── cohérence : cv, raccourcis clavier
├── architecture : les règles de couches tiennent encore ?
├── tests + harnais clavier
└── déploiement  ← ne tourne que si tout ce qui précède passe
```

Une seule de ces étapes est un build. Le reste, ce sont des règles que j'étais fatigué de répéter en revue de code.

**Vérifications réservées à la release.** Chaque billet ici a besoin d'un poster en `.webp` et d'un jumeau en `.jpg` pour `ogImage`, parce que le crawler de LinkedIn rend les aperçus WebP de façon peu fiable, et qu'un billet qui n'a que du WebP se retrouve sans aucun aperçu. La décision intéressante n'était pas de vérifier ou non, mais où. L'endroit évident est le build, et c'est faux : j'écris les billets sur plusieurs soirées et, pendant la majeure partie de ce temps, l'art n'existe pas encore. Un build qui refuse de tourner avant que j'aie fait le poster pénaliserait la version de moi qui rédige, pour protéger celle qui publie. Des jours différents, et un seul des deux a une échéance. Donc ça tourne dans son propre job, qui ne bloque que la release, et qui affiche la commande pour corriger ça.

**Vérifications de cohérence.** Ici, la signification d'un raccourci clavier est déclarée à trois endroits : le keymap web, la table de touches du TUI, et le fichier JSON dont la prose s'affiche dans les deux runtimes. Trois représentations d'une seule décision, dont aucune ne peut voir les autres. Je n'ai pas écrit de vérificateur parce que ça semblait propre ; j'en ai écrit un parce que ça avait déjà mal tourné. L'ancienne table d'aide du TUI annonçait *« esc / h / q → retour »* alors que `q` sur l'écran d'accueil quittait purement et simplement : la même décision d'accessibilité sur les raccourcis à une seule touche avait été redérivée à huit endroits du code, avec une erreur dans l'un d'eux. Rien d'autre dans le dépôt ne pouvait voir ni l'un ni l'autre bug, parce que rester attentif sur trois fichiers à la fois, c'est précisément le genre de chose qu'on rate.

**Vérifications d'architecture.** La plus vicieuse. Les couches clavier et overlay ont été centralisées parce que treize listeners `keydown` s'étaient développés indépendamment, chacun redérivant de son côté « ai-je le droit de traiter cette touche maintenant ? », et chacun y répondant un peu différemment. Ce refactor était la moitié facile ; la moitié difficile, c'est que la même chose repousse. Une vérification impose donc la forme aujourd'hui : les listeners globaux restent cantonnés à quatre fichiers, chacun identifié avec la raison qui justifie sa présence. « Merci de vous rappeler notre convention » et « le dépôt sait que c'est une convention » ne sont pas la même phrase, et une seule des deux survit à un jeudi chargé et à un nouveau contributeur.

**Des règles que j'ai délibérément refusé d'encoder.** Une règle dans le même contrat dit *le câblage assemble, il n'accumule jamais de données métier*. Une vraie règle, importante, et chaque approximation mécanique que j'ai essayée signalait du code parfaitement légitime. Une vérification qui crie au loup se fait commenter dans le mois, emportant avec elle les bonnes vérifications voisines. Celle-là reste une règle de revue.

Tout ce qui échoue ne devrait pas non plus arrêter une release. Le scan de vulnérabilités rapporte à chaque push sans bloquer le déploiement, et la vérification des raccourcis clavier n'avertit que si le *libellé* diffère plutôt que les touches elles-mêmes. Une nouvelle alerte sur une dépendance transitive, ça vaut le coup de la voir un mardi matin ; ça ne vaut pas le coup de bloquer un correctif de typo à minuit. Distribuer des vetos généreusement, c'est comme ça qu'une équipe apprend à cliquer sur « merge quand même ».

## Le même problème, sans le YAML

En réalité, ça n'a jamais été une histoire de pipelines. Toutes les équipes où j'ai travaillé ont une poignée de faits qui n'existent que dans la tête de quelqu'un, et ils en sortent presque toujours de la même façon :

```mermaid
flowchart TD
  head["dans la tête d'une personne"] --> doc["écrit quelque part"]
  doc --> proc["une procédure répétable"]
  proc --> check["une vérification exécutable"]
  check --> prop["une propriété du système"]
```

Toutes les règles n'ont pas besoin d'aller jusqu'au bout. Beaucoup s'arrêtent à « écrit », parce que c'est le jugement qui compte ici, et le forcer dans un script, c'est comme ça qu'on obtient un logiciel qui applique des âneries avec beaucoup de fiabilité. Mais les règles mécaniques restent coincées deux étapes trop tôt, et on peut les repérer aux questions que les gens se posent entre eux.

Les déploiements manuels sont le cas le plus évident, et on les trouve partout : une release part, et la seule trace, c'est dans la tête de celui qui l'a faite, plus un message dans un canal qui a défilé depuis. L'onboarding, c'est la même forme un cran plus haut. Sur la plupart des projets que j'ai rejoints, la connaissance nécessaire pour être opérationnel existait, était exacte, et tenait tout entière dans la tête d'un seul développeur. Ça marche à merveille, jusqu'au jour où il part en vacances pendant la première semaine d'un nouvel arrivant. Un README, ça aide. Un script qui provisionne tout peut aider davantage, parce qu'au moins, on met ses hypothèses à l'épreuve chaque fois que quelqu'un le lance.

Ensuite il y a la famille des vérifications que les gens font parce que le système ne dit rien sur lui-même. Est-ce que c'est déployé ? Quelle version tourne en staging ? L'import a-t-il tourné cette nuit ? Ce formulaire, il est cassé depuis vendredi ? Chacune de ces questions est un fait qu'un système pourrait publier et ne publie pas, donc quelqu'un vérifie à la main, à des intervalles inventés sur le moment, et qu'il oublie parfois. Ce n'est pas un problème de discipline, c'est une décision de conception que personne n'a prise exprès.

Celle pour laquelle j'ai le moins de patience, c'est le statut de release qu'on copie à la main. Un déploiement se produit dans un système, quelqu'un déplace ce fait vers l'outil de suivi du projet, quelqu'un d'autre le relaie au client. Trois systèmes, un fait, deux humains employés comme transport. Le support fait le même travail en sens inverse, lisant deux écrans et un fil de discussion pour répondre à une question. Employer des humains comme middleware est une mauvaise idée, et le correctif est rarement subtil : publier l'état une fois, et laisser tout le monde regarder la même chose.

Il y a une frontière à défendre ici : celle entre ce transport et le véritable jugement.

```text
machine                    humain

l'asset existe-t-il ?            est-ce que ce changement a du sens ?
les définitions ont-elles dérivé ?  ce risque est-il acceptable ?
les tests sont-ils passés ?       qu'est-ce que le client doit savoir ?
```

Déplacer un fait entre systèmes relève du transport, pas du travail humain bien employé. Expliquer ce qu'un changement signifie pour le business de quelqu'un, décider quel risque est acceptable, remarquer qu'un chiffre a l'air bizarre : c'est là qu'un humain a sa place, et l'automatiser parce qu'on le peut techniquement, c'est comme ça qu'on se retrouve avec un pipeline efficace qui produit des rapports que personne ne lit. Toute la compétence est de faire la différence, et elle n'est pas toujours évidente.

## La documentation, là où les règles vont devenir des suggestions

Je ne suis pas anti-documentation, et je serais un hypocrite si c'était le cas : l'une de mes propres vérifications fait échouer le build quand un répertoire de fonctionnalité n'a pas de README. Un README, c'est là que vit la raison d'être. Pourquoi cette couche existe, ce qu'on a essayé en premier, quel compromis on a accepté, à quoi vous devriez penser avant de changer ça. Aucun script ne peut fournir ça.

La CI prend en charge la moitié mécanique, et la propriété que j'en attends est celle que j'ai [défendue ailleurs](/fr/blog/four-things-to-run-a-machine/) : le code de sortie vaut la vérité, pas de négociation après coup. D'après mon expérience, une règle qu'une machine pourrait vérifier et ne vérifie pas, on la suit religieusement un moment, puis de moins en moins, jusqu'à ce qu'on la redécouvre en revue de code parce que quelqu'un cite un document ouvert pour la dernière fois en 2022.

## La mauvaise version, celle que je suis tout à fait qualifié pour construire

Rien de tout ça n'a rendu quoi que ce soit plus simple. Ça a déplacé la complexité hors des habitudes des gens et dans un pipeline que je maintiens désormais, et c'est généralement le bon compromis, mais c'est un compromis. Décider où se loge la complexité, c'est une grande partie du travail d'architecture. La question n'est pas « est-ce plus simple ? » mais « qui la porte maintenant ? »

Si on se trompe là-dessus, on construit l'autre version. J'aime construire des outils, ce qui est précisément le problème : c'est très facile de passer quatre heures à supprimer une corvée de deux minutes, puis d'appeler ça un effet de levier. Naturellement, le script a ensuite eu besoin d'un fichier de configuration. Après ça il a eu besoin d'un court README. C'est maintenant un petit produit interne avec exactement un utilisateur, et cet utilisateur est en vacances la semaine prochaine. La plupart des agences en ont trois comme ça, chacun couvé par quelqu'un.

Plus subtil : automatiser une étape peut supprimer la seule occasion qu'on avait de remarquer que quelque chose clochait. Parfois une revue manuelle compte parce qu'elle force un humain à regarder la chose. Parfois, rédiger la mise à jour hebdomadaire sert à ça : l'écrire force quelqu'un à réfléchir au statut plutôt qu'à se contenter de le rapporter. Retirez l'écriture et la pensée s'en va discrètement avec elle, pendant que le tableau de bord reste vert. Lisanne Bainbridge défendait déjà cette idée à propos des salles de contrôle industrielles, en 1983, dans [*Ironies of Automation*](https://gwern.net/doc/sociology/technology/1983-bainbridge.pdf) : automatisez le travail routinier et vous retirez la pratique qui maintenait l'opérateur à niveau, tout en le laissant responsable de l'urgence rare qui nécessite le plus de compétence. La moitié inconfortable de cet argument se transpose assez bien sur la livraison logicielle.

C'est pour ça qu'une coche verte mérite moins de crédit qu'elle n'en reçoit. Elle vous dit qu'un processus s'est terminé, ce qui est [le même piège](/fr/blog/terminal-agent-workbench/) que je retrouve sans cesse du côté de la revue. C'est tout ce qu'elle affirme, et elle continuera à l'affirmer longtemps après que la pensée aura quitté le bâtiment.

## Ça facilite la journée de qui ?

C'est la question que je pose avant de construire quoi que ce soit de tout ça, et la réponse doit être une personne qui fait quelque chose, un après-midi précis. Pas « l'ingénierie », pas « l'équipe ».

La vérification de poster, c'est pour moi à onze heures du soir, en train de rédiger sans art, et pour la version de moi qui publie trois semaines plus tard et qui livrerait sinon un aperçu cassé. La vérification de cohérence, c'est pour le lecteur qui a appuyé sur `q` en s'attendant à revenir en arrière. La vérification d'architecture, c'est pour quiconque héritera de ce dépôt en mars et ajoutera un listener keydown en toute bonne foi. Le SHA sur l'image, c'est pour quiconque essaie de comprendre ce qui tourne, moi probablement, à une heure déraisonnable.

Chacune nomme quelque chose qu'une personne n'a plus à se rappeler, reconstruire, transporter ou deviner. Quand je n'arrive pas à nommer cette personne, c'est généralement qu'on m'a tendu une solution toute faite, en me demandant juste de la construire plus vite.

## Alors, est-ce en ligne ?

Il y a quinze ans, c'était une question pour quiconque avait uploadé les fichiers, et la réponse se situait entre « probablement » et « attends, je regarde les dates ». Aujourd'hui, c'est le pipeline qui répond, du moins aussi bien que me le permet ce dernier tag `:latest`. Une phrase que je ferais mieux de transformer en commit plutôt qu'en paragraphe.

C'est à peu près ce que je veux de la CI : pas plus de YAML, et certainement pas une plateforme. Moins de faits qui ne sont vrais que parce que quelqu'un s'en est souvenu.

---

*Référence : Lisanne Bainbridge, [« Ironies of Automation »](https://gwern.net/doc/sociology/technology/1983-bainbridge.pdf), Automatica 19(6), 1983. Le pipeline et les vérifications décrits ici sont dans [le dépôt de ce site](https://github.com/monkeymonk/stephan.zych.be).*

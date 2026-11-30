---
layout: post.njk
title: "Reprendre en main un projet né du vibe coding"
description: "Comment j'aborde une application générée avec l'IA qui a dépassé ses fondations : repérer le moment où la structure commence à gêner, s'approprier l'existant, concevoir pour les prochains changements, et décider ce qu'on garde, refactore, remplace ou reconstruit."
date: 2026-12-01
tags: [ai, architecture, refactoring, software-modernization]
poster: /assets/content/unslop-a-vibe-coded-project.webp
ogImage: /assets/content/unslop-a-vibe-coded-project.jpg
series: from-vibe-coding-to-software-engineering
order: 1
---

> **En bref :** l'IA permet de produire vite un logiciel qui fonctionne ; le faire vivre dans la durée, c'est un autre métier. Quand une application générée avec l'IA se met à porter de vraies responsabilités métier, le travail consiste à préserver son comportement, la connaissance métier qu'elle contient et ses données, et à lui donner des fondations à la hauteur de ce qu'elle va devenir : pour chaque responsabilité, un seul responsable et un contrat qui fait foi ; des garanties impossibles à contourner ; de la structure là où elle absorbe le changement, et aucune ailleurs. Selon ce que révèle l'analyse, on choisit de conserver, de refactorer, de remplacer ou de reconstruire chaque partie de l'application. Tests, contrats et checks automatisés empêchent ensuite que tout se dégrade à nouveau, pour les développeurs comme pour les agents de code.

Le vrai problème du vibe coding commence quand ça marche. Un entrepreneur valide son idée en quelques semaines. Une entreprise développe enfin cet outil interne pour lequel elle n'avait jamais trouvé de budget. Les gens commencent à l'utiliser.

Félicitations, vous voilà avec un logiciel à maintenir. Bientôt il contient des données clients, des paiements ou le travail quotidien d'une équipe, et quelqu'un doit le sécuriser, l'exploiter et le faire évoluer. Écrire le code coûte moins cher qu'avant, et l'IA n'a pas supprimé la dette technique : elle a surtout facilité l'accès au crédit. Garder une application fiable, sécurisée et utile, c'est une autre histoire. Reprendre une application dont les fonctionnalités ont fait leurs preuves, mais dont personne n'a jamais décidé l'architecture ni les garanties, devient donc un métier courant. Le but n'est pas forcément de sauver le code, mais de préserver ce que vaut le produit et de lui donner des fondations adaptées à la direction qu'il prend.

Un agent fait grandir une codebase en imitant ce qu'il trouve à proximité et en répondant au prompt qu'on lui donne. Chaque réponse peut être raisonnable localement. Mais après assez d'itérations, on arrive à ce qu'on appelle du « slop » : du code qui fonctionne, avec une architecture que personne n'a choisie. Les agents sont remarquablement efficaces pour implémenter des décisions d'architecture. Même celles que personne n'a prises. Le slop prend plusieurs formes, souvent dans le même module :

- **Plusieurs réponses à la même question.** Quatre vérifications d'autorisation, deux clients HTTP, une migration vers un nouvel ORM restée à mi-chemin.
- **Trop peu de structure.** Des route handlers qui valident, autorisent, requêtent la base, facturent et envoient des emails ; des composants qui connaissent les noms des tables.
- **Trop de structure.** Des interfaces qui recopient une seule classe sans marquer la moindre frontière ; des services qui se contentent de relayer des appels ; un système de plugins avec un seul plugin.
- **Des dépendances hors de contrôle.** Des packages ajoutés au fil des prompts, des modules qui vont piocher dans les entrailles les uns des autres, des imports circulaires.
- **Des garanties absentes.** Une unicité vérifiée seulement dans le code applicatif, un filtre par tenant que chaque requête doit penser à appliquer, des effets de bord externes qui ne sont pas coordonnés de façon fiable avec les changements d'état de l'application.
- **Une mécanique incohérente.** Des connexions et des subscriptions ouvertes mais jamais fermées ; des erreurs levées ici, retournées là, avalées ailleurs.
- **De l'infrastructure réinventée.** Un routeur, un validateur ou une boucle de jobs maison, à côté d'un framework qui fournit déjà tout ça.

Deux de ces formes tirent dans des directions opposées, et c'est voulu. Le slop n'est pas seulement la couche qui manque. Les agents imitent ce qu'ils trouvent à proximité, et ce qu'ils trouvent est souvent stratifié : ils peuvent produire de la structure aussi volontiers que des raccourcis. En review, ça fait sérieux. Le code reste aussi pénible à faire évoluer, avec quelques fichiers de plus à ouvrir. Entourez une mauvaise décision de suffisamment d'interfaces et quelqu'un finira bien par appeler ça de l'architecture. Trop peu ou trop de structure ont la même origine : personne ne s'est demandé ce dont un changement aurait besoin.

Reprendre en main un tel produit, c'est en faire une application qu'une équipe peut continuer à faire évoluer. Ce qu'il faut préserver, c'est son comportement, la connaissance métier qu'il encode et ses données ; pas forcément son code. Selon ce que révèle l'état des lieux, certaines parties sont gardées, d'autres restructurées, remplacées ou reconstruites. Dans tous les cas, le cœur du travail est le même : décider, responsabilité par responsabilité, quel code en répond et quel est son contrat, puis supprimer tout ce qui concurrence ou brouille cette décision. Un seul responsable ne veut pas dire une seule implémentation : *Strategy* et *Adapter* existent justement pour en avoir plusieurs. Ce qui compte, c'est que la variation soit voulue, qu'elle passe par un seul contrat qui fait foi, et que le choix se fasse à un seul endroit.

```mermaid
flowchart TB
    accTitle: De la structure accidentelle à la structure voulue
    accDescr: Avant, deux handlers portent chacun leur propre vérification d'autorisation et accèdent directement à la base de données, au SDK et aux utilitaires. Après, les points d'entrée appellent des modules de facturation et d'adhésion qui partagent des contrats explicites et des capacités communes.
    subgraph BEFORE["Avant : structure accidentelle"]
        direction LR
        UI1[UI] --> H1[Handler A]
        UI2[UI] --> H2[Handler B]
        H1 --> A1[Vérif. auth A]
        H2 --> A2[Vérif. auth B]
        H1 --> D1[(Base de données)]
        H2 --> D1
        H1 --> S1[SDK]
        H2 --> S1
        H1 --> U1[Utilitaires]
        H2 --> U1
    end
    BEFORE --> T["Comprendre / simplifier / restructurer"]
    subgraph AFTER["Après : structure voulue"]
        direction TB
        ENTRY[Points d'entrée] --> BILLING[Module facturation]
        ENTRY --> MEMBERSHIP[Module adhésion]
        BILLING --> CONTRACTS[Contrats explicites]
        MEMBERSHIP --> CONTRACTS
        BILLING --> CAPABILITIES[Capacités communes]
        MEMBERSHIP --> CAPABILITIES
    end
    T --> AFTER
```

*Schéma conceptuel, pas le graphe d'un projet réel : il s'agit de garder la valeur du produit en remplaçant une structure accidentelle par des responsabilités et des contrats explicites.*

## Du prototype au produit

Le prototype devient rarement un produit à la suite d'une grande décision stratégique. Ça commence plutôt par un « Au fait, on pourrait ajouter un client de plus ? ».

Un prototype doit démontrer l'intérêt d'une idée. Un produit doit en assumer les conséquences. Quelques situations hypothétiques, valables pour n'importe quel logiciel :

- Une fonctionnalité pensée pour un seul utilisateur devient multi-tenant, et chaque requête doit désormais être limitée à une organisation.
- Une opération simple devient concurrente : deux requêtes qui vérifient qu'un abonnement est actif avant de l'annuler peuvent réussir toutes les deux, parce que la vérification et l'écriture n'ont jamais formé une seule étape.
- Une intégration jusque-là anodine devient critique : il ne s'agit plus simplement de gérer une erreur d'API, mais d'éviter de débiter un client deux fois, ou de ne pas le débiter du tout.
- Le produit accumule des données sensibles, et la question de qui peut lire quoi n'est plus un détail d'interface.
- Plusieurs développeurs, ou plusieurs agents, se mettent à modifier la même codebase, et les conventions qui n'existaient que dans la tête d'une seule personne ne tiennent plus.

Rien de bien nouveau pour qui a déjà repris un projet qui traîne quelques années de développement derrière lui. Et soyons justes : beaucoup d'applications développées avec l'IA répondent parfaitement à leurs besoins actuels. Ce que l'IA change, c'est surtout la vitesse à laquelle les décisions s'accumulent, et donc le moment où il faut s'en occuper. Chacune peut être parfaitement raisonnable prise isolément, sans que l'ensemble le soit pour autant. On peut désormais se retrouver avec des problèmes qu'on mettait autrefois des années à se fabriquer.

## Quand les fondations demandent de l'attention

Toute codebase contient du code imparfait. Une fonction trop longue ou un helper dupliqué est un coût local, payé par celui qui le lit. Le vrai problème, c'est une structure qui freine le produit, et ça se voit au prix des changements :

- Un petit changement métier, comme un nouveau plan tarifaire ou une autre règle de remise, oblige à toucher des parties qui n'ont rien à voir.
- Personne ne sait quelle implémentation fait foi : on corrige le bug à un endroit, et il subsiste ailleurs.
- Du code sans doute obsolète reste en place, parce que le supprimer paraît plus risqué que de le garder.
- Les mêmes responsabilités régressent sans cesse : facturation, permissions, notifications.
- Générer du code de plus en plus vite alors que chaque fonctionnalité prend de plus en plus de temps à livrer, c'est quand même une drôle de performance.

La qualité du code n'est pas d'abord une question d'esthétique. Du code qui a l'air propre peut très bien éparpiller une règle métier sur cinq fichiers, une architecture sophistiquée peut n'être que de la cérémonie, et du code tout simple peut être exactement ce qu'il faut. La vraie question, c'est de savoir si l'implémentation tient les exigences actuelles du produit et les changements qu'on lui demandera probablement par la suite. Sinon, générer plus de code ne fait qu'aggraver les choses, et plus vite : chaque ajout copie l'exemple le plus proche, et l'exemple le plus proche est souvent le problème.

## S'approprier le code avant de le restructurer

Restructurer une application qu'on ne comprend pas encore, c'est remplacer un lot de décisions accidentelles par un autre : une architecture plus propre risque surtout de donner des noms plus présentables aux malentendus. S'approprier un système, c'est le comprendre assez pour répondre de son évolution, et cette compréhension a deux volets : ce que le code fait et comment il est organisé aujourd'hui, et ce que l'équipe décide qu'il devrait devenir. Il ne faut pas confondre l'architecture dont on hérite avec celle qu'on souhaite mettre en place, ni oublier qu'il faut trouver un chemin entre les deux. C'est cette distinction entre architecture observée, voulue et transitoire que je développe dans *Comprendre le métier avant de repenser l'architecture*. Concrètement, il faut cerner :

- le comportement réel, y compris les cas particuliers dont dépendent les clients ;
- le modèle métier que le code sert, avec ses règles, ses invariants et leurs raisons d'être, pas seulement la façon dont le code est organisé ;
- les utilisateurs et leurs besoins opérationnels ;
- les données et les systèmes externes avec lesquels l'application communique ;
- les règles à respecter et les garanties à maintenir ;
- les responsabilités déjà présentes dans le code, souvent en plusieurs exemplaires ;
- les changements que le produit devra supporter ensuite.

Le code est la source la plus détaillée dont on dispose, et souvent la seule trace écrite du fonctionnement du métier. Mais il enregistre ce qui a été demandé, prompt après prompt, et ce n'est pas toujours ce que le métier veut dire.

Avant de toucher à quoi que ce soit, il faut établir ce que le build, les tests et les checks existants prouvent, ce qu'ils ne prouvent pas, et lesquels échouent déjà. *Diagnostiquer une codebase construite avec l'IA* détaille cette baseline. Identifier les points d'entrée de l'application aide à distinguer le code mort de celui qu'on croyait mort, jusqu'à ce qu'on découvre qu'un partenaire l'utilise deux fois par an. Comprendre le modèle métier permet ensuite de savoir si c'est le code qu'il faut réorganiser ou si c'est notre manière de représenter le métier qu'il faut revoir. Dans le second cas, un refactoring risque de ne pas suffire. Outils et agents produisent ce genre d'analyse très vite ; elle devient une base de décision une fois confrontée aux preuves d'exécution et aux personnes qui connaissent chaque partie.

## Concevoir pour les prochains changements

Une architecture peut avoir l'air organisée, avec des dossiers bien rangés et une interface par service, et obliger quand même à mettre une règle métier à jour à quatre endroits. Une structure se juge à ce qu'elle rend facile à changer. Si modifier une remise oblige à ouvrir un contrôleur, un service, un repository, une strategy et un fichier utilitaire, j'aimerais au moins savoir à quoi servent toutes ces couches. Quelques exemples de décisions :

- **Un seul endroit par opération métier.** Quand un changement de plan est implémenté dans un handler HTTP, dans un job en arrière-plan et dans un écran d'admin, chacun avec des règles un peu différentes, on regroupe le tout en une seule opération applicative que les trois appellent. Les handlers ne gardent que la traduction entre leur protocole et cette opération.
- **Des décisions d'autorisation explicites.** Une vérification de rôle copiée à quarante endroits devient une seule policy nommée, appelée depuis les opérations par lesquelles passent tous les points d'entrée. Changer qui peut gérer la facturation, c'est alors un seul changement, avec ses tests.
- **Un SDK tiers isolé.** Quand les types et identifiants d'un fournisseur de paiement se sont répandus jusque dans les composants et les colonnes, chaque mise à jour du SDK devient un projet. Un petit contrat exprimé dans le vocabulaire de l'application, implémenté une seule fois pour ce fournisseur, circonscrit le problème.
- **Des données qui ont un propriétaire.** Un module dont les tables sont requêtées directement par d'autres modules ne peut pas changer son stockage sans les casser. Confier chaque table à un seul module, et obliger les autres à passer par lui, c'est ce qui rend la frontière réelle.
- **Moins de couches là où elles ne servent à rien.** Un service dont les méthodes se contentent de relayer un repository, ou une interface qui recopie une seule classe sans marquer de frontière, peut disparaître. Le code est plus court et plus facile à suivre.
- **Plusieurs implémentations, mais voulues.** Exporter en CSV et en XLSX, ou supporter deux fournisseurs de paiement, est une variation légitime. Elle a sa place derrière un seul contrat, avec un choix fait à un seul endroit, plutôt que dans la même condition répétée partout où la variation compte.

Derrière ces décisions, il y a quelques principes assez simples : séparer les préoccupations, savoir où vit chaque responsabilité et qui en répond, assembler des composants simples plutôt que multiplier les couches, et n'introduire des abstractions que lorsqu'elles facilitent réellement les changements à venir. Bien appliqués, ils donnent souvent un système plus simple et plus petit que celui qu'ils remplacent. Un pattern plaqué sur un problème que le code n'a pas, c'est du code de plus à contourner.

## Garder, refactorer, remplacer ou reconstruire

Il y a rarement une seule bonne stratégie pour toute une application. Ses parties n'ont ni la même qualité, ni la même valeur, ni le même niveau de risque, et la plupart de ces projets gagnent à mélanger les approches, partie par partie :

- **Garder** une partie qui fonctionne, qu'on comprend et qui change rarement, en la protégeant pour que le slop autour ne la gagne pas.
- **Supprimer** le code mort, les fonctionnalités inutilisées et les couches sans responsabilité.
- **Refactorer sur place** quand le comportement est bon, la structure mauvaise, et que des tests peuvent figer le comportement.
- **Réimplémenter un module** quand sa conception est irrécupérable mais que son contrat avec le reste de l'application est clair, ou peut le devenir.
- **Remplacer progressivement l'architecture** quand les fondations (framework, modèle de données, déploiement) ne pourront pas supporter la prochaine étape du produit, mais que celui-ci doit continuer de tourner.
- **Reconstruire** quand il y a peu de code à garder, que le produit est petit ou encore peu utilisé, et que les données peuvent être migrées.

Les critères restent les mêmes : la valeur que cette partie de l'application apporte au métier ; le degré de compréhension de son comportement actuel ; la solidité de son architecture et la maintenabilité de son code ; les risques qu'on prend en la conservant encore quelques mois, notamment pour la sécurité et l'intégrité des données ; ce qui ne doit ni casser ni s'arrêter pendant les travaux ; la direction que doit prendre le produit ; la complexité de la migration des données et des intégrations ; et ce que coûte de conserver l'implémentation actuelle, comparé au coût et au risque de la remplacer.

Réécrire n'est pas un manque de rigueur, et supprimer une abstraction non plus. On a le droit d'arrêter de payer pour des décisions qui n'ont plus de sens. Quand le modèle central est faux, par exemple quand la facturation est rattachée aux utilisateurs alors que l'entreprise facture des organisations, tout le reste repose sur cette erreur, et une reconstruction maîtrisée ou un remplacement progressif avec migration des données coûte souvent moins cher que de refactorer autour. Pour une petite application avec peu d'utilisateurs, repartir sur des bases saines peut même être le chemin le moins coûteux. Ce qui rend une reconstruction dangereuse, c'est de la faire à l'aveugle : sans inventaire de ce que le système fait réellement, sans plan pour ses données, sans moyen de comparer l'ancien et le nouveau comportement avant la bascule. Le refactoring a besoin des mêmes trois choses. Quelle que soit la stratégie retenue pour une partie, préserver le comportement, la connaissance métier et les données demande un vrai travail ; rien de tout cela ne survit par défaut.

Savoir quoi faire, c'est bien. Encore faut-il savoir par quoi commencer. Les secrets qui ont fuité, le contrôle d'accès cassé et la corruption de données se corrigent en premier, a minima, avant tout travail structurel. Pour le reste, on avance par petites étapes, chacune pouvant être livrée indépendamment. On protège l'existant avec des tests et, avant chaque bascule, on prévoit explicitement comment reprendre si elle tourne mal.

## Faire durer les améliorations

Un nettoyage que le prochain cycle peut défaire ne dure pas. Si la codebase offre encore trois façons d'appeler le fournisseur de paiement, la prochaine fonctionnalité en choisira une. Et si rien n'empêche d'aller chercher directement du code dans les entrailles d'un autre module, les frontières finiront par disparaître à force de petits raccourcis.

Les améliorations durent quand elles sont inscrites là où le développement se passe. Les tests protègent les comportements qui comptent, y compris ceux découverts pendant l'état des lieux. Des contrats explicites disent à chaque appelant comment utiliser une capacité. Des capacités réutilisables (une seule façon d'autoriser, une seule façon d'appeler un service externe, une seule façon d'enregistrer un effet de bord) donnent au nouveau code un meilleur modèle à copier que les anciens patterns. Des checks automatisés font échouer le build quand les règles d'architecture les plus importantes sont enfreintes ; celles qu'une machine ne peut pas trancher de façon fiable relèvent de décisions documentées et de la code review.

## Continuer à développer avec l'IA

L'idée n'est pas de se passer de l'IA, mais de lui donner de meilleures bases sur lesquelles travailler. Un agent travaille à partir de ce qu'il voit.

Donnez à un agent une codebase avec quatre mécanismes d'autorisation différents et demandez-lui une nouvelle fonctionnalité. Ne soyez pas trop surpris si vous vous retrouvez avec un cinquième.

Avec un peu de chance, celui-là aura des tests.

Quand chaque responsabilité a un endroit bien identifiable, la même demande peut désigner l'opération à suivre, la policy à appeler, le modèle d'état à étendre et le contrat d'intégration à utiliser. L'agent assemble des capacités existantes au lieu d'en inventer, et la review peut se concentrer sur ce qui est vraiment nouveau. Ces fondations demandent un effort d'ingénierie, et elles donnent aux développeurs comme aux agents un terrain plus prévisible pour implémenter, relire et vérifier les changements.

## L'ingénierie après le prototype

Design patterns, séparation des responsabilités, gestion des dépendances, refactoring, vérification automatisée : tout cela existait bien avant les agents de code. Seul le contexte change.

Je m'attends à ce que de plus en plus d'applications écrites avec l'aide de l'IA arrivent à ce stade : des fonctionnalités qui ont fait leurs preuves, des fondations qui doivent évoluer. Les comprendre, reconstituer leur connaissance métier, améliorer leur architecture, et parfois les reconstruire entièrement pourrait peser plus lourd dans notre métier d'ingénieur logiciel.

Connaître les design patterns et les bonnes pratiques, c'est une chose. Savoir quand les appliquer, quand s'en passer et où ne pas faire de compromis, c'en est une autre. C'est là que l'expérience fait la différence. Cet article ouvre la série *Du vibe coding au génie logiciel*, où j'approfondis ces pratiques.

Si vous avez construit une application avec l'aide de l'IA et souhaitez l'emmener plus loin, je serais ravi de vous aider à en faire l'état des lieux, à la restructurer, la moderniser ou la reconstruire, et à poser les fondations de la suite de son développement.

[N'hésitez pas à me contacter](/contact/).

---

*Références : Fowler, [Refactoring catalog](https://refactoring.com/catalog/) · Cartwright, Horn et Lewis, [Patterns of Legacy Displacement](https://martinfowler.com/articles/patterns-legacy-displacement/) · Evans, "Domain-Driven Design: Tackling Complexity in the Heart of Software" (2003) · Feathers, "Working Effectively with Legacy Code" (2004) · Ford, Parsons et Kua, "Building Evolutionary Architectures" (2017).*

---
layout: post.njk
title: "Reprendre en main un projet né du vibe coding"
description: "Comment j'aborde une application générée avec l'IA dont les fondations ne sont plus adaptées aux besoins : reconnaître les limites de l'architecture existante, s'approprier le code, anticiper les évolutions du produit et décider ce qu'il faut conserver, refactorer, remplacer ou reconstruire."
date: 2026-12-01
tags: [ai, architecture, refactoring, software-modernization]
poster: /assets/content/unslop-a-vibe-coded-project.webp
ogImage: /assets/content/unslop-a-vibe-coded-project.jpg
series: from-vibe-coding-to-software-engineering
order: 1
source_revision: 2066d71d21a200b83d7e8acff74113d81a5eec84
meaning_revision: 52130a9c8a6f

---

> **En bref :** l'IA permet de produire rapidement un logiciel qui fonctionne. Le faire vivre dans la durée, c'est un autre métier. Lorsqu'une application générée avec l'IA commence à répondre à de véritables enjeux métier, il faut préserver son comportement, les règles métier qu'elle renferme et ses données, tout en lui donnant des fondations adaptées à ses futures évolutions. Cela implique d'attribuer chaque responsabilité à une partie clairement identifiée du code, de définir des contrats de référence, de mettre en place des garanties impossibles à contourner et de n'introduire de structure que là où elle facilite réellement les changements. Selon les résultats de l'analyse, on choisit de conserver, de refactorer, de remplacer ou de reconstruire chaque partie de l'application. Les tests, les contrats et les vérifications automatisées permettent ensuite de préserver ces améliorations, que le code soit écrit par des développeurs ou par des agents.

Le vrai problème du vibe coding commence quand ça marche. Un entrepreneur valide son idée en quelques semaines. Une entreprise développe enfin cet outil interne pour lequel elle n'avait jamais trouvé de budget. Les gens commencent à l'utiliser.

Félicitations, vous voilà avec un logiciel à maintenir. Bientôt, il contient des données clients, gère des paiements ou devient indispensable au travail quotidien d'une équipe. Et quelqu'un doit le sécuriser, l'exploiter et le faire évoluer. Écrire du code coûte moins cher qu'avant, et l'IA n'a pas supprimé la dette technique : elle a surtout facilité l'accès au crédit. Garder une application fiable, sécurisée et utile, c'est une autre histoire. Reprendre des applications dont les fonctionnalités ont fait leurs preuves, mais dont personne n'a réellement défini l'architecture ni les garanties, devient donc un travail de plus en plus courant. Le but n'est pas forcément de sauver le code, mais de préserver la valeur du produit et de lui donner des fondations adaptées à ses ambitions.

Un agent fait évoluer une codebase en s'appuyant sur le code existant et en répondant aux instructions qu'on lui donne. Chaque réponse peut sembler pertinente prise isolément. Mais au fil des itérations, on finit parfois par obtenir ce qu'on appelle du « slop » : du code qui fonctionne, avec une architecture que personne n'a choisie. Les agents sont remarquablement efficaces pour mettre en œuvre des décisions d'architecture. Même celles que personne n'a prises. Le slop prend plusieurs formes, souvent au sein d'un même module :

- **Plusieurs réponses à la même question.** Quatre mécanismes de vérification des autorisations, deux clients HTTP, une migration vers un nouvel ORM restée à mi-chemin.
- **Trop peu de structure.** Des handlers HTTP qui valident les données, vérifient les autorisations, interrogent la base de données, facturent et envoient des emails ; des composants qui connaissent les noms des tables.
- **Trop de structure.** Des interfaces qui reproduisent les méthodes d'une seule classe sans matérialiser de véritable frontière ; des services qui se contentent de relayer des appels ; un système de plugins avec un seul plugin.
- **Des dépendances mal maîtrisées.** Des packages ajoutés au fil des prompts, des modules qui accèdent directement aux détails d'implémentation des autres, des imports circulaires.
- **Des garanties absentes.** Une contrainte d'unicité vérifiée uniquement dans le code applicatif, un filtre par tenant qu'il faut penser à appliquer à chaque requête, des effets de bord externes dont la coordination avec les changements d'état de l'application est mal maîtrisée.
- **Des mécanismes incohérents.** Des connexions et des abonnements ouverts mais jamais fermés ; des exceptions levées ici, des erreurs retournées là, ignorées ailleurs.
- **De l'infrastructure réinventée.** Un routeur, un validateur ou un système de traitement des jobs fait maison, alors que le framework fournit déjà ces fonctionnalités.

Comment peut-on reprocher au slop à la fois un manque et un excès de structure ? Les agents reproduisent les conventions du code existant, qui comporte souvent déjà plusieurs couches d'abstraction. Ils peuvent donc aussi bien ajouter des couches que prendre des raccourcis. Dans le premier cas, ça fait sérieux en code review. Le code reste pourtant aussi pénible à faire évoluer, avec quelques fichiers de plus à ouvrir. Entourez une mauvaise décision de suffisamment d'interfaces et quelqu'un finira bien par appeler ça de l'architecture. L'excès et le manque de structure ont la même origine : personne n'a réfléchi à la manière dont le code devrait évoluer.

Reprendre en main un tel produit, c'est en faire une application qu'une équipe peut continuer à faire évoluer. Ce qu'il faut préserver, c'est le comportement du produit, les connaissances métier inscrites dans le code et les données, pas nécessairement le code lui-même. Selon les résultats de l'état des lieux, certaines parties seront conservées, d'autres restructurées, remplacées ou reconstruites. Dans tous les cas, le cœur du travail reste le même : déterminer quelle partie du code assume chaque responsabilité et quel contrat la définit, puis supprimer ce qui entre en concurrence avec ce choix ou le rend ambigu. Attribuer une responsabilité à une seule partie du système ne signifie pas qu'il ne peut y avoir qu'une seule implémentation : les patterns *Strategy* et *Adapter* existent justement pour en permettre plusieurs. Ce qui compte, c'est que cette diversité soit intentionnelle, que les implémentations respectent un même contrat de référence et que le choix entre elles soit centralisé.

```mermaid
flowchart TB
    accTitle: D'une structure subie à une architecture choisie
    accDescr: Avant, deux handlers disposent chacun de leur propre mécanisme de vérification des autorisations et accèdent directement à la base de données, au SDK et aux utilitaires. Après, les points d'entrée appellent des modules de facturation et d'adhésion qui s'appuient sur des contrats explicites et des capacités communes.
    subgraph BEFORE["Avant : structure subie"]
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
    subgraph AFTER["Après : architecture choisie"]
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

*Ce schéma illustre le principe, sans représenter un projet réel : préserver la valeur du produit en remplaçant une structure qui s'est formée au fil des développements par une architecture aux responsabilités et aux contrats clairement définis.*

## Du prototype au produit

Un prototype devient rarement un produit à la suite d'une grande décision stratégique. Ça commence plutôt par un « Au fait, on pourrait ajouter un client de plus ? ».

Un prototype doit démontrer l'intérêt d'une idée. Un produit doit aussi répondre aux contraintes qui en découlent. Prenons quelques situations hypothétiques qui peuvent se présenter dans n'importe quelle application :

- Une fonctionnalité pensée pour un seul utilisateur doit désormais fonctionner dans un contexte multi-tenant, et chaque requête doit être limitée aux données d'une organisation.
- Une opération simple doit désormais gérer des accès concurrents : deux requêtes qui vérifient qu'un abonnement est actif avant de l'annuler peuvent toutes deux aboutir, parce que la vérification et la modification n'ont pas été conçues comme une opération atomique.
- Une intégration jusque-là anodine devient critique : il ne s'agit plus simplement de gérer une erreur d'API, mais d'éviter de débiter un client deux fois, ou de ne pas le débiter du tout.
- Le produit accumule des données sensibles, et la question de savoir qui peut accéder à quelles données n'est plus un simple détail d'interface.
- Plusieurs développeurs, ou plusieurs agents, commencent à modifier la même codebase, et les conventions que seule une personne connaissait ne suffisent plus.

Rien de bien nouveau pour qui a déjà repris un projet après quelques années de développement. Et soyons justes : beaucoup d'applications développées avec l'IA répondent parfaitement à leurs besoins actuels. Ce que l'IA change, c'est surtout la vitesse à laquelle les décisions s'accumulent, et donc le moment où il devient nécessaire de s'y intéresser. Chacune peut être parfaitement raisonnable prise isolément, sans que l'ensemble soit pour autant cohérent. On peut désormais se retrouver avec des problèmes qu'on mettait autrefois des années à se fabriquer.

## Quand les fondations deviennent un frein

Toute codebase contient du code imparfait. Une fonction trop longue ou un helper dupliqué complique surtout la vie de celui qui doit lire ou modifier ce code. Le véritable problème apparaît lorsque la structure freine l'évolution du produit, et cela se mesure au coût des changements :

- Un petit changement métier, comme l'ajout d'une formule tarifaire ou la modification d'une règle de remise, oblige à intervenir dans des parties de l'application qui n'ont a priori rien à voir.
- Personne ne sait quelle implémentation sert de référence : on corrige un bug à un endroit, mais il subsiste ailleurs.
- Du code probablement obsolète reste en place, parce que le supprimer semble plus risqué que de le conserver.
- Les régressions touchent régulièrement les mêmes fonctionnalités : facturation, permissions, notifications.
- Produire du code de plus en plus vite alors que chaque fonctionnalité prend de plus en plus de temps à livrer, c'est quand même une drôle de performance.

La qualité du code n'est pas d'abord une question d'esthétique. Du code qui a l'air propre peut très bien disperser une règle métier dans cinq fichiers, une architecture sophistiquée peut se résumer à un ensemble de couches superflues, et du code tout simple peut être exactement ce qu'il faut. La vraie question est de savoir si l'implémentation répond aux exigences actuelles du produit et permet les évolutions qu'on peut raisonnablement anticiper. Dans le cas contraire, générer davantage de code ne fait qu'accélérer la dégradation : chaque ajout s'inspire du code qui l'entoure, alors que c'est souvent précisément ce code qui pose problème.

## S'approprier le code avant de le restructurer

Restructurer une application qu'on ne comprend pas encore, c'est risquer de remplacer un ensemble de décisions prises par défaut par un autre. Une architecture en apparence plus propre ne ferait alors que donner des noms plus présentables aux mêmes malentendus.

S'approprier un système, c'est le comprendre suffisamment pour pouvoir assumer la responsabilité de son évolution. Cela suppose de savoir ce que fait le code, comment il est organisé aujourd'hui et vers quelle architecture l'équipe souhaite aller. Il ne faut pas confondre l'architecture dont on hérite avec celle qu'on souhaite mettre en place, ni oublier qu'il faut trouver un chemin entre les deux. C'est cette distinction entre architecture observée, architecture cible et architecture de transition que je développe dans *Comprendre le métier avant de repenser l'architecture*. Concrètement, il faut identifier :

- le comportement réel de l'application, y compris les cas particuliers dont dépendent les clients ;
- le modèle métier sur lequel repose l'application, ses règles, ses invariants et leurs raisons d'être, au-delà de la simple organisation du code ;
- les utilisateurs et leurs besoins opérationnels ;
- les données que l'application manipule et les systèmes externes avec lesquels elle communique ;
- les règles à respecter et les garanties à maintenir ;
- les responsabilités déjà présentes dans le code, souvent réparties entre plusieurs implémentations ;
- les évolutions auxquelles le produit devra pouvoir s'adapter.

Le code est la source d'information la plus détaillée dont on dispose, et souvent la seule trace écrite du fonctionnement du métier. Mais il reflète ce qui a été demandé, prompt après prompt, et cela ne correspond pas toujours à ce dont le métier a réellement besoin.

Avant de modifier quoi que ce soit, il faut établir ce que le build, les tests et les vérifications existantes permettent de garantir, ce qu'ils ne couvrent pas et ce qui échoue déjà. *Diagnostiquer une codebase construite avec l'IA* revient en détail sur la manière d'établir cet état de référence. Identifier les points d'entrée de l'application aide à distinguer le code réellement mort de celui qu'on croyait mort, jusqu'à ce qu'on découvre qu'un partenaire l'utilise deux fois par an. Comprendre le modèle métier permet ensuite de déterminer s'il faut réorganiser le code ou revoir la manière dont il représente le métier. Dans le second cas, un refactoring risque de ne pas suffire. Les outils d'analyse et les agents permettent de réaliser rapidement ce travail. Mais avant de prendre des décisions sur cette base, il faut confronter les conclusions de l'analyse au comportement réel de l'application et les valider auprès des personnes qui en connaissent les différentes parties.

## Concevoir en tenant compte des évolutions à venir

Une architecture peut sembler bien organisée, avec des dossiers bien rangés et une interface par service, tout en obligeant à modifier une règle métier à quatre endroits. La pertinence d'une structure se mesure notamment à la facilité avec laquelle elle permet d'apporter des changements. Si modifier une remise oblige à ouvrir un contrôleur, un service, un repository, une strategy et un fichier utilitaire, j'aimerais au moins savoir à quoi servent toutes ces couches. Voici quelques exemples de décisions que l'on peut prendre :

- **Un seul endroit pour définir chaque opération métier.** Lorsqu'un changement de formule tarifaire est implémenté dans un handler HTTP, dans un job en arrière-plan et dans un écran d'administration, chacun avec des règles légèrement différentes, on regroupe ces règles au sein d'une même opération applicative, appelée depuis ces trois points d'entrée. Chaque handler se contente alors d'appeler cette opération en tenant compte des particularités de son point d'entrée.
- **Des règles d'autorisation explicites.** Une vérification de rôle copiée à quarante endroits devient une seule policy clairement identifiée, utilisée par les opérations applicatives auxquelles tous les points d'entrée font appel. Modifier les droits d'accès à la facturation ne nécessite alors qu'un seul changement, accompagné de ses tests.
- **Un SDK tiers isolé du reste de l'application.** Lorsque les types et les identifiants d'un prestataire de paiement se retrouvent jusque dans les composants et les colonnes de la base de données, chaque mise à jour du SDK devient un projet à part entière. Un contrat simple, exprimé dans le vocabulaire de l'application et implémenté par un adaptateur propre à ce prestataire, permet de limiter la portée de ces changements.
- **Des responsabilités clairement définies autour des données.** Un module dont les tables sont directement interrogées par d'autres modules ne peut pas modifier son mode de stockage sans risquer de les casser. Attribuer chaque table à un module et imposer aux autres de passer par celui-ci pour y accéder, c'est ce qui permet de faire respecter cette frontière.
- **Moins de couches là où elles ne servent à rien.** Un service dont les méthodes se contentent de relayer les appels à un repository, ou une interface qui reproduit les méthodes d'une seule classe sans matérialiser de véritable frontière, peut disparaître. Le code devient plus court et plus facile à suivre.
- **Plusieurs implémentations, par choix.** Proposer des exports en CSV et en XLSX, ou prendre en charge deux prestataires de paiement, répond à un besoin légitime. Plutôt que de répéter les mêmes conditions partout où ce choix intervient, on définit un contrat commun aux différentes implémentations et on centralise la sélection de celle à utiliser.

Derrière ces décisions, on retrouve quelques principes assez simples : séparer les préoccupations, déterminer clairement où se situe chaque responsabilité, privilégier l'assemblage de composants simples plutôt que la multiplication des couches, et n'introduire des abstractions que lorsqu'elles facilitent réellement les évolutions à venir. Bien appliqués, ces principes conduisent souvent à un système plus simple et moins volumineux qu'au départ. Un design pattern appliqué à un problème qui n'existe pas, c'est du code supplémentaire avec lequel il faudra composer.

## Garder, refactorer, remplacer ou reconstruire

Il existe rarement une seule bonne stratégie pour l'ensemble d'une application. Ses différentes parties n'ont ni la même qualité, ni la même valeur, ni le même niveau de risque. Dans la plupart de ces projets, il est donc préférable de combiner plusieurs approches :

- **Conserver** une partie qui fonctionne, dont on comprend le comportement et qui évolue rarement, en la protégeant des problèmes structurels qui touchent le reste de l'application.
- **Supprimer** le code mort, les fonctionnalités inutilisées et les couches qui n'assument aucune responsabilité particulière.
- **Refactorer sur place** lorsque le comportement est correct, mais que la structure ne l'est pas, et que des tests permettent de préserver ce comportement.
- **Réimplémenter un module** lorsqu'il n'est pas raisonnable de conserver sa conception actuelle, mais que son contrat avec le reste de l'application est clair ou peut être clarifié.
- **Remplacer progressivement l'architecture** lorsque les fondations (framework, modèle de données, déploiement) ne permettront pas de répondre aux futurs besoins du produit, mais que celui-ci doit continuer à fonctionner.
- **Reconstruire** lorsqu'il y a peu de code à conserver, que le produit est de petite taille ou encore peu utilisé, et que ses données peuvent être migrées.

Pour choisir entre ces approches, les critères restent les mêmes : la valeur métier de la partie concernée, notre compréhension de son comportement actuel, la solidité de son architecture et la maintenabilité de son code. Il faut également évaluer les risques liés à sa conservation, notamment en matière de sécurité et d'intégrité des données, ainsi que les fonctionnalités et les services qui doivent rester opérationnels pendant les travaux. Enfin, il faut tenir compte de la direction que doit prendre le produit, de la complexité de la migration des données et des intégrations, et comparer le coût de la conservation de l'implémentation actuelle au coût et aux risques de son remplacement.

Réécrire du code n'est pas un manque de rigueur, et supprimer une abstraction non plus. On a le droit d'arrêter de payer pour des décisions qui n'ont plus de sens. Lorsque le modèle métier central est incorrect, par exemple quand la facturation est rattachée aux utilisateurs alors que l'entreprise facture des organisations, tout le reste repose sur cette erreur. Une reconstruction maîtrisée ou un remplacement progressif accompagné d'une migration des données coûte alors souvent moins cher que de multiplier les refactorings pour contourner le problème. Pour une petite application avec peu d'utilisateurs, repartir sur des bases saines peut même être la solution la moins coûteuse.

Ce qui rend une reconstruction dangereuse, c'est de la faire à l'aveugle : sans inventaire du comportement réel du système, sans plan de migration de ses données, sans moyen de comparer l'ancien et le nouveau comportement avant la bascule. Ces trois éléments sont tout aussi nécessaires lors d'un refactoring. Quelle que soit la stratégie retenue, préserver le comportement, la connaissance métier et les données demande un véritable travail. Rien de tout cela ne se conserve automatiquement.

Savoir quoi faire, c'est bien. Encore faut-il savoir par quoi commencer. Les fuites de secrets, les failles de contrôle d'accès et les problèmes de corruption de données doivent être traités en priorité, avant même d'entamer les travaux structurels. Pour le reste, on avance par petites étapes, chacune pouvant être livrée indépendamment. On protège l'existant avec des tests et, avant chaque bascule, on prévoit explicitement une procédure de reprise en cas de problème.

## Faire durer les améliorations

À quoi bon restructurer une application si le prochain cycle de développement peut réduire ce travail à néant ? Si la codebase propose encore trois façons d'appeler le prestataire de paiement, on risque d'en choisir une un peu au hasard pour la prochaine fonctionnalité. Et si rien n'empêche un module d'accéder directement aux détails d'implémentation d'un autre, les frontières finiront par disparaître à force de petits raccourcis.

Pour que les améliorations durent, elles doivent faire partie intégrante du processus de développement. Les tests protègent les comportements qui comptent, y compris ceux découverts pendant l'état des lieux. Des contrats explicites définissent la manière dont chaque capacité peut être utilisée. Des mécanismes réutilisables, qu'il s'agisse de vérifier une autorisation, d'appeler un service externe ou d'enregistrer un effet de bord, donnent aux développeurs et aux agents de meilleurs exemples à suivre que les anciennes implémentations. Des vérifications automatisées font échouer le build lorsque les règles d'architecture les plus importantes ne sont pas respectées. Quant aux règles dont le respect ne peut pas être vérifié de manière fiable par une machine, elles doivent faire l'objet de décisions documentées et être prises en compte lors des code reviews.

## Continuer à développer avec l'IA

L'idée n'est pas de se passer de l'IA, mais de lui donner de meilleures bases sur lesquelles travailler. Un agent travaille à partir de ce qu'il voit.

Donnez à un agent une codebase avec quatre mécanismes d'autorisation différents et demandez-lui de développer une nouvelle fonctionnalité. Ne soyez pas trop surpris si vous vous retrouvez avec un cinquième.

Avec un peu de chance, celui-là aura des tests.

Lorsqu'on sait où se trouve chaque responsabilité dans le code, on peut préciser dans cette même demande l'opération applicative à utiliser, la policy à appeler, le modèle d'état à étendre et le contrat d'intégration à respecter. L'agent peut alors s'appuyer sur les capacités existantes plutôt que d'en inventer de nouvelles, et la code review peut se concentrer sur ce qui change réellement. Mettre en place ces fondations demande un travail d'ingénierie, mais elles permettent ensuite aux développeurs comme aux agents d'implémenter, de relire et de vérifier les changements avec moins de surprises.

## L'ingénierie après le prototype

Design patterns, séparation des responsabilités, gestion des dépendances, refactoring, vérification automatisée : tout cela existait bien avant les agents de code. Seul le contexte change.

Je m'attends à ce que de plus en plus d'applications développées avec l'aide de l'IA arrivent à ce stade : leurs fonctionnalités ont fait leurs preuves, mais leurs fondations doivent évoluer. Comprendre ces applications, retrouver et formaliser les règles métier qu'elles renferment, améliorer leur architecture et, parfois, les reconstruire entièrement pourrait prendre une place de plus en plus importante dans notre métier d'ingénieur logiciel.

Connaître les design patterns et les bonnes pratiques, c'est une chose. Savoir quand les appliquer, quand s'en passer et sur quoi ne pas faire de compromis, c'en est une autre. C'est là que l'expérience fait la différence. Cet article ouvre la série *Du vibe coding au génie logiciel*, dans laquelle j'approfondis ces pratiques.

Si vous avez construit une application avec l'aide de l'IA et souhaitez la faire évoluer, je serais ravi de vous accompagner dans l'analyse de l'existant, sa restructuration, sa modernisation ou sa reconstruction, et de vous aider à poser les fondations nécessaires à la poursuite de son développement.

[N'hésitez pas à me contacter](/contact/).

---

*Références : Fowler, [Refactoring catalog](https://refactoring.com/catalog/) · Cartwright, Horn et Lewis, [Patterns of Legacy Displacement](https://martinfowler.com/articles/patterns-legacy-displacement/) · Evans, "Domain-Driven Design: Tackling Complexity in the Heart of Software" (2003) · Feathers, "Working Effectively with Legacy Code" (2004) · Ford, Parsons et Kua, "Building Evolutionary Architectures" (2017).*

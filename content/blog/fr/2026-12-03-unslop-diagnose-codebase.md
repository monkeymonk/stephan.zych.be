---
layout: post.njk
title: "Diagnostiquer une codebase construite avec l'IA"
description: "Ce que je cherche avant de décider quoi garder, refactorer, remplacer ou reconstruire dans une codebase construite avec l'IA : code mort, implémentations concurrentes, dépendances encombrantes, couplage et garanties manquantes, et les preuves qui les confirment."
date: 2026-12-03
tags: [ai, refactoring, software-modernization, tooling]
poster: /assets/content/unslop-diagnose-codebase.webp
ogImage: /assets/content/unslop-diagnose-codebase.jpg
series: from-vibe-coding-to-software-engineering
order: 2
---

> **En bref :** Avant de décider quoi garder, refactorer, remplacer ou reconstruire dans une application écrite avec l'IA, je commence par comprendre ce qu'elle fait réellement. Je recense ses points d'entrée, puis je recherche le code mort, les implémentations concurrentes, les dépendances redondantes et le couplage. Je cherche aussi les fonctionnalités qui semblent terminées mais ne le sont pas et les garanties que personne ne fait respecter. Rien de tout cela n'est propre à l'IA, mais développer prompt après prompt, sans cadre ni vérification, peut laisser ces problèmes s'accumuler sans qu'on s'en rende compte. Les outils donnent des pistes, qui restent des hypothèses tant qu'elles n'ont pas été vérifiées. Avant de supprimer du code, il faut des preuves à la hauteur du risque. Les décisions se prennent partie par partie, selon des critères explicites. Vous retrouverez les étapes du diagnostic à la fin de l'article, sous forme de guide pratique.

Pour garder la démarche sous la main : [Référence : le diagnostic pas à pas](#r-f-rence-le-diagnostic-pas-pas).

Lancez un détecteur de code mort sur une application écrite à coups de prompts et il vous sort une jolie liste de fichiers que personne n'importe. Disons que `app/billing/page.tsx` en fait partie. Personne ne l'importe, et pourtant tous les clients qui ouvrent l'écran de facturation s'en servent, parce que le framework le trouve grâce à son chemin. Un peu plus loin, `jobs/renewals.ts` a l'air tout aussi orphelin, jusqu'à ce que quelqu'un déniche l'entrée cron, dans le dépôt d'infrastructure, qui le lance toutes les nuits. Le rapport dit vrai : il liste ce que l'outil n'a pas pu atteindre depuis les points d'entrée qu'il connaît. Ça n'a rien à voir avec « l'application n'en a plus besoin ».

Cet écart entre ce que signale un outil et le fonctionnement réel de l'application, c'est l'essentiel du diagnostic. Rien de ce qui suit n'est propre au code construit avec l'IA : tous ces problèmes existent dans un logiciel écrit entièrement à la main. Ce qui change, c'est la vitesse à laquelle ils s'accumulent et la facilité avec laquelle ils passent inaperçus. Sans cadre architectural, sans contexte conservé d'une session à l'autre et sans vérification efficace, chaque prompt peut produire quelque chose de raisonnable pris isolément. La session suivante peut ignorer les décisions prises lors des précédentes, sans que personne vérifie que l'ensemble tient encore debout. Le résultat peut très bien fonctionner tout en étant difficile à modifier : plusieurs réponses à la même question, du code dont personne ne sait s'il sert encore, des écrans qui ont l'air finis sans être branchés sur quoi que ce soit, des règles que seuls certains chemins respectent. Chaque outil trouve un type de problème, et aucun ne sait sur quelle implémentation repose réellement le métier. Je pars donc des points d'entrée de l'application, et chaque constat reste une hypothèse tant qu'une preuve ne l'a pas confirmé.

Cet article fait partie de la série *Du vibe coding au génie logiciel*. Le premier volet, *Reprendre en main un projet né du vibe coding*, décrit la transformation dans son ensemble.

## Partir des points d'entrée, pas des dossiers

Avant de faire confiance au moindre analyseur, il me faut un point de départ stable : j'établis la baseline. J'installe les dépendances conformément au manifeste et au lockfile, après avoir vérifié que ce dernier correspond bien au gestionnaire de packages annoncé. Je compare les versions du runtime et du framework avec celles qu'attend le code, puis je lance le build, le type checker, le linter et les tests existants, en notant ce qui échoue déjà. Certains tests ou builds peuvent déjà échouer à votre arrivée. Si on ne les note pas, on risque de se voir reprocher une casse qui existait déjà, ou de s'en servir comme excuse. Notez aussi si l'application démarre : pour recueillir les preuves d'exécution dont je parlerai plus loin, encore faut-il avoir quelque chose à lancer. La partie 6, *Refactorer, remplacer ou reconstruire : moderniser un produit en production*, revient sur cette baseline pour comparer le comportement avant et après un changement.

Pour savoir si du code est atteignable, il faut d'abord une bonne liste de points d'entrée. Avant de lancer le moindre outil, notez comment l'application est lancée ou appelée :

- Les routes HTTP et les handlers RPC, webhooks inclus.
- Les jobs planifiés (cron) et les workers qui traitent les messages d'une queue.
- Les commandes CLI et les scripts ponctuels encore exécutés.
- Les conventions de framework qui chargent du code par son nom : routage par fichiers, registres de plugins, conteneurs d'injection de dépendances configurés par chaînes de caractères, hooks de cycle de vie de l'ORM, templates.
- Les triggers et fonctions de la base de données, et tout ce qui écrit dans les mêmes tables sans passer par l'application.

L'analyse statique ne voit que ce qu'elle sait modéliser, et chaque point de la liste peut lui échapper. Knip fournit des plugins pour les conventions de nombreux frameworks, mais un handler résolu depuis un conteneur par une chaîne construite à l'exécution, une entrée cron dans le code d'infrastructure ou un endpoint qu'un partenaire appelle deux fois par an peuvent tous sembler inutilisés.

Même angle mort pour ce que le framework découvre tout seul (routage par fichiers, pages et layouts, scripts, code généré, hooks de plugins) : un simple scan d'imports ne suffit pas à le détecter. Il faut un adaptateur qui connaisse les conventions du framework. Pour savoir si du code est atteignable, on part des points d'entrée et on suit les appels. Un simple grep ne suffit pas : un import jamais utilisé suffit à faire croire qu'un fichier est référencé, et un import dans un fichier inatteignable ne rend pas le code importé vivant pour autant.

Le nom d'un dossier renseigne éventuellement sur ce qu'on comptait y mettre, pas sur ce qu'il contient : un `legacy/` peut abriter le code qui effectue les versements, un `billing/` peut ne contenir qu'une fonction de formatage de dates. Si du code semble mort, il faut encore vérifier qu'aucun de ces points d'entrée ne permet de l'atteindre et, quand le risque le justifie, confronter cette hypothèse à des traces d'exécution : logs d'accès, historique des jobs, couverture mesurée sur une exécution proche de la production.

## Que chercher et comment le trouver ?

| Problème | À quoi ça ressemble | Comment le détecter |
|---|---|---|
| Code mort et inatteignable | Fichiers, exports ou routes que rien n'appelle | [Knip](https://knip.dev/) (TS/JS), [Vulture](https://github.com/jendrikseipp/vulture) (Python), l'analyse de code inutilisé de Psalm ou PHPStan avec une extension de code mort comme celle de ShipMonk (PHP) ; le résultat est une liste de candidats, à confirmer avec les points d'entrée, les logs et la couverture |
| Dépendances inutilisées | Packages qu'aucun fichier source ne semble importer | Knip, [deptry](https://deptry.com/) (Python), [composer-unused](https://github.com/composer-unused/composer-unused) (PHP) ; des candidats seulement (voir plus loin) |
| Dépendances redondantes | Plusieurs packages utilisés pour un même besoin | Revue des dépendances du manifeste, regroupées par besoin (voir plus loin) |
| Logique dupliquée | La même logique copiée avec des variables renommées | [jscpd](https://github.com/kucherenko/jscpd) (clones dont les identifiants diffèrent, avec `--ignore-identifiers`, disponible depuis jscpd 5.2) ; grep sur les termes du domaine |
| Implémentations concurrentes | Deux styles de validation, deux stores d'état, trois vérifications de permissions | Rechercher chaque variante avec `grep` et compter ses points d'appel |
| Dépendances circulaires | Le module A importe B qui importe A | [dependency-cruiser](https://github.com/sverweij/dependency-cruiser) ou madge (TS) ; [Import Linter](https://import-linter.readthedocs.io/) (Python), [Deptrac](https://deptrac.github.io/deptrac/) (PHP) une fois les modules déclarés |
| Couplage excessif et « shotgun surgery » | Un changement métier touche huit fichiers dans des dossiers sans rapport | Fan-in/fan-out depuis un graphe de dépendances ; analyse de co-modification (*co-change*) à partir de l'historique git, comme piste à creuser |
| God objects | `UserService` avec 60 méthodes et 15 dépendances injectées | Longueur du fichier, nombre de méthodes, paramètres du constructeur, churn |
| Feature envy | Une fonction calcule surtout à partir des données d'un autre objet | Méthodes qui prennent une entité et appellent cinq de ses getters |
| Primitive obsession | `amount: number`, `currency: string`, `status: string` passés partout | Groupes de paramètres répétés ; chaînes littérales comparées dans des conditions |
| Abstractions inutiles | Méthodes qui ne font que relayer, points d'extension que personne n'utilise, interfaces qui recopient une seule classe sans marquer de frontière | Graphe d'appels ; nombre d'implémentations par interface, puis jugement au cas par cas |
| Fonctionnalités du framework réinventées | Routeur, validation de requêtes, gestion de session, boucle de retry ou de jobs maison | Comparer `lib/` et `utils/` à la documentation du framework |
| Approches abandonnées | La moitié des modèles sur un nouvel ORM, un dossier `v2/`, un feature flag bloqué à 100 % | Les deux styles d'import présents ; flags jamais basculés |
| Implémentations incomplètes ou factices | Une barre de recherche sans vrai backend, un bouton dont le handler est vide, un chemin de production qui renvoie des données en dur, un gestionnaire d'erreur qui annonce un succès | Lire ce qu'appelle réellement chaque action de l'interface ; chercher dans les chemins de production les stubs, mocks, valeurs en dur et fallbacks qui avalent les erreurs ; les noms et l'analyse statique ne donnent que des pistes |
| Chemins fonctionnels déconnectés ou cassés | Un endpoint qu'aucun écran n'appelle, un écran dont l'action n'aboutit à rien, un workflow qui s'arrête à mi-chemin, des fonctionnalités qui marchent séparément mais plus lorsqu'on les enchaîne | Recouper routes, services et écritures en base ; suivre un appel à travers chaque frontière ; exécuter un scénario représentatif de bout en bout |
| Contrôle d'accès et protection des données absents ou incohérents | Autorisation vérifiée sur certaines routes seulement, entrées validées dans le formulaire mais pas dans l'API, données sensibles dans les logs ou les réponses | Par responsabilité : suivre le chemin d'exécution et le comparer aux autres chemins qui font le même travail ; tester avec un utilisateur qui n'a pas les droits et des entrées mal formées |
| Garanties d'intégrité et de gestion des pannes absentes ou incohérentes | Une écriture en plusieurs étapes sans transaction, un webhook rejoué qui facture deux fois, des échecs avalés, des mises à jour concurrentes qui s'écrasent, aucune trace de qui a modifié quoi | Par responsabilité : se demander ce qui doit rester vrai quand l'appel est répété, échoue à mi-parcours ou s'exécute en parallèle, puis lire et tester ce chemin |

Avant de transformer les résultats de ces analyses en tâches, quelques précautions s'imposent. Un lien de dépendance que le graphe signale entre deux modules est une observation, pas une violation, tant qu'aucune règle d'architecture approuvée ne l'interdit. Sans cette règle, c'est un fait à noter, pas une raison de refactorer. La duplication demande la même prudence : du code qui se ressemble ne porte pas forcément la même responsabilité. Des fixtures, du code généré ou deux logiques différentes exprimées par du code similaire peuvent donner des résultats que jscpd ne sait pas distinguer d'une véritable duplication de logique. Les résultats de chaque outil ne valent que pour le périmètre qu'il a réellement analysé : vérifiez quels langages, fichiers et répertoires il a couverts, ce qu'il a exclu, et si les adaptateurs nécessaires à cette stack (ORM, templating, routage) ont bien été exécutés. Un résultat jscpd dépend aussi de la version : `--ignore-identifiers` n'existe pas avant la 5.2, et depuis la 5.4.2, le comportement par défaut n'associe que des noms renommés de façon cohérente (`--ignore-identifiers=blind` associe n'importe quel nom à n'importe quel autre).

Un agent produit facilement plusieurs de ces problèmes quand il travaille sans assez de contexte ni de cadre. Si on lui demande une validation, il recopie le style des fichiers qu'il voit. Si on lui demande un calcul de date, il ajoute un package sans remarquer que le projet en a déjà un. Pour une nouvelle fonctionnalité, il peut ajouter une implémentation à côté de l'ancienne plutôt que de l'étendre, ou créer une interface dont personne n'avait besoin et qui n'a qu'une seule implémentation. Un refactoring commencé dans une session reste à moitié fait dans la suivante, qui n'en a jamais entendu parler. Et des tests écrits à partir de l'implémentation vérifient souvent ce que fait le code plutôt que ce qu'attend le métier : ils restent verts alors que le comportement est faux. Chacun de ces choix se défend localement. Ce qui manque, c'est le contexte, le cadre et la vérification qui les rendraient cohérents entre eux.

Les implémentations concurrentes ne se résument pas à une ligne du tableau : c'est là que se cachent les contradictions. Compter les points d'appel de chaque variante dit laquelle domine, pas laquelle a raison. Imaginons trois vérifications de permissions, appelées respectivement à quarante, douze et deux endroits. Celle qui n'a que deux points d'appel est peut-être une expérience abandonnée, ou la seule qu'utilisent les routes de paiement. Tout le travail consiste à comprendre qui appelle quoi et pour faire quoi.

Deux analyses de l'historique git aident à savoir par où commencer. Une **carte des hotspots** combine deux mesures. `git log --format= --name-only | sort | uniq -c | sort -rn` compte le nombre de commits dans lesquels apparaît chaque chemin. Ce n'est qu'une fréquence : un petit fichier de configuration ou un lockfile peut arriver en tête, les commits de merge ne listent aucun fichier par défaut, l'historique d'un fichier renommé se coupe en deux et les fichiers supprimés figurent quand même dans la liste. Croisez cette fréquence avec la taille ou la complexité (nombre de lignes ou complexité cyclomatique donnée par un linter). Du code mal fichu auquel personne ne touche peut attendre. En revanche, si chaque nouvelle fonctionnalité vous oblige à mettre les mains dedans, le restructurer sera probablement bien plus rentable. La **co-modification** (*co-change*) liste les fichiers qui apparaissent de façon répétée dans les mêmes commits. C'est peut-être le signe que ces fichiers partagent une responsabilité, mais ce n'est pas une preuve : des fichiers changent aussi ensemble à cause d'un couplage qu'on veut justement supprimer, ou parce qu'un commit a mélangé des travaux sans rapport. Ces regroupements donnent des pistes pour définir les frontières des modules, sans les déterminer à eux seuls.

## Chercher ce qui manque, pas seulement ce qui est là

Le tableau ci-dessus cherche surtout ce qui ne devrait pas être là. Ses quatre dernières lignes cherchent l'inverse : ce qui semble exister sans fonctionner et les garanties que le code devrait offrir mais n'offre pas. Une page de recherche peut s'afficher et interroger un endpoint qui renvoie une liste en dur. Un bouton « Enregistrer » peut avoir un handler vide. Un bloc `catch` peut logger l'erreur et répondre 200. Un handler de webhook peut marcher jusqu'au jour où le fournisseur rejoue l'appel. Les fonctionnalités peuvent marcher isolément et poser problème une fois enchaînées dans un vrai parcours utilisateur : l'inscription crée l'utilisateur mais n'envoie jamais l'email dont dépend la première connexion.

Une implémentation suspecte ne suffit pas à établir qu'une exigence n'est pas satisfaite. Un endpoint sans appelant interne sert peut-être un partenaire, un placeholder est peut-être voulu, et un nom qui contient `mock` ou un `TODO` ne prouve rien dans un sens ni dans l'autre. Les noms et l'analyse statique seuls ne peuvent pas établir qu'une fonctionnalité est incomplète, puisque cela dépend de ce qu'elle devait faire. Quand l'exigence et le chemin d'exécution sont connus, suivre le code peut montrer précisément où ça s'arrête. En pratique, je recoupe les actions de l'interface, les routes, les services et les opérations de persistance. Je suis les appels d'un bout à l'autre (du front à l'API, de l'API à la queue, de la queue au worker), j'examine les stubs, les valeurs en dur et les fallbacks, puis, quand c'est possible, j'exécute un scénario représentatif de bout en bout. Pour savoir si le comportement observé est suffisant, je le confronte aux exigences, à la documentation ou à ce qu'attendent les utilisateurs. Pas question d'inventer une attente pour pouvoir déclarer qu'il manque quelque chose. Le diagnostic consigne la lacune et la preuve ; comprendre ce dont le métier a besoin, c'est le travail de la partie 3, *Comprendre le métier avant de repenser l'architecture*.

Pour les garanties, c'est pareil. Authentification, autorisation, validation des entrées, délimitation des transactions, idempotence, propagation des erreurs, gestion de la concurrence, traçabilité, traitement des données sensibles, retries et reprise après panne : les garanties nécessaires et le niveau d'exigence pour chacune dépendent de ce que fait l'application et de son contexte d'exploitation. Ce n'est pas un audit de sécurité, et l'absence d'un mécanisme n'est pas automatiquement un défaut : un prototype utilisé par trois collègues et un flux de paiement n'ont pas les mêmes besoins. Un détecteur trouve très bien un bloc copié. Certains analyseurs savent signaler un contrôle manquant, mais seulement par rapport à une règle que quelqu'un a énoncée, par exemple « chaque route passe par une vérification d'autorisation ». Pour trouver une garantie manquante, il faut d'abord savoir laquelle on attend, ce qui suppose de comprendre la responsabilité, le chemin d'exécution et le risque. Je pars donc des responsabilités qui manipulent de l'argent, touchent à des données personnelles ou modifient un état de façon irréversible, et je me demande ce qui doit rester vrai quand l'appel est répété, échoue à mi-parcours, s'exécute deux fois en même temps ou vient du mauvais utilisateur. Je vérifie ensuite que tous les chemins qui assurent cette responsabilité respectent la garantie attendue. Le cas classique, c'est le contrôle présent sur une route et absent de sa jumelle. Si le diagnostic révèle un problème urgent (une fuite de données, une écriture non protégée, une corruption en cours), on le signale et on stabilise la situation tout de suite, sans attendre la fin du diagnostic.

## Utiliser l'IA pour l'inventaire

Un agent est très bon pour le travail fastidieux : lister la vérification d'autorisation qu'utilise chaque route handler, chaque endroit qui envoie un email, chaque fonction qui calcule la même chose sous un autre nom. Demandez-lui des inventaires, pas des opinions, en exigeant le fichier et le numéro de ligne pour chaque entrée. « Liste chaque écriture dans la table `subscriptions` en indiquant son emplacement (fichier:ligne) » donne quelque chose de vérifiable ; « Est-ce que le code de facturation est bien conçu ? » ne donne qu'un avis.

Distinguer ce qui est établi de ce qui ne l'est pas encore ne suffit pas toujours. Le statut d'un constat répond à deux questions : est-ce vrai ? Faut-il agir ? Une **hypothèse** reste à vérifier (« la route `/api/v1/export` semble inutilisée »). Une fois qu'on dispose de suffisamment de preuves, on peut la classer dans l'une des trois catégories suivantes : un **constat à traiter** (vrai, et qui mérite une action), une **observation sans conséquence** (vraie, mais rien à faire : deux services qui appellent la même API interne, c'est voulu) ou un **faux positif** (une lecture plus attentive le dément). Les preuves à réunir dépendent du risque : résultats d'un outil, lecture du code et des appelants, traces d'exécution, réponse d'un responsable.

Gardez ce statut séparé de la décision sur la suite à donner. On peut avoir confirmé un problème sans avoir encore décidé comment le résoudre. Il reste alors un constat à traiter, avec une stratégie proposée et une question encore ouverte. Ne pas savoir quoi faire, ce n'est pas ne pas savoir si c'est vrai.

Le résumé d'un agent est une hypothèse par défaut ; ses références fichier:ligne permettent de vérifier ce qu'il avance et de le reclasser. L'inventaire devient intéressant là où ses entrées se contredisent : quand l'agent liste trois vérifications de permissions, la bonne question est de savoir laquelle est utilisée par le code qui effectue les opérations financières.

## Consolider les dépendances redondantes

Les packages inutilisés sont généralement plus faciles à repérer, mais il reste à vérifier qu'ils le sont vraiment. Les outils ci-dessus fournissent des candidats, et un package peut être utilisé sans qu'aucun import ne soit visible : par une convention de framework, un plugin, un fichier de config, une commande CLI lancée depuis un script, du code généré, une résolution à l'exécution ou l'infrastructure. Vérifiez ces usages avant de supprimer quoi que ce soit. Les packages redondants sont plus retors, parce que chacun est utilisé : axios, ky et `fetch` ; Zod dans les formulaires et Yup dans l'API ; Moment, date-fns et Day.js ; deux bibliothèques de composants. Chacun fonctionne. À force de les accumuler, on se retrouve avec plusieurs modèles d'erreur, plusieurs jeux de messages de validation, et davantage de code à livrer, à patcher et à comprendre.

1. **Faire l'inventaire par besoin, pas par package.** Regroupez les dépendances du manifeste par catégorie : HTTP, validation, dates, état, UI et tests, et repérez les groupes qui ont plus d'une entrée. Comptez aussi les équivalents écrits à la main (`lib/http.ts`) et les fonctionnalités de la plateforme qui rendent un package superflu (`fetch`, `structuredClone`, `Intl`).
2. **Trouver les consommateurs.** Cherchez les imports avec grep, ou demandez à dependency-cruiser quels modules atteignent chaque package (`--reaches`). Notez quelles fonctionnalités chaque consommateur utilise ; il est facile de migrer un consommateur qui n'utilise qu'un intercepteur axios.
3. **Choisir selon les besoins :** support du runtime et des navigateurs, maintenance et licence, types, taille du bundle, ce qu'attend le framework, et nombre de consommateurs déjà présents dans le projet pour chaque option. Notez la décision et sa raison en une ou deux phrases.
4. **Migrer les consommateurs** module par module, derrière un petit wrapper ou avec un codemod.
5. **Supprimer** le package obsolète, avec ses types, sa configuration et ses wrappers.
6. **Faire respecter la décision.** La règle `no-restricted-imports` d'ESLint peut refuser le package interdit avec un message qui nomme son remplaçant ; une règle dependency-cruiser peut interdire `^node_modules/(axios|moment)/` (ancrée, pour ne pas attraper `axios-retry` par hasard) ; un code owner sur le manifeste permet de soumettre chaque ajout de dépendance à une revue.

La dernière étape ne relève plus du diagnostic. Comprendre l'existant et prendre une décision, c'est une chose. Faire en sorte qu'elle soit respectée au fil des prochains prompts en est une autre, sur laquelle je reviendrai plus tard dans la série.

Si votre projet se retrouve avec trois bibliothèques de dates, il y a peu de chances que quelqu'un ait consciemment pris cette décision. Un agent à qui l'on demande un calcul de date risque simplement d'utiliser le package qu'il connaît le mieux, faute de savoir ce que le projet utilise déjà.

## Désencombrer avant de restructurer

Supprimer le code mort vérifié, les dépendances inutilisées ou remplacées et les feature flags qui n'ont plus lieu d'être, c'est l'amélioration la moins chère qui soit, et ça réduit d'autant l'ampleur des travaux qui suivent. Faites-le dans des commits à part, séparés des changements de comportement : la revue est plus simple, l'origine d'une éventuelle régression est plus facile à identifier et on peut annuler la suppression plus facilement.

Les preuves à réunir dépendent de ce que la suppression risque de casser. Le résultat brut d'un détecteur n'est qu'une liste de candidats. Une analyse d'atteignabilité vérifiée va plus loin : l'outil comprend le langage et le framework, on lui a donné les vrais points d'entrée, le code est interne, et rien de dynamique ou d'externe ne peut l'atteindre. Pour une fonction privée, ça suffit, sans période d'attente. Pour tout ce qu'un partenaire, un job planifié ou un événement métier rare pourrait atteindre, l'analyse statique seule ne suffit pas. Là, on instrumente d'abord : on ajoute un avertissement facile à repérer dans les logs lorsque le code suspect s'exécute, puis on déploie. Une trace montre que le chemin s'exécute, même si un health check ou un robot peut aussi la déclencher. Ne rien voir passer est un indice, pas une preuve d'inutilité. Et cet indice ne vaut que pour la période observée. Selon le risque, il faudra le confronter à ce que dit le responsable de la fonctionnalité et à ce que montre la lecture des appelants. La facturation de fin d'année, une restauration après sinistre, un export annuel pour un partenaire ou un chemin d'erreur peuvent rester inutilisés pendant des mois : choisissez la durée d'observation d'après le calendrier métier et le risque, et demandez confirmation au responsable de la fonctionnalité avant de supprimer. Le contrôle de version permet de récupérer le code supprimé, pas les données que ce code aurait écrites.

Des tests qui passent ne comptent que pour ce qu'ils couvrent et vérifient. Une suite qui n'a jamais exécuté le chemin supprimé ne peut pas remarquer sa disparition, et un résultat inchangé ne montre pas que le comportement est préservé. Ajoutez une vérification ciblée du comportement que la suppression pourrait affecter.

## Décider quoi garder, refactorer, remplacer ou reconstruire

L'inventaire fournit aussi les éléments nécessaires pour choisir une stratégie de modernisation. On adopte rarement la même stratégie pour toute l'application. La plupart des projets de ce type s'en sortent mieux avec un mélange : garder les parties saines, refactorer celles dont le comportement est correct mais dont la structure pose problème, et remplacer celles où ni l'un ni l'autre ne mérite d'être conservé.

| Stratégie | Convient quand | Risque principal |
|---|---|---|
| Garder | On comprend la partie concernée, elle répond aux besoins connus, les risques qui subsistent sont acceptables et rien ne justifie d'intervenir maintenant | La laisser sans garde-fou : le slop du reste de l'application finit par s'y propager |
| Supprimer | Code mort, fonctionnalités inutilisées, couches sans responsabilité | Points d'entrée cachés (voir ci-dessus) |
| Refactorer en place | Le comportement est correct, mais la structure pose problème ; des tests peuvent figer ce comportement | Des appelants qui restent longtemps à moitié migrés |
| Réimplémenter un module | La conception du module est irrécupérable, mais son contrat avec le reste est clair ou peut le devenir | Un comportement que personne n'avait documenté et qu'on oublie |
| Remplacer progressivement l'architecture | Les fondations (framework, modèle de données, déploiement) ne permettront pas de répondre aux prochains besoins du produit, mais il doit continuer à tourner | Une architecture transitoire qui n'est jamais retirée |
| Reconstruire | Peu de code mérite d'être gardé, le produit est petit ou encore peu utilisé, et les données peuvent être migrées | Sous-estimer ce que fait l'ancien système ; une longue période sans livrer de fonctionnalités |

Je m'appuie toujours sur les mêmes critères : la solidité de l'architecture existante ; les exigences métier et d'exploitation, dont ce qui ne doit ni casser ni s'arrêter ; les risques pour la sécurité et les données qu'implique la conservation du code actuel, même pour quelques mois ; la maintenabilité de chaque partie ; la direction que doit prendre le produit ; la difficulté de migrer les données et les intégrations ; et le coût de garder l'implémentation actuelle comparé au coût et au risque de la remplacer. Réécrire n'est pas un manque de discipline. Pour une petite application dont le modèle de données est cassé et qui a peu d'utilisateurs, reconstruire sur de bonnes bases peut être la solution la moins coûteuse. Ce qui rend la reconstruction dangereuse, c'est de la faire à l'aveugle : sans inventaire de ce que fait le système actuel, sans plan pour ses données, sans moyen de comparer l'ancien et le nouveau comportement avant de basculer. Le refactoring exige exactement les mêmes prérequis, et c'est pourquoi le diagnostic passe en premier, quelle que soit la décision finale.

```mermaid
flowchart TD
    accTitle: D'un signal détecté à une décision justifiée
    accDescr: Un signal devient une hypothèse, qu'on investigue. Si les preuves sont insuffisantes, l'hypothèse reste non résolue et l'investigation continue. Sinon le constat est classé : faux positif, observation sans conséquence ou constat à traiter. Un constat à traiter donne lieu à une évaluation du risque et de l'impact, puis à une stratégie proposée. La décision reste proposée tant qu'une question bloquante subsiste, et peut être approuvée dès qu'il n'y en a plus.
    A[Signal : rapport d'outil ou observation suspecte] --> B[Hypothèse]
    B --> C[Investiguer et rassembler des preuves]
    C --> D{Preuves suffisantes ?}
    D -->|Non| U[Hypothèse non résolue]
    U -->|Investiguer davantage| C
    D -->|Oui| E{Classement}
    E --> F[Faux positif]
    E --> G[Observation sans conséquence]
    E --> H[Constat à traiter]
    H --> I[Évaluer le risque et l'impact]
    I --> J[Proposer une stratégie]
    J --> K{Question bloquante restante ?}
    K -->|Oui| L[La décision reste proposée]
    L -->|Question tranchée| C
    K -->|Non| M[La décision peut être approuvée]
```

*Le statut du constat dit ce qui est vrai ; le statut de la décision dit ce qu'on va faire. Différentes parties d'une même application peuvent aboutir à des stratégies différentes.*

## Référence : le diagnostic pas à pas

Un diagnostic ne se fait pas en une passe : les étapes se recoupent et se répètent, et un problème urgent de sécurité, d'intégrité des données ou d'exploitation trouvé en chemin se traite tout de suite, sans attendre la fin du diagnostic.

### Le déroulé

| Étape | Entrées | Ce que je fais | Ce qu'on obtient | Requis ? | Terminé quand |
|---|---|---|---|---|---|
| 1. Baseline | Dépôt, lockfile, versions annoncées du runtime et de la toolchain | Installer les dépendances déclarées ; lancer le build, le type check, le lint et les tests | Liste des échecs antérieurs à ce travail | Requis | Build, type check, lint et tests lancés ; distinction entre les échecs préexistants et ceux causés par les travaux |
| 2. Points d'entrée | Documentation du framework, config d'infra, définitions cron/queue | Noter tout ce qui peut lancer du code de l'application | La liste des points d'entrée, qui fixe le périmètre de toute vérification d'atteignabilité | Requis | Chaque source de points d'entrée listée : routes, jobs, CLI, conventions du framework, triggers |
| 3. Analyses automatisées | Points d'entrée, baseline | Lancer les détecteurs (tableau de la section « Que chercher »), en donnant les points d'entrée à ceux qui analysent l'atteignabilité | Résultats de chaque outil, à considérer comme des hypothèses jusqu'à vérification | Requis | Chaque outil d'atteignabilité lancé avec les points d'entrée ; chaque résultat enregistré comme hypothèse |
| 4. Hotspots et co-modification (historique git) | Historique des commits | Carte des hotspots (fréquence de changement croisée avec la taille ou la complexité) ; regroupements de co-modification | Candidats à la restructuration, pistes pour définir les frontières des modules | Optionnel sur un dépôt jeune ou petit | Fichiers les plus concernés nommés, ou raison documentée si l'étape est omise |
| 5. Preuve d'exécution | Logs d'accès, historique des jobs, exécution proche de la production ou version instrumentée ; s'appuie sur les éléments suspects relevés à l'étape 3 | Croiser les chemins suspects avec le trafic et les jobs réels | Exécution confirmée pour les chemins où l'on observe des appels ; pour les autres, « aucun appel sur la période X », un indice d'inutilité, jamais une preuve à lui seul | Optionnel ; une source de preuve parmi d'autres, inutile quand une analyse d'atteignabilité vérifiée suffit | Chaque candidat à la suppression a une preuve proportionnée à son risque et à son incertitude : analyse d'atteignabilité vérifiée pour le code interne, sinon des sources recoupées selon le risque (nombre d'appels sur une période adaptée au calendrier métier, réponse d'un responsable, appelants réels confirmés) |
| 6. Inventaire des responsabilités | Points d'entrée, codebase ; peut se faire en parallèle des étapes 3 à 5 | Lister ce dont chaque partie du système est responsable, avec fichier:ligne ; l'IA peut dresser cet inventaire, mais on peut aussi le faire manuellement | Entrées triées en hypothèse, constat à traiter, observation sans conséquence ou faux positif | Requis ; le recours à l'IA reste facultatif | Chaque entrée a un statut ; pour chaque hypothèse, les éléments nécessaires pour la confirmer ou l'écarter sont indiqués |
| 7. Chemins fonctionnels et garanties | Inventaire des responsabilités, exigences ou documentation s'il y en a | Pour les responsabilités qui manipulent de l'argent, touchent à des données personnelles ou modifient un état de façon irréversible : suivre interface, route, service et persistance ; chercher stubs, données en dur et erreurs avalées ; vérifier quelles garanties (contrôle d'accès, validation, transactions, idempotence, gestion des pannes) chaque chemin applique ; exécuter un scénario représentatif si possible | Lacunes consignées avec leur preuve et, s'il y en a une, l'attente à laquelle on les a comparées ; aucune exigence inventée | Requis pour les responsabilités à risque, proportionné ailleurs | Chaque responsabilité à risque suivie de bout en bout ; chaque lacune est un constat appuyé par une preuve, pas un défaut présumé |
| 8. Évaluation des dépendances | Manifeste, points d'appel | Grouper par besoin ; consolider seulement quand des packages se font concurrence sur la même responsabilité et que la redondance est confirmée | Des responsabilités clairement attribuées, sans concurrence inutile ; les variantes légitimes sont justifiées et chaque décision de consolidation est documentée | Évaluation requise ; consolidation conditionnée à une redondance confirmée et à une décision d'ingénierie justifiée | Pour chaque besoin, la responsabilité correspondante est clairement définie ; pour chaque consolidation, les consommateurs du package à remplacer et le responsable qui a donné son accord sont identifiés |
| 9. Désencombrement prudent | Code, dépendances et flags dont l'inutilité est étayée par une preuve | Supprimer dans des commits isolés ; instrumenter et observer pendant une période adaptée au calendrier métier et au risque quand l'atteignabilité reste incertaine | Codebase plus petite, comportement vérifié | Conditionnel : la suppression seulement quand la preuve est suffisante ; pas de période d'observation quand une analyse d'atteignabilité vérifiée ou un faible risque la rend inutile | Build, type check et tests correspondent à la baseline de l'étape 1, plus une vérification ciblée de la responsabilité concernée : des résultats inchangés ne couvrent que ce que les tests vérifient |
| 10. Stratégie par partie | Tout ce qui précède | Peser, pour chaque partie, les critères du tableau des stratégies | Stratégie proposée, étayée par les preuves recueillies et en attente d'approbation | Requis | Stratégie proposée consignée avec les preuves qui l'étayent, en attente d'approbation |

La rigueur du diagnostic dépend du risque associé à chaque responsabilité. Quand de l'argent, des données personnelles ou le fonctionnement d'un service critique sont en jeu, on devient plus exigeant sur les preuves à apporter. Cela ne rend pas pour autant toutes les étapes facultatives obligatoires.

### Fiche de constat

Une entrée par responsabilité ou chemin suspect, tenue dans un registre plutôt que dans la mémoire de quelqu'un : un seul fichier markdown ou CSV dans le dépôt, une ligne par entrée.

```
id :
emplacement :        fichier:ligne ou module
observation :         pour une lacune : ce qui a été observé, ce qui n'a pas été trouvé, où on l'a cherché
attente :             exigence, document ou personne auxquels on l'a comparée, ou « inconnue » (jamais inventée)
preuve :              fichier:ligne, plus outil+commande ou fenêtre de logs ; requise pour tous les statuts sauf hypothèse
statut du constat :   hypothèse (pas encore établie) | constat à traiter (vrai, mérite une action) | observation sans conséquence (vraie, aucune action) | faux positif (démenti)
risque :              argent | données personnelles | disponibilité | intégrité des données | aucun connu
stratégie proposée :  garder | supprimer | refactorer | réimplémenter | remplacer progressivement | reconstruire
statut de décision :  proposé | approuvé par <nom/rôle>  (si une seule personne est responsable du projet, ce champ peut rester informel)
question ouverte :    ce qui permettrait de la trancher ; bloquante | non bloquante
```

| Transition | Déclencheur |
|---|---|
| hypothèse -> constat à traiter | Une preuve d'exécution, la réponse d'un responsable, la lecture des appelants réels ou un scénario de bout en bout confirme l'hypothèse, et le constat justifie une action |
| hypothèse -> observation sans conséquence | La même vérification confirme l'hypothèse, mais aucune action n'est nécessaire |
| hypothèse -> faux positif | La même vérification contredit l'hypothèse |
| hypothèse -> hypothèse | Les preuves ne suffisent pas ; noter ce qui permettrait de confirmer ou d'écarter l'hypothèse |

La `stratégie proposée` est une recommandation ; le `statut de décision` indique qui l'a approuvée. Le statut de la décision reste `proposé` tant qu'une question bloquante est ouverte : une question dont la réponse pourrait invalider la stratégie ou laisser un risque inacceptable. Une question documentée qui ne peut pas changer la stratégie n'empêche pas l'approbation. Un constat dont le traitement n'est pas encore décidé garde son statut.

### Règle de décision par stratégie

On peut approuver la stratégie retenue pour une partie de l'application dans les conditions suivantes :

- **Garder :** le comportement actuel répond aux besoins connus, les risques qui subsistent sont acceptables et rien ne justifie d'intervenir maintenant.
- **Supprimer :** la preuve est proportionnée à l'incertitude et au risque du chemin. Pour du code interne, une analyse d'atteignabilité vérifiée peut suffire. Sinon, on recoupe les sources jusqu'à ce que l'incertitude restante soit acceptable : confirmation d'un responsable, lecture des appelants réels, preuve d'exécution sur une période adaptée au calendrier métier (un appel montre que le chemin s'exécute ; le silence ne compte que sur la période observée et ne tranche jamais seul), plus une vérification ciblée du comportement concerné. Le résultat brut d'un détecteur ou une suite de tests qui passe ne suffisent jamais seuls.
- **Refactorer en place :** des tests de caractérisation existent ou peuvent être écrits avant que la structure change.
- **Réimplémenter un module :** le contrat avec ses appelants est écrit et confirmé, pas déduit de la lecture du code.
- **Remplacer progressivement l'architecture :** une condition de bascule et une condition de retour arrière sont définies (la partie 6, *Refactorer, remplacer ou reconstruire : moderniser un produit en production*, explique comment).
- **Reconstruire :** le coût métier et de migration des données a été estimé, pas supposé.

### Liste de vérification

- [ ] Baseline enregistrée ; distinction entre les échecs préexistants et ceux causés par les travaux
- [ ] Points d'entrée recensés et fournis à chaque analyse d'atteignabilité
- [ ] Pour chaque scan : langages, répertoires, exclusions et adaptateurs notés
- [ ] Analyse des hotspots et de la co-modification effectuée, ou raison de son omission documentée (optionnel : dépôt jeune ou petit)
- [ ] Chemins fonctionnels parcourus et garanties vérifiées pour les responsabilités à risque ; lacunes consignées comme constats, sans exigence inventée
- [ ] Chaque constat porte un statut : hypothèse, constat à traiter, observation sans conséquence ou faux positif ; aucun n'est laissé sans étiquette
- [ ] Preuve proportionnée au risque et à l'incertitude recueillie pour tout ce qui va être supprimé : analyse d'atteignabilité vérifiée, ou sources recoupées selon le risque (preuve d'exécution sur une période donnée, réponse d'un responsable, appelants réels confirmés)
- [ ] Problèmes urgents de sécurité, de données ou d'exploitation signalés et stabilisés, pas mis en attente
- [ ] Suppressions faites dans des commits séparés, avec une vérification ciblée de la responsabilité concernée ; période d'observation fixée d'après le calendrier métier et le risque, ou raison de son omission documentée (analyse d'atteignabilité vérifiée, faible risque)
- [ ] Évaluation des dépendances faite ; consolidation seulement quand la redondance est confirmée, décisions documentées avec leurs raisons
- [ ] Pour chaque partie, une stratégie proposée, avec les preuves qui l'étayent et le statut de la décision
- [ ] Questions ouvertes recensées explicitement, chacune marquée bloquante ou non, pour qu'aucune ne passe à la trappe

Ce qu'on emporte pour la partie 3, *Comprendre le métier avant de repenser l'architecture* : le registre des constats (lacunes comprises, avec les attentes encore à établir), les risques, les questions ouvertes et la stratégie proposée pour chaque partie.

---

*Références : [Knip](https://knip.dev/) · [Vulture](https://github.com/jendrikseipp/vulture) · [deptry](https://deptry.com/) · [composer-unused](https://github.com/composer-unused/composer-unused) · [jscpd](https://github.com/kucherenko/jscpd) · [dependency-cruiser](https://github.com/sverweij/dependency-cruiser) · [Import Linter](https://import-linter.readthedocs.io/) · [Deptrac](https://deptrac.github.io/deptrac/) · Fowler, [Refactoring catalog](https://refactoring.com/catalog/).*

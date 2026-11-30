---
layout: post.njk
title: "Vous n'avez pas de dotfiles. Vous avez quatre problèmes."
description: "Gérer une machine n'est pas un seul métier. C'en est quatre, avec des exigences contradictoires. Voici le découpage auquel je suis arrivé : un runtime shell qui ne modifie pas le système, un provisionneur idempotent, des dotfiles publics, et une surcouche secretfiles privée chiffrée avec SOPS et age."
date: 2026-06-15
tags: [setup, dotfiles, sops, age, shell]
poster: /assets/content/four-repos.webp
ogImage: /assets/content/four-repos.jpg
---

> **En bref :** Un seul dépôt `dotfiles` cache en réalité quatre métiers incompatibles. Je les ai séparés selon deux axes (*mutant ou non* et *public ou privé*) en quatre dépôts avec trois contrats documentés : **runtime** (la session shell, qui ne mute jamais l'état), **machines** (le provisionneur idempotent, qui mute une fois), **dotfiles** (configs publiques et docs, en surcouche nue sur `$HOME`), et **secretfiles** (la surcouche privée pour tout ce qui ne peut pas rester générique : configs personnelles, plugins `runtime` privés, et les identifiants chiffrés avec **SOPS + age**, la clé maîtresse n'étant jamais versionnée). Garder les trois premiers publics est la contrainte structurante : c'est elle qui les rend agnostiques, découplés et forkables. Les trois dépôts publics fonctionnent de bout en bout même sans la surcouche privée. Son absence est un état normal, pas un état dégradé.

Tout le monde commence son dépôt `dotfiles` de la même façon : un `.zshrc`, un `.vimrc`, peut-être un script de bootstrap. Et puis ça grossit. Le bootstrap apprend à faire `pacman -S` sur deux ou trois paquets. Le `.zshrc` lance un démon en arrière-plan « juste sur cette machine ». Un `secrets.sh` apparaît, passé à la moulinette `git-secret`, et la moitié du démarrage de votre shell devient une roulette russe avec l'agent GPG. Deux ans plus tard, vous clonez tout ça sur un laptop neuf et découvrez que ça ne marchait que sur celui où c'était né.

Le dépôt s'appelle « dotfiles », mais ce nom est un mensonge. Ce n'est pas un tas de fichiers de config, c'est **le contrat d'exploitation complet d'une machine**, empilé sous un seul imperméable. Et si c'est douloureux, c'est parce que les métiers qu'il contient ont des exigences *opposées*. Vous avez essayé de les satisfaire tous avec un seul mécanisme.

Donc j'ai arrêté net. Voici le découpage auquel je suis arrivé : pourquoi c'est quatre et pas un, et la partie que la plupart des billets « mes dotfiles » évitent complètement : comment les secrets fonctionnent réellement.

## Les deux axes que personne ne trace

Avant les dépôts, le principe. Prenez tout ce que fait votre « setup » et triez-le selon deux axes :

- **Ça mute l'état ?** Installer un paquet, activer une unité systemd, écrire un fichier hors du cache : c'est de la mutation. Définir une variable d'environnement, un alias, enregistrer un hook : non. La mutation se produit *une fois* et change la machine. La non-mutation se produit à *chaque shell* et ne change rien.
- **C'est public ou privé ?** Une config `starship` générique est publique. Votre clé de signature git, le token API de votre client, votre vraie configuration d'écrans avec le nom de votre machine dedans sont privés.

On a un 2×2, et tout se résume à une règle : **chaque case appelle son propre mécanisme**. Ce qui s'exécute à chaque ouverture du shell ne doit pas modifier l'état de la machine, sinon votre connexion ralentit et votre machine dérive. Une chose qui provisionne la machine doit être idempotente et tourner à la demande, pas au démarrage du shell. Une chose publique doit être forkable par un inconnu. Une chose privée ne doit jamais fuiter dans la chose publique. Vous ne pouvez pas servir les quatre contraintes depuis un seul dépôt avec un seul workflow, et dès que vous essayez, vous obtenez le trio classique d'échec : **les secrets fuitent dans les configs publiques, votre shell modifie votre système en douce, et vous ne pouvez pas reproduire votre propre setup sur une nouvelle machine.**

Quatre cases, quatre choses :

| Chose | Rôle | Mute ? | Visibilité |
| --- | --- | --- | --- |
| **runtime** | session shell : env, alias, hooks | **jamais** | public |
| **machines** | provisionne la machine : paquets, unités | oui, idempotent | public |
| **dotfiles** | les vrais fichiers de config | non (juste des fichiers) | public |
| **secretfiles** | identité, clés, tokens | non (juste des fichiers) | **privé** |

Quatre dépôts, trois contrats (les points de contact entre eux), et une règle non négociable : **les trois dépôts publics doivent fonctionner de bout en bout sans la surcouche privée.** L'absence de `secretfiles` est l'état *normal* pour quiconque n'est pas moi, pas un état dégradé.

## Public par défaut : la contrainte qui fait tout tenir

Trois des quatre dépôts sont publics, et ce n'est pas un geste de bravade : c'est la décision qui porte toute la conception. Garder `runtime`, `machines` et `dotfiles` publics n'a rien à voir avec « partager mon setup ». C'est une *discipline*, et elle impose trois propriétés qu'un monorepo privé ne vous donnerait jamais de façon fiable :

- **Agnostique.** Un dépôt public ne peut rien présumer : ni votre nom de machine, ni votre nom d'utilisateur, ni votre liste de clients, ni votre chemin home. À la première supposition de ce genre, c'est divulgué. Les dépôts publics sont donc forcément écrits de façon générique : les chemins viennent des conventions XDG, l'identité arrive via un `include`, les spécificités de la machine viennent de la surcouche. C'est la frontière de confidentialité elle-même qui impose cette paramétrisation, et c'est bien elle qui rend le setup forkable.
- **Découplé.** Chaque dépôt public doit tenir debout sans la surcouche. Cette seule règle tue le couplage caché : un dépôt public ne peut pas compter sur l'existence d'un fichier privé, sinon il explose au premier clone propre. Et puisque « pas de `secretfiles` » est un état supporté, les coutures entre les dépôts doivent être réelles et documentées, jamais accidentelles.
- **Honnête.** Du code qu'on sait lu par des inconnus, ça s'améliore. On écrit le README. On supprime le plugin mort. On ne code pas le token en dur « juste pour l'instant ». Le public fait une revue de code permanente, avec tout le monde comme relecteur.

Tout ce qui résiste à cette généricité, c'est exactement ce qui finit dans `secretfiles`. La frontière public/privé n'est pas une affaire de secret pour le secret : elle sépare le *générique* du *spécifiquement vôtre*. Tracez-la honnêtement, et la bonne architecture suit comme un sous-produit : le découplage, les contrats documentés, la forkabilité, tout ça existe *parce que* la majorité du setup a dû survivre à l'épreuve du public.

## 1. runtime : le shell qui refuse de toucher au système

`runtime` est le framework chargé à chaque shell interactif : il pose des variables d'environnement, définit des alias, enregistre des hooks, charge paresseusement des fonctions, mémoïse dans `~/.cache/`. Il vit dans `~/.config/runtime/`, un simple checkout git, comme `~/machines/`. (Deux dépôts qu'on met à jour d'un `git pull` ; les deux autres, en surcouche de `$HOME`, arrivent plus loin.)

Il obéit à une seule loi, et toute l'architecture en découle : **runtime ne modifie jamais l'état persistant.** Pas d'installation de paquets. Pas de démons lancés. Pas d'écriture dans `~/.config/` ou `$HOME`. Pas de bricolage systemd. Rien qui survive à la fermeture du shell.

Pourquoi aussi strict ? Parce que ce code tourne *des centaines de fois par jour*, dans chaque terminal, chaque session SSH, chaque script qui ouvre un shell de connexion. Une mutation plantée là devient une mine : une connexion qui ralentit, un démon lancé deux fois, un fichier écrit depuis un contexte qui n'avait rien à y faire. Le coupable classique :

```sh
# BEFORE — a "plugin" that auto-starts a daemon at shell load
runtime_plugin_llama() {
    has_cmd llama-server || return 0
    [ "$AI_AUTOSTART" = "1" ] && llama-swap &   # ← forks a process on every shell
}
```

Ce `&` est le bug. Il modifie l'état des processus depuis quelque chose qui tourne à chaque shell. La correction n'est pas de le verrouiller plus fort. C'est de reconnaître que le cycle de vie du démon n'a tout simplement pas sa place dans runtime :

```sh
# AFTER — runtime only sets env + aliases; systemd owns the lifecycle
runtime_plugin_llama() {
    has_cmd llama-server || return 0
    export LLAMA_HOST="${LLAMA_HOST:-127.0.0.1:8080}"
    alias llama-up='systemctl --user start llama-swap.service'
    alias llama-down='systemctl --user stop llama-swap.service'
}
```

Le démon part vers une unité systemd utilisateur. Le côté *récurrent, en arrière-plan* quitte runtime. Le côté *installation* (ci-dessous) part aussi. Il ne reste qu'une configuration de session pure, rapide, sans effet de bord, et qui peut s'offrir un `runtime-doctor` capable de dire exactement quels plugins sont chargés, quels hooks se sont déclenchés, et si les chargeurs de secrets sont en bonne santé, justement parce qu'il n'a jamais d'effet de bord à cacher.

## 2. machines : le provisionneur qui ne tourne qu'une fois, et pour de bon

Tout ce que runtime n'a pas le droit de faire, `machines` le fait. C'est un **applicateur de rôles idempotent** : `apply.sh --host workstation` résout une machine en liste de rôles et exécute chacun d'eux. Installer git/age/sops. Activer des unités systemd. Créer des répertoires XDG. Chaque rôle est une recette qu'on peut rejouer cent fois sans risque : relancez-la, et c'est un no-op.

```
apply.sh [--host HOST] [--dry-run] [--list] [--only ROLE]
```

Le choix de conception qui compte, c'est **l'idempotence plutôt que des tags**. Il n'y a pas de flag `--public` / `--private`. Chaque rôle se détecte lui-même : quand la surcouche privée est absente, un rôle qui en attendait du contenu (unités supplémentaires, env spécifique à la machine) se contente d'afficher une ligne d'info et de sortir avec un code 0, plutôt que d'échouer. Installez la surcouche plus tard, relancez `apply.sh`, et il rattrape le nouvel état tout seul. Le contrat n'est qu'une phrase : « code de sortie = vérité ». Chaque rôle répond de sa propre cohérence ; l'applicateur, lui, ne fait qu'additionner les succès et les échecs, puis les rapporter.

C'est toute la moitié de « dotfiles » qui n'a rien à faire au démarrage du shell. Elle a donc son propre home, et son propre point d'entrée à la demande.

## 3 et 4 : l'astuce de la surcouche nue, et là où vivent vraiment les secrets

Les deux derniers dépôts contiennent *des fichiers qui atterrissent directement dans `$HOME`* : vos vraies configs. Le motif utilisé est celui du [dépôt nu par-dessus `$HOME`](https://www.atlassian.com/git/tutorials/dotfiles) : un dépôt git dont l'arbre de travail *est* votre répertoire home, piloté via un alias.

```sh
alias dotfiles='git --git-dir=$HOME/.dotfiles --work-tree=$HOME'
alias secretfiles='git --git-dir=$HOME/.secretfiles --work-tree=$HOME'
```

`dotfiles` (public) contient les configs sans risque et le hub de documentation. `secretfiles` (privé) contient tout ce qui porte votre nom. L'astuce, c'est qu'**ils se superposent sur le même `$HOME`**, et c'est ainsi qu'une config reste publique tout en gardant sa moitié sensible privée :

- `dotfiles` embarque `~/.config/git/config` avec `[include] path = ~/.config/git/user.local`.
- `secretfiles` embarque `~/.config/git/user.local` : votre nom, email, clé de signature.
- `dotfiles` embarque `monitors.kdl` via `include optional=true` ; `secretfiles` fournit le vrai `monitors.kdl`, propre à chaque machine. Présent → chargé. Absent → la config publique marche quand même.

(Un petit piège se cache quand deux dépôts nus se checkout dans le même `$HOME` : ils voudraient chacun leur `README.md` à la racine. Celui du dépôt privé vit donc à `SECRETFILES.md`, pour éviter la collision.)

La structure est posée. Place à ce qui compte vraiment.

## secretfiles : la surcouche privée, pas un simple coffre-fort

Il y a un piège à éviter d'emblée : croire que `secretfiles` est « le dépôt de secrets chiffrés ». Ce n'en est pas un. C'est la **surcouche privée** : là où atterrit tout ce qui a échoué au test du public par défaut, et la plupart de ce contenu *n'est pas un secret du tout.* Deux types de contenu bien distincts y vivent, et les confondre, c'est exactement ce qui pousse les gens à sur-chiffrer des trucs anodins, ou pire, à publier des données personnelles dans un dépôt public parce que « ce n'est pas vraiment un secret ».

**Type un : privé mais pas secret.** Des configs et du code sans aucun identifiant, mais qui *révéleraient qui vous êtes et où*, ou qui sont simplement trop spécifiques pour devenir génériques un jour :

- `~/.config/git/user.local` : votre nom, votre email, votre clé de signature. Pas secret, juste *vous*. C'est le fichier que la config publique `dotfiles` charge via `include`.
- Les configs matérielles propres à chaque machine : le vrai `monitors.kdl`, les profils d'affichage `kanshi` avec leurs sorties réelles. Ça ne sert à personne d'autre, et ça décrit votre installation physique jusque dans le détail.
- **Les plugins et scripts `runtime` privés.** C'est le point que presque tout le monde rate. Mon dépôt `runtime` est public et générique, mais j'ai des plugins comme `cherrylab.sh`, `workenv.sh`, `ai-capabilities.sh`, et un wrapper CLI `cherrylab` qui citent des noms de clients, des noms de machines internes, des workflows qui n'ont rien à faire dans un dépôt public. Ils ne sont pas chiffrés : ce sont juste des scripts shell. Ils vivent dans `secretfiles` et viennent se déposer dans le répertoire de plugins de `runtime`, en surcouche. Le framework public reste agnostique, les extensions personnelles restent privées. Même principe pour un rôle `machines` privé (`niri-stack`, mon bundle de bureau CachyOS), logé dans le `roles/` de la surcouche et résolu automatiquement.
- `host.env` et `roles.list` pour ma vraie machine (le fichier qui dit que *cette* machine est `workstation` et qu'elle exécute *ces* rôles-là).

Rien de tout ça n'est chiffré, parce que pour ce type de contenu le chiffrement n'est pas le sujet : c'est la *visibilité*. Publier ces fichiers compromettrait la vie privée, pas la sécurité. Les garder dans la surcouche privée, c'est tout le mécanisme.

**Type deux : de vrais secrets.** Tokens, clés, identifiants. Ceux-là *sont* chiffrés au repos, parce qu'un « dépôt privé » n'est pas une stratégie de sécurisation des secrets : une simple faute de frappe sur `git remote add` et il devient public, et vous ne voulez certainement pas que votre `~/.ssh/id_ed25519` s'y trouve en clair ce jour-là. L'outillage, c'est [SOPS](https://github.com/getsops/sops) + [age](https://github.com/FiloSottile/age).

La règle qui garde les deux types bien séparés : **générique et forkable → dépôt public. Identifiant personnel → surcouche privée, en clair. Identifiant d'authentification → surcouche privée, chiffré.** Un seul dépôt, deux modes de stockage, et c'est la nature du contenu qui décide.

### Les vrais secrets : SOPS + age

Les identifiants sont donc chiffrés au repos. Avant, j'utilisais `git-secret` + GPG. Ça marche. Ça traîne aussi des décennies de complexité GPG (porte-clés, agents, expirations, toile de confiance, certificats de révocation) pour un problème qu'une phrase suffit à résumer : « chiffrer quelques fichiers pour une seule personne ». SOPS + age échange tout ça contre :

- **Un seul modèle de clé.** Une seule paire de clés age. Aucun état de porte-clés, aucun `gpg-agent` qui décide un jour d'oublier votre phrase de passe. age fait environ 1000 lignes, X25519 + ChaCha20-Poly1305, auditable en un après-midi.
- **Un chiffré qui se diff.** SOPS chiffre les *valeurs*, pas les fichiers entiers. Changez une variable, vous obtenez un diff d'une ligne. On peut relire *quel* secret a changé dans une PR sans que les valeurs ne soient jamais visibles.
- **Déchiffrement au point d'usage.** Les secrets vont directement dans des variables d'environnement, `ssh-agent`, ou la mémoire du SDK AWS. Pas de danse `reveal` / `hide` qui laisse du texte en clair éparpillé dans `$HOME`.

### L'architecture

Une seule paire de clés age fait office de clé maîtresse, et c'est sa séparation en deux moitiés qui sécurise tout l'édifice :

- La clé **publique** va dans `.sops.yaml`, versionnée dans `secretfiles`. Rien de sensible.
- La clé **privée** vit à `~/.config/sops/age/keys.txt`, en mode `600`, et n'est **jamais versionnée, même pas dans le dépôt privé.** Elle existe sur disque, sur une clé USB hors ligne, et dans une note sécurisée de gestionnaire de mots de passe. Un point, c'est tout. La perdre, et chaque secret disparaît ; la divulguer, et le chiffrement du dépôt privé ne sert plus à rien. C'est la seule chose qui ne touche jamais git.

Un `.sops.yaml` à la racine du dépôt indique à SOPS pour qui chiffrer, donc `sops <file>` fait simplement ce qu'il faut :

```yaml
creation_rules:
  - path_regex: \.(env|ya?ml|json)$
    age: age1xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
```

Deux styles de chiffrement, choisis selon le type de fichier :

| Type de fichier | Outil | Pourquoi |
| --- | --- | --- |
| `*.env`, `*.yaml`, `*.json` | **SOPS** | chiffre seulement les valeurs → les clés/structure restent diff-ables |
| clés SSH, certificats, blobs | **`age` brut** | se pipe directement dans `ssh-add`, pas d'enrobage YAML |
| identifiants AWS | SOPS + `credential_process` | déchiffré dans la mémoire du SDK, jamais sur disque |

### Modifier un secret

```sh
sops ~/.config/shell/secrets.env
```

Ça ouvre `$EDITOR` sur la vue *déchiffrée*, rechiffre à l'enregistrement. Vous ne manipulez jamais le chiffré à la main, et vous n'écrivez jamais un fichier en clair sur disque pour l'éditer. Commitez le résultat chiffré comme n'importe quoi d'autre :

```sh
secretfiles add ~/.config/shell/secrets.env
secretfiles commit -m "Rotate GITHUB_TOKEN"
secretfiles push
```

### Les faire entrer dans le shell, sans rien modifier depuis le shell

C'est là que l'architecture montre son intérêt : déchiffrer des secrets modifie l'état (ça écrit un fichier déchiffré, ou touche l'agent), donc, selon la loi de runtime, ça **ne peut pas** se produire depuis un plugin shell. À la place, une **unité systemd utilisateur** s'en charge : `secrets-cache.service` déchiffre `secrets.env` une fois à la connexion vers un emplacement adapté au tmpfs, et le chargeur de runtime se contente de *sourcer* ce qui existe déjà, bruyant en cas d'échec (présent-mais-illisible et échec-de-sourcing avertissent fort tous les deux ; absent est silencieux, parce qu'absent est normal).

Les clés SSH fonctionnent de la même façon : `ssh-keys-load.service` parcourt `~/.ssh/*.age`, déchiffre chacune avec la clé maîtresse, et la pipe vers `ssh-add` (une fois, à la connexion, pas à chaque shell) :

```sh
for key in "$HOME"/.ssh/*.age; do
    age -d -i "$HOME/.config/sops/age/keys.txt" "$key" | ssh-add - 2>/dev/null
done
```

AWS n'obtient même jamais un fichier en clair : `~/.aws/credentials` déclare juste un `credential_process` qui lance `sops -d --extract` à la demande, donc le secret n'existe jamais que dans la mémoire du SDK pour la durée d'une requête.

### Une nouvelle machine, à partir de rien

C'est le test que toute cette conception existe pour réussir :

```sh
# 1. age private key — from the password manager, NEVER from a repo
mkdir -p ~/.config/sops/age
$EDITOR ~/.config/sops/age/keys.txt && chmod 600 ~/.config/sops/age/keys.txt

# 2. clone runtime + machines, then the bare overlays into $HOME
git clone https://github.com/monkeymonk/runtime.git ~/.config/runtime
git clone https://github.com/monkeymonk/machines.git ~/machines
git clone --bare git@github.com:monkeymonk/secretfiles.git ~/.secretfiles
secretfiles checkout

# 3. enable the units; secrets decrypt on demand from here on
systemctl --user enable --now secrets-cache.service ssh-keys-load.service
```

Pas de `git-secret reveal`. Pas de cérémonie d'import GPG. Collez une clé, clonez, checkout, c'est fait.

### Ce que ça protège, et ce que ça ne protège pas

Le chiffrement n'est pas un champ de force, et c'est en l'oubliant qu'on se brûle :

- **Protège :** un dépôt privé qui fuite (le chiffré est opaque sans la clé age), un `git diff` anodin (on voit quelles clés ont changé, jamais les valeurs), un disque volé *à condition que* le chiffrement intégral du disque soit activé, puisque la clé age elle-même reste en clair sur le disque, donc le FDE n'est pas optionnel.
- **Ne protège pas :** une session en cours compromise. N'importe quel processus tournant sous votre identité peut lire la clé age *et* les secrets déjà déchiffrés en mémoire. C'est précisément pour ça [que je fais tourner mes agents dans une boîte](/fr/blog/ai-agent-sandboxing/) : le chiffrement au repos et le sandboxing à l'exécution règlent deux moitiés différentes du même problème.
- **Ce que le chiffrement ne peut pas rattraper :** changer d'*outil* ne sécurise jamais un secret *déjà fuité*. L'ancien chiffré reste dans l'historique git pour toujours ; si l'ancienne clé est compromise un jour, ces valeurs-là sont perdues. Donc quand vous migrez, ou que quoi que ce soit a pu fuiter, **faites tourner le secret lui-même en amont.** Nouveau token, nouvelle clé, tout à neuf. Le chiffrement ne protège que les valeurs que vous n'avez pas encore laissé fuiter.

## Pour conclure : tout n'est pas du setup

Une fois ces frontières tracées, on commence à repérer des squatteurs. Des choses qui vivent dans vos « dotfiles » sans être de la configuration, du provisionnement ou des secrets : des **outils** qui ont grandi là par hasard.

Chez moi, c'était `tips`, un petit agrégateur de conseils shell à fournisseurs enfichables (un fichier statique, des URLs distantes, un LLM local). Il avait son installeur, sa propre config, ses propres tests. Sans lien avec mon *setup* : c'était un *programme* que mon setup utilisait. Alors il a pris son indépendance : son propre dépôt, son propre `curl | bash` d'installation, forkable par n'importe qui, sans dépendre d'aucun de mes quatre dépôts.

C'est la vraie leçon, et elle dépasse mes dépôts à moi. Un setup de machine n'est pas une seule chose, et ce n'en est même pas quatre. C'est plutôt **quelques dépôts, chacun avec une seule responsabilité et un contrat clair, plus une constellation d'outils qui ont mérité leur indépendance.** La compétence n'est pas dans l'ordre, elle est dans le tri : ce qui mute contre ce qui charge, ce qui est vôtre contre ce qui est générique, et ce qui n'a jamais été du setup pour commencer.

Vous n'avez pas de dotfiles. Vous avez quatre problèmes et une boîte à outils. Nommez-les, et chacun devient facile.

---

*Les quatre dépôts vivent sur [github.com/monkeymonk](https://github.com/monkeymonk/) : `runtime`, `machines`, `dotfiles`, et le `secretfiles` privé. Ils sont en cours de nettoyage et de mise en forme forkable ; les liens deviennent publics à mesure que chacun bascule.*

---
layout: post.njk
title: "Le bandeau de cookies a toujours été facultatif"
description: "Je voulais des statistiques de visite sans bandeau de consentement, sans passer par un cookie malin : la solution, c'était de supprimer le JavaScript. Caddy journalise les requêtes, masque l'IP à la périphérie, et GoAccess transforme le journal en tableau de bord. Pas de cookies, pas de tiers, pas de bandeau."
date: 2026-06-26
tags: [privacy, caddy, goaccess, umami, analytics]
poster: /assets/content/goaccess-dashboard.webp
ogImage: /assets/content/goaccess-dashboard.jpg
---

> **En bref :** Pas besoin d'un bandeau de cookies pour savoir quelles pages les gens lisent. Les bandeaux existent parce que les trackers *stockent quelque chose sur l'appareil* ; ne stockez rien, et il n'y a plus de consentement à demander. Mes statistiques ne stockent donc rien dans votre navigateur : **Caddy** écrit un journal d'accès avec l'IP du visiteur déjà masquée (`ip_mask`, dernier octet mis à zéro), **GoAccess** transforme ce journal en tableau de bord servi derrière une authentification basique à `/_stats`, et le seul script embarqué côté navigateur que j'ai *vraiment* fini par ajouter (**Umami** auto-hébergé, quelques jours plus tard) n'écrit rien non plus sur l'appareil. Deux pièges que les tutoriels passent sous silence : Caddy journalise l'IP dans *deux* champs, et le rapport de GoAccess réclame `'unsafe-eval'` ; les deux se corrigent dans le `Caddyfile`.

Tous les tutoriels d'analytics commencent pareil : collez ce `<script>` dans votre `<head>`, puis rajoutez un bandeau de consentement pour avoir le droit de le faire. Le bandeau est justement la partie que personne ne veut écrire : la modale, la chasse au dark pattern caché derrière « Tout refuser », le texte juridique copié-collé d'un générateur, que personne ne lit jamais.

Je me suis donc posé la question bête : *pourquoi ce bandeau, au juste ?*

## Le bandeau ne porte pas sur les cookies

Les bandeaux de consentement viennent de la **directive ePrivacy**, pas du RGPD lui-même, et ePrivacy est précise sur un point : il faut un consentement pour *stocker ou lire des informations sur l'appareil de l'utilisateur*. Un cookie, `localStorage`, une empreinte cachée dans IndexedDB : tout ce qui touche à la machine posée devant le visiteur.

Vu sous cet angle, l'exemption saute aux yeux. **Ne stockez rien sur l'appareil, et il n'y a plus rien à autoriser.** Pas de bandeau, et pas parce qu'on a trouvé une faille : il n'y a aucun événement de stockage à soumettre au consentement.

Il reste un piège, cette fois côté RGPD : une **adresse IP est une donnée personnelle**. Ne rien stocker sur l'appareil vous sort donc du bandeau, mais ça ne vous autorise pas à empiler des IP brutes dans un coin et appeler ça de la vie privée. Ce qu'il ne faut pas *garder* : la partie identifiante. Et cette contrainte-là, à elle seule, dicte toute l'architecture qui suit.

## Supprimer le JavaScript, tout simplement

Le raisonnement est simple : ce qui voit déjà chaque requête, le serveur web lui-même, sait aussi déjà écrire ce qu'il a vu. Mon site tourne derrière **[Caddy](https://caddyserver.com/docs/caddyfile/directives/log)**, donc tout mon « tracker » se résume à un bloc `log`.

```caddyfile
log {
	output file /logs/access.log {
		roll_size 10MiB
		roll_keep 5
		roll_keep_for 720h
	}
	format filter {
		wrap json
		fields {
			request>remote_ip ip_mask { ipv4 24  ipv6 32 }
			request>client_ip ip_mask { ipv4 24  ipv6 32 }
		}
	}
}
```

Le mot porteur, c'est **`ip_mask`**. Il met à zéro le dernier octet de chaque adresse IPv4 (et les bits de poids faible de l'IPv6) *avant même que la ligne atterrisse sur le disque*. `81.246.12.137` devient `81.246.12.0`. Le masquage se fait à la périphérie : une IP complète n'arrive donc jamais dans un fichier, ne traîne jamais dans une sauvegarde, n'attend jamais qu'une assignation vienne la réclamer. Le journal brut naît anonyme.

**[GoAccess](https://goaccess.io/)** n'a plus qu'à lire ce journal pour en sortir un tableau de bord : visiteurs, pages principales, référents, navigateurs, codes de statut, bande passante. Il connaît nativement le format Caddy, donc le pointer sur le journal se résume à un flag :

```bash
goaccess /logs/access.log -o /logs/report.html --log-format=CADDY
```

Je le fais tourner en boucle dans un petit conteneur sidecar, et je laisse Caddy servir le `report.html` qui en sort derrière une authentification HTTP basique, à `/_stats`. Aucune base de données, aucun SaaS, aucun second domaine, aucun script sur la page publique. Voici à quoi ressemble le résultat :

![Le tableau de bord GoAccess : des cartes de vue d'ensemble, les visiteurs par jour, et un graphique des URL demandées, chaque IP masquée à un .0.](/assets/content/goaccess-dashboard.webp)

## Masquez l'IP deux fois, ou vous n'avez rien masqué

Ce que la version propre ci-dessus ne raconte pas : je venais de masquer `remote_ip`, j'étais plutôt fier de moi, et puis j'ai relu la ligne de journal.

```json
"remote_ip": "172.29.0.0",
"client_ip": "172.29.0.1"
```

Caddy écrit l'adresse du client dans **deux** champs distincts. `remote_ip`, c'est le pair du socket ; `client_ip`, c'est le client une fois résolu derrière les proxys de confiance, et c'est précisément celui-là que **GoAccess lit**. En ne masquant que le premier champ, j'obtenais un journal qui *avait l'air* anonymisé, un tableau de bord qui affichait la vraie IP en toutes lettres, et un faux sentiment de tranquillité. Masquez les deux, ou vous n'en avez masqué aucun. (C'est la seconde ligne `request>client_ip`, dans le bloc plus haut, qui fait vraiment le travail.)

Ce genre de bug ne se repère pas en relisant une config et en espérant qu'elle fait ce qu'on croit ; il se repère en allant lire une ligne de journal brute. Je l'ai attrapé parce que j'ai regardé.

## Ce que les journaux peuvent et ne peuvent pas vous dire

Un journal serveur n'est pas magique. Il ne voit rien de ce qui se passe *dans* le navigateur, pour la bonne raison que rien, dans le navigateur, ne vient le lui raconter. C'est tout l'intérêt de l'approche, et c'est aussi sa limite :

| Vous obtenez | Vous n'obtenez pas |
| --- | --- |
| Visites de pages et d'assets, dans le temps | Taux de rebond, profondeur de scroll |
| Pages principales, référents, codes de statut | Vraie durée de session |
| Famille de navigateur / OS, bande passante | Taille d'écran, pixels de l'appareil |
| Trafic crawler vs plutôt humain | Visiteurs nouveaux vs récurrents fiables |
| Visiteurs uniques **approximatifs** | Funnels et événements par utilisateur |

« Approximatif » est porteur. Dernier octet masqué, aucun cookie pour recoller les requêtes entre elles : un « visiteur unique » n'est ici qu'une heuristique bâtie sur une IP masquée et un user-agent, pas une personne qu'on peut suivre de jour en jour. Ce n'est pas un défaut à excuser. C'est le compromis. Et ce flou est précisément *pourquoi* il n'y a pas de bandeau. Besoin de savoir que l'utilisateur n°4837 est revenu mardi et a rage-quitté votre checkout ? Cet outil n'est pas pour vous, et vous finirez par cliquer « Tout refuser » sur votre propre site.

## GoAccess veut `eval`. Mon CSP dit non.

Deuxième écueil que personne ne mentionne : le rapport de GoAccess se construit côté client, et son JavaScript embarqué s'appuie sur `eval`. Or mon site expose une Content-Security-Policy volontairement stricte (`script-src 'self'`, pas de `'unsafe-eval'`, aucune exception). Le rapport se chargeait donc, faisait tourner sa petite roue, puis s'arrêtait net sur `NO AUTHENTICATION PROVIDED.`, avec cette erreur dans la console :

```
EvalError: Evaluating a string as JavaScript violates the following
Content Security Policy directive ... 'unsafe-eval' is not an allowed source
```

Pas question de rouvrir `'unsafe-eval'` dans ma politique globale pour une seule page interne. La bonne réponse consiste à limiter l'assouplissement à la seule route des statistiques : le site public garde son CSP strict, et le chemin `/_stats`, protégé par authentification, reçoit sa politique à lui, plus permissive :

```caddyfile
handle /_stats* {
	basic_auth { ... }
	header Content-Security-Policy "default-src 'self'; \
		script-src 'self' 'unsafe-inline' 'unsafe-eval'; \
		style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:"
	# ... servir report.html
}
```

Les blocs `handle` rendent la séparation nette : un chemin, une politique, et rien qui ne fuite vers les pages que voient réellement les visiteurs du site.

## Les deux sites qui ne peuvent pas lire un journal

GoAccess fonctionne parce que Caddy voit passer chaque requête vers ce site. Sauf que je fais aussi tourner deux sites cousins (mon [site d'entreprise](https://stephanzych.be) et celui d'un studio de jeu) en build statique sur **GitHub Pages**. Pas de Caddy là-bas, donc pas de journal d'accès à masquer, et rien vers quoi pointer GoAccess. Le bandeau revient-il par la fenêtre ?

Non, parce que la règle de départ n'était jamais « pas de JavaScript », mais **ne rien stocker sur l'appareil**. Supprimer le script n'était que le moyen le plus propre de tenir cette règle *quand on possède son serveur*. Quand ce n'est pas le cas, on peut très bien livrer un script qui, lui non plus, ne stocke rien. C'est exactement ce que fait **[Umami](https://umami.is/)**, sans cookie par défaut (ni cookies, ni `localStorage`, ni empreinte) : la même exemption ePrivacy s'applique. Pas de bandeau, pour la même raison qu'avant.

Le vrai gain : je ne confie mes visiteurs à personne. Umami tourne chez moi : un conteneur de plus à côté du site, son propre Postgres, reverse-proxyé par le même Caddy sur `analytics.zych.be`. Sans cookie, un seul domaine, et c'est le mien.

```caddyfile
{$ANALYTICS_ADDRESS} {
	reverse_proxy umami:3000
}
```

Chaque site n'a qu'une balise à ajouter, sans code de cookie ni état de consentement à gérer :

```html
<script defer src="https://analytics.zych.be/script.js"
        data-website-id="…"></script>
```

Ce script a le droit d'exister précisément *à cause de ce qu'il refuse de faire*. Il ne pose aucun cookie et n'écrit rien dans `localStorage` ; pour distinguer deux visites, il demande au **serveur** de hacher le sel du jour avec l'IP et le user-agent, puis jette ce hash et en régénère un autre chaque nuit. Umami peut donc reconnaître deux visites **aujourd'hui**, sans jamais pouvoir dire qu'elles viennent de la même personne **hier** : l'IP brute n'est jamais conservée, exactement la même contrainte que le journal masqué, vue depuis l'autre bout.

Cette balise achète tout ce qu'un journal serveur ne peut *structurellement* pas voir : toute la colonne « vous n'obtenez pas » du tableau précédent. Elle tourne dans le navigateur, donc elle rapporte ce que le navigateur, lui, sait :

| Umami ajoute (tourne dans le navigateur) | Toujours pas |
| --- | --- |
| Taille d'écran et classe d'appareil | Qui vous êtes de jour en jour |
| Vrais référents et tags UTM | Une identité cross-site cookiée |
| Taux de rebond et durée de visite | Quoi que ce soit après fermeture de l'onglet |
| Événements personnalisés que vous choisissez de déclencher | Un nom, un e-mail, un compte |
| Pages d'entrée/sortie et parcours par visite | Une empreinte pour vous retrouver |

![Le tableau de bord Umami auto-hébergé pour ce site : visiteurs, visites, vues, taux de rebond et durée de visite sur 30 jours, tirés d'une balise sans cookie. Aucun cookie posé, aucun bandeau affiché.](/assets/content/umami-dashboard.webp)

Je pointe aussi ce site vers Umami, donc les trois atterrissent dans un seul tableau de bord. GoAccess, lui, reste en place : il lit une vérité côté serveur (crawlers, chaque requête, zéro JS) qu'aucune balise ne peut voir, et ça ne coûte rien à faire tourner. Les deux cohabitent : les journaux pour la vérité de terrain, Umami pour la vue lisible par un humain sur les sites qui ne partagent pas de serveur. Deux méthodes, une seule règle : rien n'est stocké sur l'appareil, donc il n'y a aucun consentement à demander.

## Oui, pour un site personnel

Pour un site personnel ? Complètement. J'obtiens un tableau de bord qui répond aux seules questions que je me posais réellement (*quels billets sont lus, d'où viennent les lecteurs*), sans bandeau qui insulte mes visiteurs, sans tiers enfoui dans le chemin de la requête, et sans taxe analytics au chargement de la page. Le prix à payer : un bloc `log`, un conteneur sidecar, et accepter que mes compteurs de visiteurs soient honnêtes, mais flous.

Le bandeau a toujours été facultatif. Seulement, « collez ce script » fait un tutoriel bien plus facile à écrire que « supprimez le script et lisez vos journaux ». Si vous voulez savoir ce que ça implique concrètement pour la vie privée de vos visiteurs, c'est détaillé sur ma [page confidentialité](/privacy/), qui, assez logiquement, n'a rien dont il faille se désinscrire.

---

*Références : [la directive `log` de Caddy](https://caddyserver.com/docs/caddyfile/directives/log) et le [filtre de journal `ip_mask`](https://caddyserver.com/docs/caddyfile/directives/log#filter) ; [GoAccess](https://goaccess.io/) ; les [recommandations de la CNIL sur la mesure d'audience exemptée de consentement](https://www.cnil.fr/fr/cookies-et-autres-traceurs/regles/mesure-daudience). Les pièges du masquage d'IP et du CSP viennent de mon propre `Caddyfile`, et je les ai appris comme j'apprends la plupart des choses : en vérifiant ce qui s'est réellement passé plutôt que ce que je supposais.*

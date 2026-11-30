---
layout: post.njk
title: "Ce site est aussi un serveur SSH"
description: "Mon site était déjà un faux terminal dans le navigateur. Alors j'ai construit le vrai, aussi : tout le site, servi en SSH avec Go, Wish et Bubble Tea."
date: 2026-03-18
tags: [experiment, go, terminal, ssh]
poster: /assets/content/ssh-tunnel.webp
ogImage: /assets/content/ssh-tunnel.jpg
---

> **En bref :** Mon site était déjà un terminal dans un navigateur. Alors j'ai construit le vrai : `ssh stephan.zych.be` donne accès aux mêmes pages À propos, Projets et Blog, en SSH. Pas de navigateur, pas de JavaScript. Une petite pile Go construite avec les outils de [Charm](https://charm.sh/) : Wish (serveur SSH), Bubble Tea (TUI) et Glamour (Markdown), qui lisent tous le même `content/` que le site web.

Le site que vous lisez est un terminal déguisé en navigateur : Catppuccin, JetBrains Mono, une palette de commande au `:`, tout l'attirail. Quelqu'un allait forcément poser la question : *si ça ressemble à un terminal, pourquoi je ne peux pas juste m'y connecter en SSH ?*

Alors maintenant, on peut :

```bash
ssh stephan.zych.be
```

Pas de navigateur, pas de JavaScript, pas de police web qui joue au TTY. Juste un programme Go au bout d'une connexion SSH, qui affiche exactement les mêmes pages À propos, Projets et Blog que celles sous vos yeux. Sauf que cette fois, le terminal est vrai.

![Le flux du blog servi en SSH : les mêmes articles, listés dans un vrai terminal, sans passer par un navigateur.](/assets/content/screenshots/tui-blog.webp)

## Voler l'idée, honnêtement

J'aimerais pouvoir revendiquer l'originalité. Impossible.

[ThePrimeagen](https://www.youtube.com/c/theprimeagen) répète depuis des années que le terminal est « la meilleure interface que vous livrerez jamais », et à partir d'un certain point, la blague arrête d'en être une et devient un cahier des charges. Puis [terminal.shop](https://www.terminal.shop/) a débarqué et vendu du vrai café via `ssh terminal.shop` : vraie boutique, vrai paiement, zéro pixel. Pousser une blague aussi loin, c'est déraisonnable, et ça force le respect, parce que derrière, il y a un vrai argument : SSH est un protocole applicatif éprouvé, chiffré, installé partout, et on s'en sert surtout pour taper `git pull`.

Un site personnel joue dans une catégorie bien moins risquée qu'un flux de paiement. Raison de plus pour s'en servir comme prétexte et voir comment le tour fonctionne vraiment.

## Trois outils, pas un de plus

Tout repose sur les outils de [Charm](https://charm.sh/) :

- **[Wish](https://github.com/charmbracelet/wish)** : un serveur SSH qu'on compose à coups de middlewares, comme une chaîne de handlers HTTP.
- **[Bubble Tea](https://github.com/charmbracelet/bubbletea)** : le framework TUI à architecture Elm (`Model`, `Update`, `View`) qui dessine l'interface.
- **[Glamour](https://github.com/charmbracelet/glamour)** : du Markdown transformé en sortie terminal stylée, donc mes articles de blog s'affichent dans le TUI sans un second pipeline de contenu.

Mis bout à bout, voilà comment la connexion traverse les outils de Charm :

```mermaid
flowchart LR
  user["ssh client"] --> wish["Wish<br/>SSH server + middleware"]
  wish --> tea["Bubble Tea<br/>per-session TUI"]
  tea --> glamour["Glamour<br/>Markdown → styled TTY"]
  glamour --> out["Rendered terminal UI"]
```

L'idée derrière Wish, c'est qu'une session SSH n'est jamais qu'*une autre façon de donner un terminal à quelqu'un*. Et Bubble Tea sait déjà dessiner dans un terminal. Il suffit de visser les deux ensemble pour que le `Model` qui tournait en local se mette à tourner pour n'importe qui disposant d'un client `ssh`. Autant dire tout le monde.

```go
s, err := wish.NewServer(
    wish.WithAddress(net.JoinHostPort(host, port)),
    wish.WithHostKeyPath(hostKey),
    wish.WithMiddleware(
        bm.Middleware(teaHandler),    // hand each session a Bubble Tea program
        activeterm.Middleware(),      // reject anything that isn't a real TTY
        lm.Middleware(),              // log connections
    ),
)
```

C'est tout le serveur. La ligne qui compte vraiment, c'est `bm.Middleware(teaHandler)` : chaque session SSH entrante reçoit son propre programme Bubble Tea, à la taille de *sa* fenêtre, avec *sa* boucle d'événements. Cent personnes peuvent se connecter en même temps, chacune avec son TUI isolé. La pile de middlewares se lit de bas en haut, comme n'importe quel bon oignon, et `activeterm` referme discrètement la porte aux bots et aux sondes automatisées qui n'apportent pas de vrai terminal interactif.

## Un terminal, taillé pour votre fenêtre

C'est dans le handler lancé à chaque connexion que la réalité propre à SSH remonte à la surface. Il faut demander au client la taille de son terminal, puisqu'il n'y a pas de viewport à mesurer :

```go
teaHandler := func(s ssh.Session) (tea.Model, []tea.ProgramOption) {
    pty, _, active := s.Pty()
    w, h := 80, 24
    if active {
        w, h = pty.Window.Width, pty.Window.Height
    }
    // ...build the model at that size
    return NewModel(c, d, err, w, h), []tea.ProgramOption{tea.WithAltScreen()}
}
```

`80×24` en repli, forcément. C'est la taille d'un VT100 : on ne s'échappe apparemment jamais de 1978. `tea.WithAltScreen()` passe au buffer d'écran alternatif - celui que `vim` et `htop` utilisent déjà - pour qu'à la déconnexion, votre scrollback retrouve exactement sa place au lieu de finir enseveli sous mon logo ASCII.

## Le détail dont je suis franchement fier : une seule source de vérité

Il y a une règle que je me refuse à casser : **je n'écris pas ma bio deux fois.**

Le build web (Eleventy + composants web Lit) et le build SSH (Go + Bubble Tea) sont deux runtimes complètement séparés, qui ne partagent aucun code. Ce qu'ils ont en commun, c'est un répertoire (`content/`) rempli de Markdown et de JSON. Le site web le lit au moment du build ; le TUI, au moment de la connexion :

```go
// Reload content per session so deploys without a restart still serve
// fresh data; fall back to the boot-time copy on error.
c, err := LoadContent(contentDir)
if err != nil {
    c, err = content, loadErr
}
```

Ce rechargement par session coûte presque rien et rapporte beaucoup : je modifie un projet, je redéploie le contenu, et la *prochaine* connexion SSH voit la mise à jour sans qu'on relance le serveur ni qu'on déconnecte qui que ce soit en cours de session. Le web et le terminal restent alignés parce qu'aucun des deux ne possède le contenu : c'est le répertoire `content/` qui le possède. Deux moteurs de rendu, un seul ensemble de faits. On édite une fois, on livre aux deux.

![Un article de blog ouvert en SSH : Glamour rend le même Markdown en sortie terminal stylée, sans second pipeline de contenu.](/assets/content/screenshots/tui-reader.webp)

## Où tout ça tourne, concrètement

Faire tourner une démo sur son laptop et ouvrir un port SSH public, ce n'est pas le même jeu. Ici, tout tourne dans un conteneur **distroless** : une image de base sans shell, sans gestionnaire de paquets, sans busybox, *rien* d'autre que le binaire Go compilé. Si quelqu'un trouve un jour une faille dans le TUI, il n'y a pas de `/bin/sh` qui attend derrière pour pivoter. Le binaire tourne sous un utilisateur non root, sur un système de fichiers racine en lecture seule, et toutes les capacités Linux ont été retirées.

Le port, lui, mérite qu'on s'y arrête. Impossible de mettre un reverse proxy classique devant SSH : Caddy, Traefik et leurs pareils routent sur le SNI TLS, et **SSH n'a pas de SNI**. Pas de nom d'hôte dans la poignée de main pour trancher. Donc pas de proxy L7 ici. Le conteneur écoute sur un port non privilégié, `2222` (lier `:22` demanderait de tourner en root, non merci), et Docker publie ça directement sur le port 22 de l'hôte :

```yaml
ports:
  - "22:2222"
```

Seul piège : le sshd de la machine elle-même doit d'abord déménager du port 22, sinon les deux se disputent la place. Le SSH d'administration vit maintenant sur un autre numéro, derrière un firewall ; le port 22 appartient au site.

La même machine sert aussi le site web : un petit conteneur Caddy tourne à côté du TUI, les deux lisant le même répertoire `content/`, derrière un seul nom de domaine avec du HTTPS automatique. (Le site aurait tout aussi bien pu vivre sur un CDN du genre GitHub Pages ; j'ai choisi une seule machine parce que le serveur SSH avait déjà besoin d'un toit, et parce que j'aime pouvoir tout déployer d'un seul `docker compose up`.)

Les détails fastidieux mais essentiels, ceux qu'une démo laisserait de côté :

- **Les clés d'hôte, c'est votre identité. Traitez-les comme telles.** Le serveur présente une clé d'hôte à chaque connexion ; si on la régénère à la légère, chaque visiteur se retrouve nez à nez avec l'effrayant `REMOTE HOST IDENTIFICATION HAS CHANGED`. Elle est générée une fois, stockée dans un volume, et jamais changée sur un coup de tête.
- **Un serveur SSH public attire les abus comme un aimant.** Les sessions inactives sont coupées, chaque session a un plafond de temps absolu, et il existe un plafond sur les connexions simultanées, pour qu'un script qui s'ennuie ne puisse ni bloquer la porte indéfiniment ni fork-bomber la machine.
- **Une session peut faire exactement une chose : regarder mon CV.** Pas de shell, pas d'authentification, pas d'accès aux fichiers. `activeterm` rejette tout ce qui n'est pas un vrai terminal interactif, et un programme Bubble Tea constitue *toute* la surface exposée. Ça reste un port ouvert sur internet, et ça se construit comme tel.

## Allez-y, alors

C'est en ligne. Même contenu, moitié des dépendances, zéro navigateur :

```bash
ssh stephan.zych.be
```

Et si vous êtes déjà ici à cliquer comme en 2010, appuyez sur <kbd>:</kbd> et lancez `ssh`. La commande sera copiée pour vous. Ensuite, ouvrez un vrai terminal, et allez voir l'autre moitié de la blague.

---

*Même contenu, moitié des dépendances, zéro navigateur : `ssh stephan.zych.be`.*

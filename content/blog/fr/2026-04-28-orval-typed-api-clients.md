---
layout: post.njk
title: "Je n'écris plus de clients API"
description: "Votre backend se décrit déjà en OpenAPI. Orval transforme cette description en client typé, hooks React Query, validateurs Zod et serveurs de mock, et il se moque de savoir si la spec vient de Laravel, Django ou Node."
date: 2026-04-28
tags: [typescript, openapi, tooling, api]
poster: /assets/content/data-stream.webp
ogImage: /assets/content/data-stream.jpg
---

> **En bref :** le client API écrit à la main, c'est le code qui a le plus de chances de mentir : il pourrit dès que le backend bouge. Votre backend publie déjà une spec **OpenAPI**, alors pointez [**Orval**](https://orval.dev/) dessus et récupérez un client entièrement typé, des hooks de requête natifs à votre framework, des validateurs Zod et des serveurs de mock, régénérés à chaque changement de spec. Arrêtez d'entretenir à la main la copie frontend du backend.

Je vais vous faire une confession qui devrait faire rougir n'importe quel architecte frontend : pendant des années, le code le plus sujet aux bugs dans tout ce que j'ai livré était celui où je *décrivais le backend au frontend*. Un dossier de `types.ts` écrits à la main, un wrapper autour de `fetch`, une interface `User` qui annonçait `email: string` alors que l'API avait discrètement commencé à renvoyer `email: string | null` trois sprints plus tôt. Ce fichier, personne ne le met à jour. Il pourrit sur place. Et TypeScript compile votre mensonge en toute confiance, jusqu'au jour où la production renvoie `null` et où toute la carte vous explose à l'écran.

La solution, ce n'est pas la discipline. La discipline, j'ai déjà essayé. Ce qui marche, c'est d'**arrêter d'écrire ce fichier à la main** et de laisser le contrat du backend le générer tout seul. C'est tout le pari d'[Orval](https://orval.dev/), et c'est devenu, sans bruit, la première chose que j'installe sur n'importe quel projet avec une vraie API.

## Le contrat existe déjà, vous l'ignorez simplement

N'importe quel framework backend sérieux sait émettre un **document [OpenAPI](https://www.openapis.org/)** : une description de chaque endpoint, chaque paramètre, chaque corps de requête, chaque forme de réponse, chaque enum, lisible par une machine. C'est du JSON ou du YAML, c'est versionné, et votre backend peut le produire automatiquement à partir du code qui existe déjà.

Ce document, c'est le contrat. Le problème n'a jamais été son absence. C'est que le frontend, historiquement, le réécrivait à la main dans un second langage, et que les deux versions dérivaient dès que quelqu'un livrait un changement. La source de vérité partagée existe déjà, elle s'appelle OpenAPI. Orval se contente de la lire et d'écrire la moitié frontend *pour vous*.

## Ce qu'Orval génère

Pointez-le vers une spec (une URL, un `openapi.json` local, peu importe) et il sort un client TypeScript typé. Mais « client typé », c'est très réducteur. D'une seule spec, vous récupérez, au choix, tout ça :

- **Des fonctions de requête entièrement typées** pour chaque endpoint. Un mauvais paramètre, une forme de corps erronée, un champ renommé : ça devient une vaguelette rouge à la compilation, pas une alerte Sentry à deux heures du matin.
- **Des hooks natifs à votre framework.** Du code idiomatique [TanStack Query](https://tanstack.com/query) (`react-query`), SWR, Vue Query, Svelte Query, Solid Query ou Angular, un hook par endpoint. Un `useListPets()` et un `useGetPetById()` qui connaissent déjà leurs types, leurs clés de cache et la forme de leurs erreurs.
- **Des schémas [Zod](https://zod.dev/)** pour la validation à l'exécution : la frontière où les données entrent vraiment dans votre application est confrontée à la spec, ce qui comble l'écart entre « TypeScript croit que c'est un `User` » et « le réseau a vraiment envoyé un `User` ».
- **Des handlers de mock [MSW](https://mswjs.io/) remplis de données [Faker](https://fakerjs.dev/).** C'est celui-là qui convainc tout le monde. Orval lit la spec et monte un faux serveur (des réponses à l'allure crédible pour chaque endpoint), si bien que le frontend peut être construit et testé contre une API que *l'équipe backend n'a pas encore écrite*. Plus besoin que l'un attende l'autre : la spec fait office de poignée de main, et chaque équipe avance de son côté en s'appuyant sur elle.

Une seule spec se déploie en éventail sur tous les artefacts que vous auriez sinon dû maintenir à la main :

```mermaid
flowchart LR
  spec["Spec OpenAPI<br/>openapi.json"] --> orval(["npx orval"])
  orval --> client["Client typé<br/>fonctions de requête"]
  orval --> hooks["Hooks de framework<br/>TanStack / SWR / …"]
  orval --> zod["Schémas Zod<br/>validation runtime"]
  orval --> mocks["MSW + Faker<br/>serveur de mock"]
```

La config vit dans un seul fichier, et elle se lit à peu près comme on s'y attend :

```ts
// orval.config.ts
import { defineConfig } from 'orval';

export default defineConfig({
  api: {
    input: 'https://api.example.com/openapi.json',
    output: {
      mode: 'tags-split',          // un dossier par tag d'API, pas un fichier de 9000 lignes
      target: 'src/api/generated',
      client: 'react-query',
      mock: true,                  // émet aussi les handlers MSW
      override: {
        mutator: { path: 'src/api/http.ts', name: 'http' }, // votre propre instance axios/fetch
      },
    },
  },
});
```

La boucle, ensuite, est toute simple : le backend publie un changement de spec → vous lancez `npx orval` → TypeScript s'allume partout où le contrat a bougé → vous réparez l'UI, le compilateur vous tenant la main à chaque étape. Branchez ça sur la CI et un client périmé devient une *build qui échoue*, pas une surprise découverte en production. Utiliser l'API ressemble à ça, et c'est pareil dans chaque composant :

```ts
const { data, isLoading, error } = useListPets({ status: 'available' });
//      ^? Pet[]   : entièrement typé, de bout en bout, généré, jamais édité à la main
```

## Il se moque totalement de votre backend

C'est le moment où l'outil arrête d'être « un sympathique gadget React » pour devenir un choix d'**architecture**. Orval ne consomme que de l'OpenAPI. Il ne sait pas ce qui a produit la spec, et il n'en a rien à faire. Le format d'échange est neutre, donc le même pipeline de codegen frontend tourne tel quel sur des stacks totalement différentes. J'ai fait les trois.

**Laravel.** Le versant PHP de mon métier. Ici, on n'écrit pas l'OpenAPI à la main : on laisse [Scramble](https://scramble.dedoc.co/) l'inférer directement des controllers, des form requests et des API resources (sans annotation, il lit vos types tels qu'ils sont), ou [Scribe](https://scribe.knuckles.wtf/) si vous préférez la voie annotée. Dans les deux cas, vous récupérez un `openapi.json` qu'Orval sait digérer :

```bash
php artisan scramble:export   # → openapi.json, directement depuis votre code existant
```

**Django / Wagtail.** Une API Django REST Framework équipée de [drf-spectacular](https://drf-spectacular.readthedocs.io/) sort un document OpenAPI 3 propre, directement depuis vos serializers et vos viewsets. Les montages headless de Wagtail reposent sur cette même couche DRF, ou sur [Django Ninja](https://django-ninja.dev/), typé Pydantic de bout en bout et qui émet de l'OpenAPI par défaut. Pointez Orval sur le résultat, et vos modèles Python se transforment en hooks React typés :

```bash
./manage.py spectacular --file openapi.yml
```

**Next.js / Node.** [NestJS](https://docs.nestjs.com/openapi/introduction) construit sa spec à partir des décorateurs ; [Fastify](https://github.com/fastify/fastify-swagger) et [zod-openapi de Hono](https://hono.dev/examples/zod-openapi) la tirent de vos schémas Zod, si bien que la validation à l'exécution *est* la documentation. Même quand toute la stack tourne en TypeScript, le codegen reste utile : il garantit que le client colle au contrat publié par le serveur, pas à ce que vous croyiez vous souvenir du comportement de ce serveur.

Trois langages, trois ORM, trois écosystèmes : **un seul pipeline frontend.** Que je passe d'un client Laravel à un build headless Wagtail puis à un service Node, la couche API de l'application React garde *la même forme* : un dossier généré, un hook `react-query` par endpoint, des mocks MSW pour les tests. Le backend devient un détail d'implémentation derrière une spec. Mes conventions frontend cessent d'être du folklore propre à chaque projet pour devenir un boilerplate reproductible - ce qui, si vous avez lu mon [whoami](/fr/whoami/), résume à peu près toute ma personnalité.

## Le prix à payer

Ce n'est pas gratuit, et je vous vendrais du vent si je prétendais le contraire :

- **C'est disproportionné pour un prototype de week-end.** Trois endpoints et un `fetch` font très bien l'affaire. Gardez cet outil pour quand il y a un vrai contrat, une vraie équipe et un vrai coût à la dérive.
- **Vous héritez d'une dépendance d'exécution et d'un dossier généré** dans votre repo. Le code généré reste du code : on le commit, on relit les diffs, et `npx orval` se traite comme une étape de build qui a un propriétaire.
- **Une inférence de types trop lourde peut ralentir l'IDE** sur de grosses specs, et les hooks TanStack générés cachent une partie de la gestion de réponse dans la librairie : un bug bizarre vous oblige parfois à aller lire du code généré. Pénible. Toujours moins cher que le bug que ça évite.

Rien de tout ça ne l'emporte sur le bénéfice principal. La dérive entre le frontend et le backend n'est pas un agacement d'outillage, c'est un **contrat rompu** : deux équipes qui ne sont plus d'accord sur la réalité, et qui l'apprennent en production. Orval fait de la spec l'unique source de vérité et la convertit en code frontend vivant, typé, mockable, qui se resynchronise d'une seule commande.

J'ai pas mal d'opinions sur l'outillage de build. Celle-ci fait partie des rares qui soient simplement *correctes* : arrêtez d'écrire à la main ce qu'une machine peut dériver d'un document que votre backend publie déjà. Laissez la spec écrire le client.

---

*Références : [docs Orval](https://orval.dev/) · [orval sur npm](https://www.npmjs.com/package/orval) · [orval-labs/orval](https://github.com/orval-labs/orval) · générateurs de spec [Scramble](https://scramble.dedoc.co/), [drf-spectacular](https://drf-spectacular.readthedocs.io/), et [NestJS Swagger](https://docs.nestjs.com/openapi/introduction).*

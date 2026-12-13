# DevOpsLab API

[![DevOpsLab CI](https://github.com/Tidiane-diallo/devOpsLab/actions/workflows/ci.yml/badge.svg)](https://github.com/Tidiane-diallo/devOpsLab/actions/workflows/ci.yml)

Projet personnel d'apprentissage DevOps. Une petite API REST de gestion de tâches
(Node.js / TypeScript / Express) sert de support à une chaîne complète :
**build → analyse statique → tests → image Docker → publication sur GHCR →
déploiement automatique sur Render**, avec **supervision Prometheus / Grafana /
Alertmanager** et alertes Discord.

---

## Sommaire

- [Fonctionnalités](#fonctionnalités)
- [Pile technique](#pile-technique)
- [Chaîne CI/CD](#chaîne-cicd)
- [Supervision et alertes](#supervision-et-alertes)
- [Tests](#tests)
- [Démarrage local](#démarrage-local)
- [Démarrage avec Docker Compose](#démarrage-avec-docker-compose)
- [Variables d'environnement et secrets](#variables-denvironnement-et-secrets)
- [Scripts npm](#scripts-npm)
- [Structure du dépôt](#structure-du-dépôt)

---

## Fonctionnalités

| Méthode | Route | Description |
|---------|-------|-------------|
| `GET` | `/` | Message de vérification du déploiement |
| `GET` | `/health` | Sonde de santé (`{ "status": "ok" }`) |
| `GET` | `/api/tasks` | Liste des tâches |
| `GET` | `/api/tasks/:id` | Détail d'une tâche |
| `POST` | `/api/tasks` | Création d'une tâche (`title`, `scheduledAt`) |
| `PATCH` | `/api/tasks/:id` | Mise à jour du statut `completed` |
| `DELETE` | `/api/tasks/:id` | Suppression d'une tâche |
| `GET` | `/docs` | Documentation OpenAPI (Swagger UI) |
| `GET` | `/metrics` | Métriques au format Prometheus |

Les entrées sont validées côté serveur (titre obligatoire, date ISO valide,
identifiant entier positif) et les erreurs renvoient des codes HTTP explicites
(`400`, `404`).

L'exposition de `/metrics` est conditionnée par la variable `METRICS_ENABLED` :
la route répond `404` lorsqu'elle n'est pas activée.

## Pile technique

- **Runtime** : Node.js 24
- **Langage** : TypeScript 6 (modules ESM)
- **Framework** : Express 5
- **Documentation** : OpenAPI + `swagger-ui-express`
- **Tests** : Vitest + Supertest
- **Qualité** : ESLint (`typescript-eslint`)
- **Conteneurisation** : Docker (build multi-étapes) + Docker Compose
- **CI/CD** : GitHub Actions, GitHub Container Registry (GHCR), Render
- **Observabilité** : Prometheus, Grafana, Alertmanager, notifications Discord

## Chaîne CI/CD

Le workflow [`.github/workflows/ci.yml`](.github/workflows/ci.yml) se déclenche
sur les `push` vers `main` et `feature/**`, ainsi que sur les *pull requests*
vers `main`. Il enchaîne trois jobs.

### 1. `verify` — Vérifier DevOpsLab

1. Récupération du code et installation de Node.js 24 (cache npm)
2. `npm ci`
3. Analyse statique : `npm run lint`
4. Tests automatisés : `npm test`
5. Compilation TypeScript : `npm run build`
6. Construction de l'image Docker (validation du `Dockerfile`)

### 2. `publish` — Publier sur GHCR

Exécuté uniquement sur un `push` vers `main`, après succès de `verify`.
Construction via Docker Buildx, puis publication de deux tags :

```
ghcr.io/tidiane-diallo/devopslab-api:latest
ghcr.io/tidiane-diallo/devopslab-api:sha-<commit>
```

L'authentification utilise le `GITHUB_TOKEN` du workflow, avec la permission
`packages: write` accordée au seul job concerné.

### 3. `deploy` — Déployer sur Render

Appel du *deploy hook* Render en lui passant l'image taguée par le SHA du
commit, ce qui garantit que l'environnement déployé correspond exactement à
l'image qui vient d'être testée et publiée. Le job échoue explicitement si le
secret `RENDER_DEPLOY_HOOK` est absent.

## Supervision et alertes

`compose.yaml` démarre, en plus de l'API, une pile d'observabilité complète :

| Service | Image | Port local |
|---------|-------|------------|
| API | `devopslab-api:1.0` | `127.0.0.1:5000` |
| Prometheus | `prom/prometheus:v3.16.0` | `127.0.0.1:9090` |
| Grafana | `grafana/grafana:13.3.2` | `127.0.0.1:3001` |
| Alertmanager | `prom/alertmanager:v0.35.1` | `127.0.0.1:9093` |

Un intergiciel Express instrumente chaque requête et alimente deux métriques
(`devopslab_http_requests_total` et la durée des requêtes), étiquetées par
méthode, route et code de statut. Les appels à `/metrics` et à `/docs` sont
exclus du comptage.

Deux règles d'alerte sont définies dans
[`monitoring/alerts.yml`](monitoring/alerts.yml) :

- **`DevOpsLabAPIDown`** (*critical*) — la cible ne répond plus depuis au moins
  une minute ;
- **`DevOpsLabHigh5xxErrorRate`** (*warning*) — plus de 10 % des requêtes
  renvoient une erreur `5xx` sur une fenêtre de 5 minutes.

Alertmanager relaie ces alertes vers un canal Discord via un webhook monté en
lecture seule depuis `.secrets/discord-webhook-url` (le fichier n'est pas
versionné).

## Tests

Suite Vitest exécutée en intégration continue :

| Fichier | Portée |
|---------|--------|
| `tests/health.test.ts` | Sonde de santé |
| `tests/tasks.routes.test.ts` | Tests d'intégration des routes HTTP |
| `tests/task.validation.test.ts` | Validation du titre des tâches |
| `tests/swagger.test.ts` | Exposition de la documentation OpenAPI |
| `tests/monitoring.test.ts` | Exposition conditionnelle des métriques |

```bash
npm test
```

## Démarrage local

Prérequis : Node.js 24 et npm.

```bash
npm ci
npm run build
npm run start:local
```

`start:local` charge les variables depuis un fichier `.env` à la racine :

```dotenv
PORT=3000
METRICS_ENABLED=true
```

L'API est alors disponible sur `http://localhost:3000`, la documentation sur
`http://localhost:3000/docs`.

## Démarrage avec Docker Compose

```bash
docker compose up --build
```

- API : <http://127.0.0.1:5000>
- Swagger UI : <http://127.0.0.1:5000/docs>
- Prometheus : <http://127.0.0.1:9090>
- Grafana : <http://127.0.0.1:3001>
- Alertmanager : <http://127.0.0.1:9093>

Tous les ports sont volontairement liés à `127.0.0.1` afin de ne pas exposer la
pile de supervision sur le réseau.

## Variables d'environnement et secrets

| Nom | Portée | Rôle |
|-----|--------|------|
| `PORT` | application | Port d'écoute HTTP |
| `METRICS_ENABLED` | application | Active la route `/metrics` lorsque la valeur vaut `true` |
| `RENDER_DEPLOY_HOOK` | secret GitHub | URL du *deploy hook* Render |
| `.secrets/discord-webhook-url` | fichier local | Webhook Discord utilisé par Alertmanager |

Aucun secret n'est versionné : `.gitignore` et `.dockerignore` excluent `.env`
et `.secrets/`.

## Scripts npm

| Script | Commande | Rôle |
|--------|----------|------|
| `build` | `tsc` | Compile TypeScript vers `dist/` |
| `start` | `node dist/server.js` | Démarre l'application compilée |
| `start:local` | `node --env-file=.env dist/server.js` | Démarre en chargeant `.env` |
| `lint` | `eslint src` | Analyse statique |
| `test` | `vitest run` | Exécute la suite de tests |

## Structure du dépôt

```
.
├── .github/workflows/ci.yml   Chaîne CI/CD (verify → publish → deploy)
├── monitoring/                Configuration Prometheus, règles d'alerte, Alertmanager
├── src/
│   ├── docs/                  Document OpenAPI
│   ├── monitoring/            Registre et métriques Prometheus
│   ├── tasks/                 Stockage et validation des tâches
│   ├── app.ts                 Routes et intergiciels Express
│   └── server.ts              Point d'entrée HTTP
├── tests/                     Tests unitaires et d'intégration (Vitest + Supertest)
├── Dockerfile                 Image de production (build multi-étapes)
└── compose.yaml               API + Prometheus + Grafana + Alertmanager
```

# DevOpsLab — API REST, CI/CD et supervision

Projet pratique DevOps basé sur une API REST Node.js/TypeScript. Il illustre le cycle de livraison d'une application : **développement → tests automatisés → image Docker → publication GHCR → déploiement Render → supervision → alertes → retour arrière**.

- **Dépôt :** https://github.com/Tidiane-diallo/devOpsLab
- **API en ligne :** https://devopslab-api.onrender.com
- **Documentation interactive :** https://devopslab-api.onrender.com/docs/
- **Point de contrôle de santé :** https://devopslab-api.onrender.com/health

> **Périmètre :** projet de démonstration et d'apprentissage. L'API n'utilise pas de base de données persistante ; les tâches sont conservées en mémoire et perdues au redémarrage. La supervision Prometheus/Grafana décrite ici concerne les conteneurs **locaux**, et non directement l'instance Render.

## 1. Objectifs

- Développer et tester une API REST documentée avec Swagger/OpenAPI.
- Construire et lancer une image Docker reproductible.
- Faire vérifier automatiquement les changements par GitHub Actions.
- Publier des images versionnées dans GitHub Container Registry (GHCR).
- Déployer une image correspondant à un commit précis sur Render.
- Collecter les métriques avec Prometheus et les visualiser dans Grafana.
- Déclencher des alertes et transmettre les notifications à Discord avec Alertmanager.
- Démontrer le rollback applicatif et l'annulation d'un commit avec `git revert`.

## 2. Technologies et architecture

| Composant | Technologie | Rôle |
| --- | --- | --- |
| API | Node.js 24, TypeScript, Express 5 | Endpoints HTTP et logique des tâches |
| Tests | Vitest, Supertest | Tests automatisés de l'API |
| Documentation | OpenAPI, Swagger UI | Exploration interactive des routes |
| Conteneurisation | Docker, Docker Compose | Exécution et assemblage des services locaux |
| CI/CD | GitHub Actions | Vérification, publication, déclenchement du déploiement |
| Registre | GHCR | Stockage des images Docker |
| Hébergement | Render | Exécution publique de l'API |
| Supervision | Prometheus, Grafana | Collecte, interrogation et visualisation des métriques |
| Alertes | Prometheus Alerting, Alertmanager, Discord | Détection, regroupement et notifications |

```mermaid
flowchart TD
    Dev[Développeur] --> PR[GitHub — branche / Pull Request]
    PR --> CI[GitHub Actions — lint, tests, build, Docker]
    CI -->|push sur main, après succès| GHCR[GHCR — latest + sha du commit]
    GHCR --> Hook[Deploy hook Render]
    Hook --> Render[API publique sur Render]

    subgraph Local[Supervision locale avec Docker Compose]
      API[API locale :3000] -->|/metrics| Prom[Prometheus :9090]
      Prom --> Graf[Grafana :3001]
      Prom --> AM[Alertmanager :9093]
      AM --> Discord[Salon Discord d'alertes]
    end
```

**Point important :** la réussite du job GitHub Actions « Déployer » signifie que le deploy hook a été appelé avec succès ; elle ne prouve pas à elle seule que Render a terminé et validé le nouveau démarrage. L'état **Live** et la route `/health` doivent être contrôlés séparément.

## 3. Prérequis

- Git.
- Node.js **24** et npm (recommandé pour reproduire l'environnement CI).
- Docker Desktop avec le moteur Docker en cours d'exécution, et Docker Compose V2.
- Pour les notifications Discord : un webhook privé créé dans le salon de destination.

## 4. Installation et lancement local

### Récupération et tests

```powershell
git clone https://github.com/Tidiane-diallo/devOpsLab.git
cd devOpsLab
npm ci
npm run lint
npm test
npm run build
```

Les derniers tests effectués pendant la réalisation du projet ont validé **24 tests répartis dans 5 fichiers**. Le résultat peut évoluer si le code est modifié.

### Préparer le webhook Discord

Dans le dossier racine du projet :

1. Créer le répertoire `.secrets` s'il n'existe pas.
2. Créer le fichier `.secrets/discord-webhook-url` contenant **uniquement l'URL complète du webhook Discord**.
3. Ne jamais committer, publier, afficher dans une capture ou partager cette URL.
4. Vérifier que le dossier `.secrets/` est exclu de Git et du contexte de build Docker (`.gitignore`, `.dockerignore`).

```powershell
New-Item -ItemType Directory -Force .secrets | Out-Null
git check-ignore .secrets/discord-webhook-url
```

> Le fichier doit exister avant le lancement d'Alertmanager : Docker Compose le monte en lecture seule à l'intérieur du conteneur. Le README ne contient volontairement aucune URL privée.

### Démarrer l'ensemble des services

```powershell
docker compose up -d --build
docker compose ps
```

| Service | Adresse locale |
| --- | --- |
| API | http://localhost:5000 |
| API / santé | http://localhost:5000/health |
| Swagger | http://localhost:5000/docs/ |
| Métriques Prometheus de l'API | http://localhost:5000/metrics |
| Prometheus | http://localhost:9090 |
| Grafana | http://localhost:3001 |
| Alertmanager | http://localhost:9093 |

Les ports sont publiés sur `127.0.0.1` (accès local à la machine). L'API écoute sur le port **3000 à l'intérieur du conteneur**, exposé comme **5000 sur l'hôte**.

Vérifications rapides :

```powershell
curl.exe -i http://localhost:5000/health
curl.exe -i http://localhost:5000/metrics
```

Les réponses attendues sont **HTTP 200** dans l'environnement Docker Compose : `METRICS_ENABLED=true` y est configuré pour que Prometheus puisse collecter les métriques.

Pour arrêter les services sans détruire les volumes :

```powershell
docker compose down
```

> Ne pas utiliser `docker compose down -v` sans raison : cette option supprime également les volumes de données de Prometheus, Grafana et Alertmanager.

## 5. API et documentation Swagger

| Méthode | Route | Fonction |
| --- | --- | --- |
| `GET` | `/` | Message de confirmation |
| `GET` | `/health` | État de santé, réponse `{ "status": "ok" }` |
| `GET` | `/docs/` | Documentation Swagger UI |
| `GET` | `/api/tasks` | Liste des tâches |
| `POST` | `/api/tasks` | Création d'une tâche (notamment `title` et `scheduledAt`) |
| `GET` | `/api/tasks/:id` | Consultation d'une tâche |
| `PATCH` | `/api/tasks/:id` | Modification de l'état d'achèvement |
| `DELETE` | `/api/tasks/:id` | Suppression d'une tâche |
| `GET` | `/metrics` | Métriques au format Prometheus **uniquement lorsque `METRICS_ENABLED=true`** |

Utiliser Swagger pour consulter les schémas exacts des requêtes et des réponses, y compris les contraintes de validation : http://localhost:5000/docs/.

**Sécurité :** l'API de démonstration ne possède pas d'authentification utilisateur. Ne pas y enregistrer de données personnelles ou sensibles. Les opérations CRUD ne disposent pas de persistance au-delà de la durée de vie du processus.

## 6. Pipeline GitHub Actions

Fichier : [`.github/workflows/ci.yml`](.github/workflows/ci.yml).

1. **Verify** (`Vérifier DevOpsLab`) : récupération du code, Node.js 24, `npm ci`, ESLint, Vitest, compilation TypeScript et construction Docker.
2. **Publish** (`Publier DevOpsLab sur GHCR`) : uniquement après réussite de `verify`, lors d'un push sur `main` ; publication des tags `latest` et `sha-<commit>`.
3. **Deploy** (`Déployer DevOpsLab sur Render`) : uniquement après réussite de `publish` ; appel du deploy hook stocké dans le secret GitHub `RENDER_DEPLOY_HOOK` avec l'URL de l'image liée au SHA du commit.

Image publiée : `ghcr.io/tidiane-diallo/devopslab-api`.

**Politique de collaboration :** créer une branche `feature/...`, ouvrir une Pull Request vers `main` et attendre la réussite de la vérification avant fusion. La publication et le déploiement sont réservés aux pushes sur `main`, pas aux simples Pull Requests.

Pour le service déployé sur Render, vérifier séparément :

```powershell
curl.exe -s -o NUL -w "Health: %{http_code}\n" https://devopslab-api.onrender.com/health
curl.exe -s -o NUL -w "Metrics: %{http_code}\n" https://devopslab-api.onrender.com/metrics
```

Comportement observé après la restauration de la version Monitoring : **`/health = 200`**, **`/metrics = 404`**. L'accès public à `/metrics` est volontairement désactivé ; le suivi Prometheus actuel s'applique à l'environnement local.

## 7. Observabilité : Prometheus et Grafana

- Configuration de collecte : [`monitoring/prometheus.yml`](monitoring/prometheus.yml).
- Règles d'alertes : [`monitoring/alerts.yml`](monitoring/alerts.yml).
- Configuration des notifications : [`monitoring/alertmanager.yml`](monitoring/alertmanager.yml).
- Tableau de bord exporté : [`monitoring/grafana/devopslab-dashboard.json`](monitoring/grafana/devopslab-dashboard.json).
- Instrumentation TypeScript : [`src/monitoring/metrics.ts`](src/monitoring/metrics.ts).

Prometheus interroge `http://api:3000/metrics` toutes les **10 secondes** et évalue les règles toutes les **10 secondes**.

Métriques principales :

- `up{job="devopslab-api"}` : disponibilité de la cible (1 si collecte réussie, 0 sinon).
- `devopslab_http_requests_total` : compteur de requêtes HTTP selon la méthode, la route et le statut.
- `devopslab_http_request_duration_seconds` : histogramme de durée des requêtes.
- Métriques par défaut de processus Node.js (mémoire et autres statistiques système exposées par le client).

Le dashboard Grafana contient **cinq panneaux** : mémoire RSS, volume de requêtes par statut, débit de requêtes, proportion d'erreurs HTTP 5xx et durée moyenne des requêtes. Le fichier JSON est versionné dans Git ; il est **exporté, mais non provisionné automatiquement**. Pour le restaurer, ouvrir Grafana sur `http://localhost:3001`, configurer la source de données Prometheus à `http://prometheus:9090`, puis importer le JSON du dossier `monitoring/grafana`.

### Alertes

| Nom | Condition | Délai avant `FIRING` |
| --- | --- | --- |
| `DevOpsLabAPIDown` | `up{job="devopslab-api"} == 0` | 1 minute |
| `DevOpsLabHigh5xxErrorRate` | Taux d'erreurs 5xx supérieur à 10 % sur la fenêtre de 5 minutes | 1 minute |

Alertmanager reçoit les alertes Prometheus puis envoie les messages **`FIRING`** et **`RESOLVED`** dans Discord. Les deux types de notifications ont été testés et observés pendant le projet.

### Démonstration d'un incident local

```powershell
# Simuler une API indisponible
docker compose stop api

# Observer l'alerte dans Prometheus et la notification Discord
# http://localhost:9090/alerts
# http://localhost:9093

# Rétablir le service
docker compose start api
```

Attendre que `DevOpsLabAPIDown` passe en `FIRING`, puis en `INACTIVE` après redémarrage. La notification `RESOLVED` peut être différée par le regroupement effectué par Alertmanager. **Prometheus signale l'incident, mais ne redémarre pas automatiquement l'API.**

La simulation HTTP 500 utilisée pendant les tests a été retirée de la version normale de l'application ; la route `/__demo__/error-500` renvoie **404**.

## 8. Rollback : restauration sur Render

La page **Render → `devopslab-api` → Deploys** permet de retrouver un déploiement précédent et d'utiliser l'action **Rollback**.

Démonstration réellement effectuée :

1. Version Monitoring `430a03c` initialement **Live**.
2. Retour à l'ancienne version `7989d70` : déploiement **Live** confirmé.
3. Restauration de la version Monitoring `430a03c` : déploiement **Live** confirmé.
4. Contrôles de santé après restauration : `/health = 200` et `/metrics = 404`.

Cette opération agit sur **la version exécutée sur Render**, pas sur l'historique Git ni sur une éventuelle base de données. Les images Docker versionnées par commit facilitent l'identification de la version à restaurer. Après un rollback, vérifier les paramètres de déploiement automatique de Render et les éventuelles interactions avec le deploy hook GitHub Actions.

## 9. `git revert` : annuler un commit sans effacer l'historique

Contrairement au rollback Render, `git revert` crée un **nouveau commit** dont les modifications inversent celles d'un ancien commit. Pour une démonstration sans risque, faire l'exercice **sur une branche locale dédiée**, sans pousser cette branche ni modifier `main`.

```powershell
git switch main
git pull --ff-only origin main
git switch -c demo/git-revert

Set-Content -Path revert-demo.txt -Value "Modification volontairement incorrecte"
git add revert-demo.txt
git commit -m "demo: add incorrect temporary file"

git revert --no-edit HEAD
Test-Path revert-demo.txt
git log -3 --oneline
git status --short
```

Résultat attendu : `Test-Path` renvoie `False`, mais l'historique contient **le commit de création et le commit d'annulation**. Pour terminer l'exercice sans affecter l'application : `git switch main`. Ne pas tenter de faire un `git revert HEAD` sur `main` pour cette démonstration.

## 10. Limites connues et précautions

- **Persistance :** tâches conservées uniquement en mémoire, donc perdues lors d'un redémarrage/redéploiement.
- **Sécurité applicative :** API de démonstration publique sans authentification ; ne pas l'utiliser avec des données sensibles.
- **Observabilité :** supervision locale Docker Compose ; elle ne constitue pas une surveillance directe de Render.
- **Déploiement :** le job de déclenchement Render ne contient pas de vérification automatique de disponibilité de la nouvelle version ; effectuer un contrôle `/health` après l'état Live.
- **Secrets :** garder le webhook Discord dans `.secrets/discord-webhook-url`, hors Git et hors contexte de build Docker ; garder `RENDER_DEPLOY_HOOK` dans les secrets du dépôt GitHub.
- **Dashboard :** l'export Grafana doit être importé manuellement si le volume Grafana est perdu.
- **Rollback :** un retour à une ancienne version de l'application ne restaure pas des données ou migrations de base de données.

## 11. Démonstration synthétique pour l'évaluation

1. Présenter le dépôt, la structure et la documentation Swagger.
2. Montrer les **24 tests réussis** et un workflow GitHub Actions vert.
3. Expliquer l'ordre **Verify → Publish GHCR → Deploy hook Render**.
4. Montrer l'API Render répondant `200` sur `/health` et `404` sur `/metrics`.
5. Ouvrir Grafana : tableau de bord des cinq indicateurs ; dans Prometheus, montrer `up{job="devopslab-api"}`.
6. Arrêter l'API locale, observer `FIRING` et la notification Discord ; redémarrer et observer `RESOLVED`.
7. Expliquer les deux déploiements Render observés : `430a03c → 7989d70 → 430a03c`.
8. Sur la branche locale `demo/git-revert`, montrer les deux commits et la disparition du fichier temporaire.
9. Conclure sur les limites : pas de base de données persistante, monitoring local, déploiement externe déclenché sans contrôle de disponibilité complet.

## Références

- [Documentation Git — git revert](https://git-scm.com/docs/git-revert)
- [GitHub Actions — documentation](https://docs.github.com/actions)
- [Prometheus — configuration et alertes](https://prometheus.io/docs/prometheus/latest/configuration/configuration/)
- [Alertmanager — configuration](https://prometheus.io/docs/alerting/latest/configuration/)
- [Render — documentation](https://render.com/docs)

---

**DevOpsLab** — projet pédagogique mettant en pratique l'intégration continue, la livraison continue et l'observabilité.

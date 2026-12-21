# Butterfly - Frontend

Interface web de la plateforme d'apprentissage Butterfly. Application monopage en Vue 3 qui
consomme l'API REST du backend et adapte l'interface au rôle du compte connecté.

## Sommaire

- [Espaces par rôle](#espaces-par-rôle)
- [Pile technique](#pile-technique)
- [Démarrage](#démarrage)
- [Architecture](#architecture)
- [Points de conception](#points-de-conception)
- [Qualité](#qualité)
- [Image Docker](#image-docker)
- [Intégration continue](#intégration-continue)
- [Conventions](#conventions)
- [Historique des versions](#historique-des-versions)

## Espaces par rôle

| Rôle | Espace |
|---|---|
| Apprenant (`USER`) | Tableau de bord, blocs et modules avec verrous, cours, exercices à rendre, quiz, badges, profil |
| Formateur (`TEACHER`) | Tableau de bord, contenus pédagogiques, file de correction, suivi des apprenants de son périmètre |
| Gestionnaire (`MANAGER`) | Administration de l'organisme : tableau de bord, apprenants et formateurs, promotions, contenus, blocs informatifs |
| Administrateur (`ADMIN`) | Tout, y compris la corbeille, les badges, les réglages de la plateforme et les autres administrateurs |

Le rôle vient toujours du serveur. L'interface masque ce qu'un rôle ne peut pas faire, mais c'est
le backend qui contrôle les droits.

## Pile technique

| Composant | Rôle |
|---|---|
| Vue 3 (Composition API, `<script setup>`) | Framework |
| Vue Router 5 | Routage et gardes par rôle |
| Pinia 4 | Session et rôle |
| Axios | Client HTTP et intercepteurs |
| Tailwind CSS 4 | Styles, palette « Cobalt sky » dans `src/style.css` |
| Vite 8, Vitest | Construction et tests |
| marked, highlight.js, DOMPurify | Rendu Markdown assaini avec coloration syntaxique |

Les polices (Inter, Fira Code) sont livrées avec l'application, sans appel à Google Fonts. Les
icônes Material Symbols sont importées une par une dans `src/icons/registry.js` : un test signale
toute icône utilisée mais absente du registre.

## Démarrage

Prérequis : Node.js 24 (comme l'image et la CI) et le backend démarré.

```bash
npm install
npm run dev        # http://localhost:5173
npm run lint       # ESLint
npm test           # Vitest
npm run build      # production dans dist/
```

Variables lues à la construction, dans un `.env.local` :

```dotenv
# Préfixe de l'API, sans version : le client ajoute /v1 (sauf pour les médias).
VITE_API_URL=http://localhost:8080/api
VITE_APP_NAME=Butterfly
# Slogan du pied de page, | sépare les lignes.
VITE_APP_TAGLINE=
```

## Architecture

```
Vue -> service du domaine -> http (Axios + intercepteurs) -> API
 |
 Store Pinia (session, rôle) et routeur (gardes par rôle)
```

```
src/
  components/   composants réutilisables, sans appel à l'API
  composables/  logique réutilisable (pagination, navigation entre contenus...)
  layouts/      DefaultLayout et AuthLayout
  router/       routes et gardes
  services/     un module par domaine, seul point de contact avec l'API
  stores/       session (auth.js)
  utils/        fonctions pures, testées à côté (*.test.js)
  views/        une vue par page
```

Les vues n'appellent jamais Axios directement : elles passent par un service.

## Points de conception

**Jetons et sessions.** Le jeton d'accès est renouvelé avant l'envoi s'il expire dans les
30 secondes. Sur un 401, un seul rafraîchissement part et les requêtes en attente le partagent.
Entre onglets, un verrou `navigator.locks` sérialise ce rafraîchissement : deux onglets qui
présentent le même jeton seraient vus comme un rejeu et le backend révoquerait toutes les
sessions.

**Stockage.** Les jetons sont dans le `localStorage`, partagé par les onglets : un lien d'e-mail
retrouve la session. Sans « Se souvenir de moi », un cookie de session sert de témoin et les jetons
sont effacés à la fermeture du navigateur.

**Backend en redémarrage.** Sur 502, 503 ou 504, les lectures sont relancées pendant environ
1 min 30 avec un message « Mise à jour en cours ». Les écritures ne sont jamais relancées.

**Parcours e-mail.** Les chemins `/verification-email`, `/nouveau-mot-de-passe` et
`/activation-compte` doivent correspondre à la configuration `butterfly.mail.*` du backend.
- Le jeton est lu dans l'URL puis envoyé dans le corps de la requête.
- La confirmation d'adresse attend un clic : les messageries d'entreprise ouvrent les liens pour
  les analyser et consommeraient un lien confirmé à l'ouverture.
- Les messages de confirmation ne révèlent jamais si une adresse correspond à un compte.

**Retour après reconnexion.** Une session perdue renvoie à la connexion avec `redirect` : la
reconnexion ramène sur la page en cours.

**Cible `es2022`.** Une attente de premier niveau dans `main.js` bloquait le montage sous Chromium
et Firefox (interblocage avec les vues chargées à la demande). Elle est interdite dans le point
d'entrée, avec un `NOSONAR` motivé.

## Qualité

- Chaque champ a une étiquette liée par `for` et `id` au format `<écran>-<champ>`. Les champs sans
  étiquette visible utilisent `<label class="sr-only">`.
- Analyse SonarQube locale, SonarQube lancé depuis le dépôt de déploiement :

```bash
docker run --rm -e SONAR_HOST_URL=http://host.docker.internal:9000 -e SONAR_TOKEN=<jeton> -v "$(pwd):/usr/src" sonarsource/sonar-scanner-cli
```

Les signalements écartés (ARIA liés par Vue, sous-titres de vidéos, `autocomplete` sur un champ au
type dynamique) sont justifiés dans SonarQube ou par un commentaire au plus près du code.

## Image Docker

Construction en deux étapes : Vite produit les fichiers puis seule l'image nginx non privilégiée
(UID 101, port 8080) les sert. Node n'est pas dans l'image finale.

L'image est construite avec `VITE_API_URL=/api` : nginx réachemine `/api/` vers le backend. Une
seule origine, donc aucune question de CORS. Le nom et le slogan se changent avec `--build-arg`.

`nginx.conf.template` est un modèle : au démarrage, `${BACKEND_HOST}` et
`${NGINX_LOCAL_RESOLVERS}` sont remplacés. Le même fichier sert sous Docker Compose et sous
Kubernetes. Il gère :

- le retour à `index.html` pour toute route inconnue, pour que Vue Router la résolve ;
- `X-Forwarded-For` écrasé par l'adresse réelle pour que la limitation de débit du backend ne
  compte pas une valeur choisie par le client ;
- une taille d'envoi de 210 Mo pour les vidéos, plus basse sur les autres routes ;
- un cache disque des images publiques (`/api/media/images/`, en-tête `X-Cache-Status`) ;
- une CSP bloquante et les en-têtes de sécurité (HSTS est posé par Traefik) ;
- Swagger derrière une authentification basique, quand le profil du backend l'active.

## Intégration continue

`.github/workflows/ci.yml` tourne à chaque pull request poussée sur `main` et tag de version.

| Job | Contenu |
|---|---|
| `build` | ESLint, Vitest, construction Vite |
| `security` | Semgrep et Trivy (dépendances, secrets, Dockerfile) |
| `image` | Construction, scan Trivy de l'image, publication dans GHCR. Seulement si les deux précédents passent |
| `deploy-staging` | Sur `main` : inscrit `sha-<commit>` dans le staging de `butterfly-deploy` qu'Argo CD déploie |
| `prepare-prod` | Sur un tag : prépare la branche `prod/<dépôt>-<version>` de `butterfly-deploy`. Fusionner sa pull request déploie |

Les actions sont épinglées par SHA de commit. `ghcr-cleanup.yml` supprime chaque semaine les
anciennes images en gardant `main`, les versions publiées et les dix plus récentes.

## Conventions

- Identifiants de code en anglais. Commentaires, documentation et textes affichés en français.
- Couleurs uniquement par les tokens du thème.
- Commits Conventional Commits en anglais, branche et pull request pour toute modification. Le
  modèle `.github/pull_request_template.md` liste les vérifications avant fusion.
- Tags annotés `vMAJEUR.MINEUR.CORRECTIF` créés avec `-a` et `-m`. Message en anglais : un titre
  court, une ligne vide, trois à cinq puces. Le détail vit dans le CHANGELOG.

## Historique des versions

Version courante : **v4.0.0**. Historique complet : [CHANGELOG.md](CHANGELOG.md).

Prévu ensuite : tests de composants, composants de formulaire réutilisables, titre de page par
route, sous-titres des vidéos.

---

<p align="center">Réalisé par Chéridanh TSIELA</p>

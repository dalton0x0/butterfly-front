# Historique des versions - Butterfly Frontend

Toutes les versions notables de l'interface Butterfly, de la plus récente à la plus ancienne.

Le projet suit le versionnage sémantique. Une version majeure marque une rupture de
compatibilité, une mineure ajoute des capacités, un correctif répare sans rien ajouter.

Chaque version correspond à un tag Git annoté du même nom. Le titre de chaque section
renvoie vers la comparaison GitHub avec la version précédente, c'est-à-dire l'ensemble des
commits qu'elle apporte. La toute première version renvoie vers son tag n'ayant pas de prédécesseur.

---

## [v4.0.0](https://github.com/dalton0x0/butterfly-front/compare/v3.9.1...v4.0.0) - 2026-12-21

Nouvelle navigation. Une barre latérale propre à chaque rôle remplace l'ancien menu avec des
compteurs (corrections, apprenants à relancer) et une page Réglages. Dans un bloc, l'apprenant
retrouve ses modules dans la barre latérale, un bouton « Menu » pour revenir à la navigation
principale, un sommaire « Sur cette page » et un mode lecture. Le tableau de bord ouvre sur une
carte « Continuer » qui mène au prochain contenu. `Ctrl+K` ouvre une palette de recherche pour
aller vers une page, un bloc, un module ou un utilisateur. Les filtres de la liste des
utilisateurs sont gardés dans l'adresse.

Prérequis lisibles. Avant d'assigner ou de retirer un bloc, une fenêtre montre les blocs ajoutés
ou retirés en chaîne et demande confirmation. Un contenu verrouillé dit à l'apprenant ce qu'il
reste à terminer (« Terminez d'abord le bloc Java. »). Les badges affichent leur condition
d'obtention et leur avancement.

Imports et exports. Import d'utilisateurs depuis un fichier CSV avec aperçu, détection des
doublons et modèle à télécharger. Import de plusieurs cours Markdown en une fois. Export d'un bloc
en archive ZIP, import d'une archive et modèle d'import commenté. « Exporter en PDF » sur un cours,
un module ou un bloc (formateurs et administration pour le bloc). Un cours peut porter un support
PDF, présenté comme les fichiers joints des exercices avec aperçu.

Retouches : l'énoncé d'un exercice et ses fichiers occupent toute la largeur, la fenêtre « Nouveau
quiz » est plus large et moins haute.

## [v3.9.1](https://github.com/dalton0x0/butterfly-front/compare/v3.9.0...v3.9.1) - 2026-11-29

Corrections relevées par Lighthouse. Les boutons qui affichent ou masquent un mot de passe ont
un nom lisible par les lecteurs d'écran et une zone cliquable de 24 pixels au moins. Le gris des
légendes passe de `#6d8196` à `#586b80` pour atteindre un contraste de 4,5 sur toutes les
surfaces claires. `index.html` porte une meta description et `robots.txt` interdit
l'exploration par les moteurs de recherche. nginx répond par une 404 à une adresse avec
extension qui ne correspond à aucun fichier au lieu de renvoyer l'application avec un statut 200.

## [v3.9.0](https://github.com/dalton0x0/butterfly-front/compare/v3.8.2...v3.9.0) - 2026-11-29

Pendant un déploiement, le backend est injoignable environ une minute. Les lectures sont
désormais relancées jusqu'à son retour avec le message « Mise à jour en cours, reconnexion au
serveur... » au lieu d'une erreur. Les écritures ne sont pas relancées et affichent un message
d'indisponibilité explicite. Le renouvellement du jeton est relancé lui aussi sur 502 et 503 :
l'utilisateur n'est plus déconnecté si son jeton expire pendant la coupure.

## [v3.8.2](https://github.com/dalton0x0/butterfly-front/compare/v3.8.1...v3.8.2) - 2026-11-29

L'image Docker part de `nginx/nginx-unprivileged:1.30-alpine`. Le projet publie désormais sous
cet espace de noms et l'ancien (`nginxinc/`) n'était plus mis à jour. L'image embarque nginx
1.30.8 qui corrige les failles publiées le 18 novembre 2026 (dont CVE-2026-123007 et
CVE-2026-123633). Le scan Trivy de la CI bloquait la publication.

## [v3.8.1](https://github.com/dalton0x0/butterfly-front/compare/v3.8.0...v3.8.1) - 2026-11-26

Le réglage « Nouvelles inscriptions » du profil décrit le nouveau moment de l'envoi : quand un
compte créé par l'inscription publique confirme son adresse (backend v3.8.1).

## [v3.8.0](https://github.com/dalton0x0/butterfly-front/compare/v3.7.0...v3.8.0) - 2026-11-25

L'inscription n'ouvre plus de session : l'écran invite à confirmer son adresse par e-mail et
affiche le même message que l'adresse soit libre ou non. La page de confirmation attend un clic sur
« Confirmer mon adresse » au lieu de confirmer à l'ouverture : les messageries d'entreprise
(Microsoft Defender) ouvrent les liens reçus pour les analyser et consommaient le lien avant son
destinataire. Changer son adresse depuis le profil demande le mot de passe actuel. Les listes et
fiches d'utilisateurs affichent « Adresse non confirmée » au lieu de « Actif » pour un compte qui
n'a pas encore confirmé son adresse.

## [v3.7.0](https://github.com/dalton0x0/butterfly-front/compare/v3.6.0...v3.7.0) - 2026-11-20

Correction ouverte à l'administration. L'administrateur a le lien « Corrections » et le
gestionnaire aussi quand le réglage « Correction par les gestionnaires » est ouvert : la route
vérifie la même règle (`requiresReview`, `auth.canReview`). Ce réglage, réservé à
l'administrateur, rejoint `PlatformSettingsCard` et la navigation suit sans rechargement. La file
de correction et l'aperçu d'un apprenant nomment le correcteur, la page d'exercice de l'apprenant
indique « Corrigé par l'administration ». Cette mention est une pastille placée à côté du statut
(`reviewerChip`) avec une icône propre à l'administration pour ne pas passer inaperçue. La
modification d'un exercice affiche ses correcteurs en pastilles (`ExerciseCorrectors`).
L'administration en retire un d'un clic ou ouvre « Gérer les correcteurs », une fenêtre avec une
recherche parmi les formateurs du bloc. Le formateur voit les pastilles sans les modifier. La page
des membres d'un bloc ajoute la carte « Correcteurs des exercices » (`BlockCorrectorsCard`). Elle
signale un correcteur qui n'est plus formateur du bloc et transfère toutes ses corrections à un
autre formateur en une fois.

Propriétaire de la plateforme. Une pastille le signale dans la liste et sur la fiche. Sur un compte
que l'utilisateur connecté ne peut pas modifier, la fiche explique pourquoi et désactive ses
actions et la liste grise celles de la ligne (`canManageAccount`). Le rôle Admin n'est proposé
qu'au propriétaire (`grantableRoles`). Le propriétaire transfère la propriété depuis la fiche d'un
autre administrateur après confirmation.

Les sessions du profil commencent par l'appareil (« Firefox sur macOS ») puis donnent la date de
connexion, la dernière activité et l'adresse masquée. La date affichée jusqu'ici comme ouverture de
session était en réalité la dernière activité.

Le tableau de bord d'administration lit `GET /users/me/admin-dashboard` en une requête au lieu de
dix. Deux cartes s'ajoutent : les rendus qui attendent depuis le plus longtemps et les apprenants à
relancer. Les trois tableaux de bord partagent maintenant la même mise en page : un en-tête, quatre
indicateurs (`KpiCard`) puis des rangées de deux cartes de même largeur (`DashboardSection`). Pour
l'administration, les chiffres secondaires passent dans une carte « Plateforme » et les lignes
qu'un gestionnaire ne gère pas disparaissent. Le tableau « Mes blocs » du formateur donne le même
style à ses deux actions et surligne la ligne survolée. L'apprenant voit au plus quatre blocs avec
un lien « Tous mes blocs » et ses derniers badges sur toute la largeur.

La page d'un module affiche le vrai statut de chaque exercice (« En attente de correction »,
« À retravailler »...) au lieu de « À faire » dans les onglets Tous et Exercices. Les pastilles
viennent de `exerciseStatusChip` partagé avec « Mes exercices ». Le quiz réussi a sa pastille
« Réussi » dans l'onglet Quiz comme dans l'onglet Tous.

Les onglets Cours, Exercices et Quiz de l'aperçu d'un apprenant sont paginés par 10 au lieu
d'afficher 50 lignes. L'aperçu montre aussi ses badges (`UserBadgesCard`). Le tableau de bord
de l'apprenant affiche ses derniers gains d'XP (`XpHistoryCard`). La couleur des niveaux de badge
passe dans `badgeLevelColor`. « Mes badges » quitte le menu du compte pour la barre de navigation
de l'apprenant, à côté de ses autres pages.

`.trivyignore` ignore jusqu'au 27 novembre six failles de nginx 1.30.6, corrigées en 1.30.7 mais
pas encore dans l'image `nginx-unprivileged`. Aucune n'est atteignable avec la configuration du
conteneur (HTTP/1.1 sans TLS, sans HTTP/2, HTTP/3 ni proxy mail).

## [v3.6.0](https://github.com/dalton0x0/butterfly-front/compare/v3.5.0...v3.6.0) - 2026-11-17

Les tableaux défilent horizontalement sur petit écran : utilisateurs, apprenants, promotions,
corrections, résultats de quiz et tableau de bord du formateur. Chaque tableau reçoit une largeur
minimale et défile dans sa carte qui garde ses coins arrondis au lieu d'être coupé.

Nouvelle mise en page de la modification d'un utilisateur. L'identité avec la promotion pour un
apprenant et le rôle et statut forment une première rangée de deux cartes de même hauteur. Les
blocs assignés occupent toute la largeur en dessous, leur liste répartie en colonnes. Plus de grand
vide sous la carte d'identité.

Le tableau de bord d'administration regroupe les réglages dans une carte (`PlatformSettingsCard`) :
inscription publique et gestion des blocs réservée à l'administration. `SettingSwitch` affiche une
ligne de réglage et remplace `RegistrationToggle`. Quand la gestion des blocs est réservée, l'espace
de contenus du formateur masque la création, la modification et les prérequis des blocs, et
l'explique.

La file de correction propose un filtre « Mes exercices », activé par défaut pour un formateur :
les exercices qu'il a créés et ceux sans formateur pour auteur, c'est-à-dire ceux dont les
soumissions lui sont notifiées.

Requiert le backend v3.6.0.

---

## [v3.5.0](https://github.com/dalton0x0/butterfly-front/compare/v3.4.0...v3.5.0) - 2026-11-13

Écran des membres d'un bloc (`/admin/blocs/:id/membres`), pour l'administrateur et le gestionnaire.
Deux listes côte à côte, les membres et les comptes à ajouter, avec recherche, filtre de rôle et
cases à cocher. La sélection survit au changement de page et se vide quand un filtre change, pour
ne jamais agir sur des comptes qui ne sont plus affichés. Une promotion choisie dans le filtre
s'ajoute en entier après confirmation. Le composant `BlockMemberList` sert aux deux listes. L'écran
s'ouvre depuis l'en-tête d'un bloc ou depuis sa carte dans la liste des contenus, jamais pour un
bloc informatif.

Le formateur arrive désormais sur son tableau de bord (`/formateur`) et non plus sur la file de
correction : rendus qui attendent le plus, apprenants à relancer et, pour chaque bloc, apprenants
et rendus en attente. Un lien ouvre la file déjà filtrée sur un bloc.

Correction à la chaîne : dans l'onglet À corriger, enregistrer une correction ou demander une
reprise ouvre directement le rendu suivant, le curseur dans le champ de retour. La file se filtre
par bloc et se trie du plus ancien rendu au plus récent. Le compteur à côté du titre affiche le
total de la file et non plus le nombre de lignes de la page.

Cette version exige le backend v3.5.0. L'intégration continue prépare la mise en production de la
démonstration en même temps que celle de la production.

---

## [v3.4.0](https://github.com/dalton0x0/butterfly-front/compare/v3.3.0...v3.4.0) - 2026-11-11

Première version déployée sur Kubernetes en staging puis en production. Aucun changement de
l'API : cette version fonctionne avec le backend v3.3.0 comme v3.4.0.

Envoi des médias réparé (images, vidéos, suppression). Deux défauts se cumulaient. D'abord,
`mediaService` appelait `/api/v1/media/...`, alors que le backend sert les médias sans version
(`/api/media/...`) pour que les URL enregistrées dans les contenus restent valables d'une version
de l'API à l'autre. Il passe désormais la racine non versionnée (`apiRoot`, exportée par `http.js`)
et un test vérifie les adresses appelées. Ensuite, nginx répondait lui-même à
`POST /api/media/images` par une redirection vers `/api/media/images/`, le chemin de son cache
d'images, au lieu de transmettre l'envoi au backend : une image de plus de 1 Mo recevait une
erreur 413, une plus petite une redirection bloquée par la CSP. Une location exacte transmet
désormais l'envoi avec une limite de 10 Mo.

Mises à jour majeures : Vite 8 (avec `@vitejs/plugin-vue` 6), Pinia 4, Vue Router 5 et
`@eslint/js` 10. Elles n'ont demandé aucune modification du code.

`nginx.conf` devient un modèle, `nginx.conf.template`, complété au démarrage avec le nom du service
backend (`BACKEND_HOST`) et le résolveur DNS du conteneur. La même image fonctionne ainsi sous
Docker Compose et sous Kubernetes sans reconstruction. L'image tourne sous l'UID numérique 101,
exigé par `runAsNonRoot` de Kubernetes et applique à la construction les correctifs de sécurité
d'Alpine publiés depuis la dernière reconstruction de l'image de base (`apk upgrade`).

L'intégration continue ajoute une analyse de sécurité (Semgrep pour le code, Trivy pour les
dépendances, les secrets oubliés et le Dockerfile), puis, sur `main` et sur les tags de version,
construit l'image, la scanne et la publie dans GHCR (`ghcr.io/dalton0x0/butterfly-front`). Après
chaque image publiée depuis `main`, le staging se met à jour seul. Le `v-html` du rendu Markdown
est marqué `nosemgrep` avec sa justification : le HTML y passe par DOMPurify.

---

## [v3.3.0](https://github.com/dalton0x0/butterfly-front/compare/v3.2.0...v3.3.0) - 2026-11-09

Espace gestionnaire (rôle `MANAGER`) : tableau de bord, utilisateurs, promotions et contenus, sans
la corbeille, les badges ni la file de corrections. Il suit les apprenants depuis Utilisateurs
(« Aperçu et progression ») comme l'administrateur. Il ne voit que les apprenants et les
formateurs et le filtre de rôle ne propose que ceux-là (`manageableRoles`). La garde du routeur et
la recherche globale tiennent compte de sa portée (`hasGlobalScope`). La liste des utilisateurs
gagne un bouton qui remet les filtres à zéro. Cette version exige le backend v3.3.0.

Blocs informatifs : une case « Bloc informatif » apparaît pour l'administrateur et le gestionnaire.
Un tel bloc s'affiche avec une pastille « Informatif » et un bouton « Lire », sans progression ni
bouton « Marquer comme terminé ». Ses modules n'ont ni onglet exercices ou quiz, ni prérequis. Le
formateur ne les voit pas dans son espace de gestion et ils ne sont pas proposés à l'assignation.

Inscription publique : un interrupteur du tableau de bord l'ouvre ou la ferme. Fermée, la page de
connexion masque le lien « Créer un compte » et la page d'inscription l'explique au lieu d'afficher
le formulaire. Le profil propose la préférence « Nouvelles inscriptions ».

Les listes déroulantes ont la flèche et les couleurs de l'application. Dans Chrome et Edge 135 ou
plus, la liste ouverte est elle aussi stylée (`appearance: base-select`). Les autres navigateurs
gardent la liste du système. La cloche de la barre de navigation qui n'avait aucune action est retirée.

L'image de construction et la CI reviennent à Node 24 LTS : une mise à jour Dependabot les avait
passées sur Node 26 que tous les postes de développement ne peuvent pas installer. Dependabot ne
propose plus de version majeure de Node.

---

## [v3.2.0](https://github.com/dalton0x0/butterfly-front/compare/v3.1.0...v3.2.0) - 2026-11-08

Formats de fichier élargis pour les rendus et les pièces jointes : Word, Excel, PowerPoint et
OpenDocument rejoignent PDF, texte, images et ZIP. La liste vit dans `utils/fileFormats.js`, partagée
par les rendus et les pièces jointes et le format est reconnu à l'extension comme côté serveur :
un `.docx` choisi sur un poste sans Office n'est plus refusé. Un rendu accepte 20 Mo par fichier et
50 Mo au total, la limite de nginx. Une aide rappelle d'exporter un Google Docs en PDF ou DOCX.
L'icône d'un fichier suit son format. Cette version exige le backend v3.2.0.

Un lien ouvert depuis un e-mail, par exemple « Ouvrir les corrections », menait à la connexion quand
« Se souvenir de moi » n'était pas cochée : les jetons vivaient dans le `sessionStorage`, propre à
chaque onglet. Ils sont désormais toujours dans le `localStorage` et un cookie de session efface la
session à la réouverture du navigateur. La limite « Dupliquer l'onglet » qui pouvait fermer toutes
les sessions disparaît avec. Les utilisateurs connectés sans cette option se reconnectent une fois.

Performances : la police Material Symbols (3,8 Mo) laisse place à des SVG importés un par un
(`src/icons`, environ 45 Ko). Un test vérifie que chaque icône utilisée est dans le registre. Les
icônes ne sont plus lues à voix haute par les lecteurs d'écran. L'icône d'un badge se choisit dans
une grille au lieu d'un champ libre qui laissait passer des noms inexistants. L'image de couverture
par défaut passe en WebP (475 Ko à 37 Ko) et les couvertures et images des cours se chargent à la
demande. Le build passe de 5,3 Mo à 1,4 Mo.

Sécurité : la politique de sécurité du contenu devient bloquante, nginx masque sa version et limite
le corps d'une requête à 50 Mo hors envoi de vidéo (210 Mo). Une réponse 413 affiche « Le fichier
envoyé est trop volumineux ». Dependabot surveille les dépendances npm, l'image Docker et les actions
GitHub, la faille de `follow-redirects` est corrigée.

La page 404 vue par un visiteur prend le layout épuré avec un bouton de connexion au lieu de la
navigation d'un utilisateur connecté.

---

## [v3.1.0](https://github.com/dalton0x0/butterfly-front/compare/v3.0.0...v3.1.0) - 2026-10-26

Invitation des comptes créés par un administrateur. Le formulaire de création ne demande plus de mot
de passe et annonce l'envoi d'un lien d'invitation. La page `/activation-compte` reprend celle de
réinitialisation avec ses propres textes et appelle `POST /auth/activate-account`. Un compte non
activé affiche « Invitation en attente » dans la liste et la fiche utilisateur où un bouton renvoie
le lien. Cette version exige le backend v3.1.0.

La fiche d'un utilisateur actif propose aussi « Envoyer un lien de réinitialisation ». La jauge de
force du mot de passe jusqu'ici copiée dans l'inscription et le profil devient le composant
`PasswordStrengthMeter` et s'affiche aussi sur les pages de réinitialisation et d'activation. Le
profil s'ouvre sur un en-tête horizontal comme la fiche utilisateur de l'administration avec
les informations personnelles et la sécurité côte à côte puis les notifications et les appareils
connectés en pleine largeur. Les encarts de la fiche utilisateur se répartissent en deux colonnes
indépendantes : une carte ne s'étire plus sur la hauteur de sa voisine. Le formulaire de création
d'un utilisateur est centré.

Analyse SonarQube outillée (`sonar-project.properties`, scanner en conteneur) puis traitement des
signalements. Les deux menus de navigation reçoivent un libellé accessible. Les conditions inversées,
`window`, `replace` à expression globale et `forEach` laissent place à `??`, `globalThis`,
`replaceAll` et `for…of` sans changement de comportement. Les attributs ARIA liés par Vue, les rôles
de la recherche et du message flottant, `autocomplete` sur un champ au type dynamique et les
sous-titres des vidéos sont acceptés avec leur motif consigné dans le README.

---

## [v3.0.0](https://github.com/dalton0x0/butterfly-front/compare/v2.0.1...v3.0.0) - 2026-10-21

Rupture de compatibilité : cette version exige le backend v3.0.0 dont toutes les routes passent
sous `/api/v1`. La version est écrite dans le client HTTP et non dans `VITE_API_URL` qui reste la
racine `/api` : c'est le code qui dépend du contrat de l'API pas le serveur sur lequel il tourne.

Le bas d'un cours ou d'un exercice propose l'élément précédent et le suivant du module dans
l'ordre de l'onglet « Tous » et ramène au module en fin de parcours. Un élément verrouillé reste
visible avec la raison du verrou, des deux côtés. La recherche de la barre de navigation s'ouvre
par-dessus les liens au lieu de les pousser, ce qui supprime l'animation saccadée, laisse la place
à la barre de l'administrateur et fonctionne sur mobile. Elle se pilote au clavier, ne s'affiche
jamais vide pendant la saisie et montre les contenus verrouillés sans les rendre cliquables. Les
formateurs et les administrateurs y trouvent aussi les utilisateurs et l'affectation des blocs
d'un apprenant reçoit son propre champ de recherche. Le profil gagne une section de préférences de
notifications.

Un jeton d'accès expiré est renouvelé avant l'envoi de la requête : au rechargement après une
longue absence, la console n'affiche plus de 401 et un aller-retour disparaît. Les requêtes qui ont
besoin d'un renouvellement attendent toutes la même promesse, ce qui remplace la file d'attente.
nginx garde en cache disque les images publiques, une journée au plus, et reprend l'adresse réelle
du client derrière le proxy HTTPS de la pré-production : sans cela, la limitation de débit du
backend aurait appliqué un seul quota à tous les utilisateurs. La feuille de route ne mentionne
plus ESLint, déjà en place.

---

## [v2.0.1](https://github.com/dalton0x0/butterfly-front/compare/v2.0.0...v2.0.1) - 2026-09-25

En mode « verdict seul », le serveur retire le score d'une tentative échouée, mais trois écrans
l'affichaient sans le vérifier : la liste des quiz montrait « Meilleur score : null/null »,
l'historique des tentatives « null/null (0 %) » et le tableau de bord « Quiz tenté : X (null/null) ».
Le score n'apparaît plus que lorsqu'il est communiqué comme le faisait déjà l'écran de résultat.
La page d'un bloc explique ce qui déverrouille un module, en particulier la validation des exercices
par le formateur : sans cela, un module qui attend une correction semblait bloqué sans raison.
Documentation du délai de grâce retirée du service de quiz et limite connue de l'onglet dupliqué
en mode session documentée dans le stockage des jetons.

---

## [v2.0.0](https://github.com/dalton0x0/butterfly-front/compare/v1.8.0...v2.0.0) - 2026-09-23

Rupture de compatibilité : cette version exige le backend v2.0.0 dont plusieurs routes changent.

L'écran de quiz est repensé autour de la passation pilotée par le serveur. Une introduction
décrit le quiz sans en livrer la moindre question et n'engage à rien, le chronomètre ne partant
qu'au clic. Les questions arrivent ensuite une par une, chacune avec le temps restant calculé par
le serveur, si bien qu'une reprise après rechargement affiche le temps réel au lieu de repartir de
zéro. Une réponse validée est définitive. Le résultat s'adapte aux réglages du quiz : sans score,
l'anneau de progression et la ligne de score cèdent la place à une phrase qui explique le choix du
formateur et les bonnes réponses ne sont affichées que si le serveur les a renvoyées. Comme le
client ne détient plus la liste des questions, il mémorise chacune au fur et à mesure qu'elle lui
est servie pour pouvoir afficher les énoncés au moment de la correction. L'éditeur de quiz reçoit
les trois réglages correspondants avec pour chacun la phrase qui dit ce qu'il implique.

Le tableau de bord d'administration comptait ses indicateurs sur une page de vingt utilisateurs :
au vingt et unième compte, toutes ses cartes mentaient sans le moindre signal et les « derniers
inscrits » étaient en réalité les vingt premiers par ordre alphabétique. Les comptages viennent
désormais du total renvoyé par le serveur et la liste est triée et filtrée par lui. Le barème des
notes, recopié dans six endroits de cinq écrans est chargé depuis le serveur et n'existe plus
qu'en un seul point. Le flux d'activité récente, dupliqué à l'identique dans trois vues devient
une fabrique partagée et testée. Le vocabulaire de la correction d'exercice suit celui du backend,
le formateur peut renvoyer un travail avec une note et le détail apprenant affiche enfin
l'historique complet des rendus jusque-là réduit à une seule ligne d'état. La consigne d'un quiz
et la description d'une soumission deviennent facultatives et la barre de progression d'un cours
disparaît d'un écran où elle ne pouvait valoir que zéro ou cent.

---

## [v1.8.0](https://github.com/dalton0x0/butterfly-front/compare/v1.7.0...v1.8.0) - 2026-09-14

Outillage de qualité et découpage des plus gros écrans. Le projet n'avait ni analyse statique
ni test : ESLint est ajouté au niveau `essential` de `eslint-plugin-vue` et non `recommended`,
qui produisait 2 777 signalements dont 2 770 de pure présentation, un outil que l'on finit par
désactiver. Dès le premier passage il a relevé un vrai défaut : le `<transition>` de `Modal`
enveloppait un élément sans condition, le `v-if` étant posé par les parents si bien que
l'animation ne s'est jamais jouée et que son CSS était mort. L'attribut `appear` la déclenche
enfin au montage sans toucher aux appelants. Vitest couvre les modules purs avec des tests :
validateurs, import de questions, pagination, erreurs d'API et stockage des jetons. Un composable
`useAsyncTask` remplace dans seize vues un cadre de six lignes recopié à l'identique trente-six
fois et il ignore en plus les réponses périmées, un écran filtré pouvant recevoir dans le
désordre des appels qui se chevauchent. `ProfileView` passe de 633 lignes à 41 en confiant ses
trois formulaires indépendants à autant de composants, la navigation de reconnexion restant dans
la vue plutôt que d'être dupliquée dans chacun. Le rendu Markdown utilise une instance DOMPurify
privée : `addHook` pose un traitement global que tout autre appel à `sanitize` aurait hérité sans
l'avoir demandé. Une politique de sécurité du contenu est posée en mode rapport dans le nginx,
chaque directive étant réglée sur un usage constaté, `script-src 'self'` étant celle qui rend une
injection de script inopérante et protège donc les jetons rangés dans le stockage local.

## [v1.7.0](https://github.com/dalton0x0/butterfly-front/compare/v1.6.0...v1.7.0) - 2026-09-10

Listes navigables et alignement sur les contraintes du serveur. Les écrans d'utilisateurs,
d'apprenants et de corrections se parcourent page par page avec recherche et filtres traités
par le serveur : appliqués à la page reçue, ils n'auraient trouvé que ce qui était déjà affiché.
Un composable `usePagedList` porte l'état commun de ces listes et règle deux pièges que du code
dispersé laissait passer, le retour en première page sur changement de filtre et l'écrasement
d'une réponse récente par une plus lente. La saisie de recherche est temporisée et les barres
de recherche restent montées pendant le chargement, faute de quoi le champ perdrait le focus à
chaque frappe. Trois services demandaient des pages de 200 éléments alors que le serveur plafonne
à 100 et rabaisse sans le signaler : le plafond est désormais appliqué à la source avec un
avertissement en développement. La file de correction lit le nom de l'apprenant fourni par l'API
au lieu de télécharger la liste complète des comptes. Un refus de portée pédagogique affiche
un écran dédié plutôt qu'une erreur générique puisque réessayer n'y changerait rien. La longueur
maximale du mot de passe rejoint celle du serveur et le téléchargement de fichiers est unifié
dans un seul module avec libération différée de l'URL temporaire que certains navigateurs
interprétaient comme une annulation.

## [v1.6.0](https://github.com/dalton0x0/butterfly-front/compare/v1.5.0...v1.6.0) - 2026-09-07

Robustesse du démarrage et de la session. L'attente de premier niveau du point d'entrée
rendait le chunk partagé asynchrone et bloquait les vues chargées à la demande qui l'importent :
page blanche sur Chromium et Gecko, WebKit passant. Le montage repasse par une chaîne de promesse.
Polices rapatriées dans le bundle, l'application ne dépend plus d'un domaine externe pour
s'afficher correctement et fonctionne sans accès Internet. Indicateur de chargement affiché
pendant l'amorçage, l'écran n'est plus vide entre l'arrivée du HTML et le montage. Renouvellement
de jeton sérialisé entre onglets par `navigator.locks` : deux onglets qui renouvelaient ensemble
déclenchaient la détection de rejeu du backend et fermaient toutes les sessions. Destination
conservée à l'expiration de session. Échecs de chargement du profil désormais journalisés, le
repli sur le profil minimal était silencieux alors qu'il prive les écrans de `id` et de
`emailVerified`. Configuration nginx : compression du bundle rétablie quelle que soit la table
MIME de l'image, en-tête de cache posé une seule fois sur les assets, nom du backend réinterrogé
auprès du DNS de Docker au lieu d'être figé au démarrage.

## [v1.5.0](https://github.com/dalton0x0/butterfly-front/compare/v1.4.1...v1.5.0) - 2026-08-31

Suivi détaillé des apprenants. Nouveau panneau à trois onglets sur les fiches
apprenant du formateur et de l'administrateur avec l'historique complet des cours, des
exercices et des tentatives de quiz. Il complète l'activité récente qui ne montre que les
dernières entrées. Composant unique partagé par les deux vues plutôt qu'un gabarit recopié.
L'onglet exercices s'appuie sur l'endpoint de la file de correction qui restreint un
formateur aux exercices de ses propres blocs contrairement aux deux autres onglets.

## [v1.4.1](https://github.com/dalton0x0/butterfly-front/compare/v1.4.0...v1.4.1) - 2026-08-31

Correctifs d'accès et de messages d'erreur. Les pages de mot de passe oublié et de
nouveau mot de passe ne sont plus réservées aux visiteurs : le lien reçu par e-mail s'ouvre
aussi depuis une session déjà connectée comme celui de vérification d'adresse. Session locale
abandonnée après une réinitialisation réussie, le serveur ayant révoqué toutes les sessions.
Corps d'erreur du back désormais lu sur les réponses binaires : un téléchargement refusé affiche
sa vraie cause au lieu du message générique. Requêtes mises en attente pendant un renouvellement
raté rejetées avec la même forme d'erreur que les autres.

## [v1.4.0](https://github.com/dalton0x0/butterfly-front/compare/v1.3.1...v1.4.0) - 2026-08-31

Création de contenu et passation de quiz. Éditeur Markdown enrichi (barre de mise en
forme, raccourcis, continuation des listes, aperçu côte à côte, collage et glisser-déposer
d'images) sans nouvelle dépendance, la sanitation DOMPurify et le nettoyage des images orphelines
restant en place. Import des questions d'un quiz par fichier JSON, contrôlé avant application.
Fichiers joints aux énoncés d'exercices, côté formateur comme côté apprenant. Réglage du mélange
des questions et des réponses. Avertissement avant de quitter un quiz en cours. Correctifs :
puces et numéros des listes rétablis dans le rendu Markdown (le reset de Tailwind les retirait),
vue conservée dans l'éditeur après un bouton de mise en forme, retour d'action rendu visible par
un message flottant, confirmations natives remplacées par les modales du site.

## [v1.3.1](https://github.com/dalton0x0/butterfly-front/compare/v1.3.0...v1.3.1) - 2026-08-05

Correctifs de conteneurisation. Passage à la variante non privilégiée de nginx sur la
branche stable courante (1.30, la 1.27 ne recevant plus de correctifs de sécurité) : le serveur
tourne sans root et écoute sur le port 8080, revalidation forcée d'`index.html` pour éviter
qu'un navigateur ne serve une interface périmée après un redéploiement, en-têtes de sécurité
rétablis sur les assets (un bloc `location` déclarant son propre `add_header` n'hérite plus de
ceux du serveur), envois de fichiers transmis en flux au backend sans bufferisation disque, nom
et slogan de l'application surchargeables au build de l'image, chemins de Swagger réacheminés
vers le backend pour consulter la documentation de l'API à travers le point d'entrée unique.

## [v1.3.0](https://github.com/dalton0x0/butterfly-front/compare/v1.2.0...v1.3.0) - 2026-08-03

Parcours e-mail, accessibilité et conteneurisation. Trois écrans ajoutés (demande de
réinitialisation, définition d'un nouveau mot de passe, confirmation d'adresse) et un bandeau de
rappel tant que l'adresse n'est pas confirmée. Le code 403 renvoyé à la connexion est distingué et
propose un renvoi de lien. Correction d'un défaut de session : l'identifiant renvoyé à chaque
rotation n'était pas enregistré, ce qui faisait perdre la reconnaissance de l'appareil courant et
pouvait déconnecter l'utilisateur lors d'une déconnexion des autres appareils. La session à
préserver est désormais déduite du jeton côté serveur. Qualité : campagne SonarQube (erreurs
applicatives portées par une classe `ApiError`, paramètres de pagination déstructurés, `Set` pour
les recherches d'appartenance, `RegExp.exec`, chaînage optionnel, attributs HTML obsolètes retirés,
complexité cognitive réduite) et accessibilité de tous les champs de formulaire, tous associés à leur
étiquette. Déploiement : image Docker en deux étapes servie par nginx, cible de
compilation portée à `es2022`.

## [v1.2.0](https://github.com/dalton0x0/butterfly-front/compare/v1.1.0...v1.2.0) - 2026-07-23

Sécurité et gestion des sessions. Le rafraîchissement de jeton n'est plus déclenché sur
les endpoints d'authentification (un 401 y est une réponse définitive, et non un jeton expiré),
ce qui évite de rejouer un refresh token déjà révoqué. La page de connexion informe l'utilisateur
redirigé après invalidation de sa session, et le profil expose un écran des appareils connectés
permettant de révoquer une session ou de se déconnecter de tous les autres appareils.

## [v1.1.0](https://github.com/dalton0x0/butterfly-front/compare/v1.0.1...v1.1.0) - 2026-07-23

Passage à l'identité Butterfly (renommage de l'application, logo et favicon dédiés,
slogan de pied de page configurable), chargement optimisé de Highlight.js, simplification des
exports avec l'alias `@` pour les imports de configuration et suppression des utilitaires et
imports devenus inutiles.

## [v1.0.1](https://github.com/dalton0x0/butterfly-front/compare/v1.0.0...v1.0.1) - 2026-07-23

Alignement de la version du paquet npm sur celle du projet et corrections de
documentation. Aucune modification fonctionnelle : le contrat de pagination stabilisé côté
backend (v1.0.1) conserve exactement la structure JSON déjà consommée par `normalizePage`.

## [v1.0.0](https://github.com/dalton0x0/butterfly-front/releases/tag/v1.0.0) - 2026-07-23

Première version stable et complète alignée sur le backend v1.0.0. Couvre les trois
espaces (apprenant, formateur, administrateur), l'authentification avec rafraîchissement
transparent, la navigation guidée par les prérequis, l'évaluation par exercices et quiz, la
gamification et la gestion des médias.

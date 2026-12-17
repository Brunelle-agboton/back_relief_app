# Audit d'architecture, de logique métier et de déploiement — BackRelief

**Périmètre** : `backend/` (NestJS 11 / TypeORM / PostgreSQL) et `front-client/` (Expo SDK 53 / React Native 0.79), infrastructure (`docker-compose.yml`, `backend/Dockerfile`, CI GitHub Actions).
**Objectif** : évaluer la maturité technique en vue d'une publication complète sur l'App Store et le Google Play Store, pour les marchés canadien et français.
**Date de l'audit initial** : 2026-08-21 — **commit analysé** : `f3d2ff4`
**Revérification** : 2026-12-17 — **commit analysé** : `8fc41b8` (branche `videos-pauses-actives`)

> Les sections 1 à 9 décrivent l'état constaté le 21/08/2026. **La section 0 reprend
> chaque constat et dit où il en est aujourd'hui** : elle prévaut en cas d'écart.

---

## Verdict

**Mis à jour le 17/12/2026.** L'audit d'août concluait que l'application n'était pas
publiable, pour trois familles de raisons : sécurité, déploiement, conformité. **La
première est aujourd'hui largement traitée** — 66 des 74 routes sont protégées, la
validation d'entrée est active, les migrations existent, les secrets de repli ont
disparu, le RBAC est en place et les identifiants sont passés en UUID. Le travail
accompli entre septembre et décembre est substantiel et de bonne facture : les
corrections sont commentées, testées, et documentées dans `backend/PRODUCTION.md`.

**L'application reste non publiable, mais pour d'autres raisons, moins nombreuses et
plus circonscrites :**

1. ~~**Déploiement — une régression bloquante.**~~ **Corrigé le 17/12/2026.**
   L'étape `production` du Dockerfile, ajoutée en septembre puis supprimée le
   13 septembre sans remplacement, est rétablie et replacée en dernière position.
   Sans ce correctif, un déploiement construisait l'étape `development` et faisait
   tourner l'API en `npm run start:dev`, **en root**, sans les illustrations
   d'exercices. Il reste à construire l'image sur un hôte disposant de Docker (§0.2).
2. **Conditionnement des médias — partiellement corrigé le 17/12/2026.**
   Les vidéos ne sont plus embarquées : la charge d'assets du binaire passe de
   143 Mo à **9,6 Mo**, et l'API les sert sur `/videos`. Restent deux points :
   les 133,5 Mo sont toujours **dans l'historique git** (MED-01 — Git LFS armé
   pour les futurs médias le 17/12/2026, mais la migration d'historique, seule
   à libérer les 134 Mo, reste à autoriser : elle réécrit `main`,
   cf. `docs/RUNBOOK-GIT-LFS.md`), et **aucun lecteur n'existe encore** côté
   application (MED-03), donc les vidéos restent injouables (§0.3).
3. **Conformité & stores.** La suppression de compte in-app (route API prête,
   écran absent), la politique de confidentialité et l'internationalisation
   FR/EN restent à faire. Ce sont des refus de soumission certains, pas des
   risques.

Deux dettes antérieures subsistent par ailleurs : le mot de passe PostgreSQL
exposé **est toujours dans l'historique git** malgré son retrait du dépôt, et la
réservation de créneau reste exposée à une course entre deux patients.

Le diagnostic de fond n'a pas changé, et il reste encourageant : il s'agit de
**couches manquantes et d'un conditionnement à reprendre**, pas d'une dette
structurelle. Le chemin vers la production s'est nettement raccourci.

---

## 0. Mise à jour du 17/12/2026 — revérification sur `8fc41b8`

L'audit initial portait sur `f3d2ff4` (3 août 2026). La branche de développement
active (`final_branch`, puis `videos-pauses-actives`) a depuis reçu **124 fichiers
modifiés côté backend, +7 448 / −2 069 lignes**, dont une série de commits qui
répondent explicitement aux constats de cet audit. Chaque point ci-dessous a été
**revérifié dans le code**, pas déduit des messages de commit.

### 0.1 Ce qui est résolu

| Réf. | Constat initial | Vérification sur `8fc41b8` |
|---|---|---|
| **Surface d'API** | 47 des 69 routes sans authentification | **66 des 74 routes protégées.** Les 8 routes ouvertes sont toutes légitimes : `GET /`, `GET /health`, `POST /user/register`, `POST /user/login`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/register-practitioner`, `GET /practitioner-profile/by-email/:email` |
| ARC-02, SEC-05 | `ValidationPipe` global absent | `main.ts` : `whitelist: true`, `transform: true`. `forbidNonWhitelisted` reste à `false` — choix assumé et documenté, le parc mobile publié envoyant des champs surnuméraires |
| ARC-03, DEP-01 | Aucune migration, dossier inexistant | `src/database/migrations/` avec 2 migrations, `migrationsRun: false`, exécution par `npm run migration:run` en étape distincte, jouée dans la CI |
| ARC-04 | Seed au démarrage, Swagger public, CORS `*` | Commutateurs explicites : `MODE`, `SEED_ON_BOOT`, `SWAGGER_ENABLED`, `DB_SYNCHRONIZE`. `seed.ts` et `seedTF.ts` supprimés, seeds déplacés dans `database/seeds/` |
| SEC-01 | Hash bcrypt renvoyé par `GET /user` | `@Exclude()` sur `password` **et** `ClassSerializerInterceptor` en `APP_INTERCEPTOR` global |
| SEC-02, SEC-07 | `PATCH` / `DELETE /user/:id` non gardés | `JwtAuthGuard` + `assertSelfOrAdmin()` + `ParseUUIDPipe` sur chaque route à `:id` |
| SEC-03 | Escalade de privilèges par `role` dans le DTO | Neutralisée par le `whitelist` du `ValidationPipe` |
| SEC-04 | Énumération des comptes par e-mail | Route restreinte à une liste blanche (`PUBLIC_PRACTITIONER_EMAILS`), projection sans donnée de compte, throttle à 10 req/min |
| SEC-08 | Secret JWT de repli `'secretKey'`, rôle perdu | Repli supprimé — démarrage en échec si `JWT_SECRET` manque. Rôle propagé jusqu'à `request.user` et **rechargé depuis la base**. Claim `typ` (access/refresh), claim `tv` comparé à `tokenVersion` : **révocation serveur effective**. Refresh token et `POST /auth/logout` implémentés |
| SEC-10 | CORS `*` + Swagger public sur `/api` | Liste blanche `CORS_ORIGINS`, ou CORS **désactivé** en prod à défaut. Swagger fermé par défaut en prod, et protégé par Basic auth s'il est ouvert |
| SEC-11 | `ssl: { rejectUnauthorized: false }` | Trois modes explicites (`disable` / `require` / `verify-full`), `verify-full` par défaut en prod, qui exige `POSTGRES_SSL_CA` |
| SEC-12 | Throttler sans `trust proxy` | `TRUST_PROXY_HOPS`, 1 par défaut en prod. Quota global porté à 120 req/min, 5 req/min sur `login` |
| SEC-14 | Ni `helmet`, ni `compression`, ni logs structurés, ni shutdown hooks | Tous présents, plus `nestjs-pino` et `x-powered-by` désactivé |
| MET-02 | Typo `practitionerPofile` | Corrigée, plus aucune occurrence |
| MET-03 | Hydratation non rattachée à un utilisateur | `setHydratation(dto.size, user)` |
| MET-04 | Seed avec PII réelles à chaque démarrage | Conditionné à `SEED_ON_BOOT`, erreur bloquante au lieu d'être avalée |
| DEP-05 | API non décrite en infrastructure-as-code | ✅ Le service avait été déclaré en septembre. **Le descripteur Render a été supprimé le 17/12/2026**, l'hébergement passant sur OVHcloud : le déploiement est à redécrire pour la nouvelle cible (§6.3) |
| **§6.2** | Identifiants auto-incrémentés | **Passés en `@PrimaryGeneratedColumn('uuid')`** — la recommandation est appliquée, le futur partitionnement par cellule est débloqué |
| — | Aucun test de l'API | 31 fichiers `*.spec.ts`, suite e2e étoffée (+279 lignes) |
| — | Aucune documentation de production | `backend/PRODUCTION.md`, 208 lignes |

**ARC-01 est partiellement résolu.** `RolesGuard` et le décorateur `@Roles()` existent et
couvrent 23 routes : le RBAC est en place. Mais les gardes restent appliquées
**manuellement**, module par module — il n'y a pas de garde JWT globale avec un
décorateur `@Public()` explicite. Le résultat est bon aujourd'hui ; le risque est
qu'une route ajoutée demain soit ouverte par oubli, sans que rien ne le signale.

### 0.2 Ce qui reste ouvert

| Réf. | Constat | État au 17/12/2026 |
|---|---|---|
| **DEP-03** | Image Docker de développement en production | ✅ **Corrigé le 17/12/2026.** L'étape `production` est rétablie à l'identique (build multi-étapes, `npm prune --omit=dev`, `USER node`, `HEALTHCHECK`, `CMD ["node","dist/main.js"]`, `COPY` des illustrations) et **replacée en dernière position**. Sans `--target`, Docker construit la dernière étape : l'invariant d'ordre est documenté en tête du `Dockerfile` lui-même, avec la commande de build explicite. Reste non vérifié : la construction de l'image elle-même, faute de démon Docker dans l'environnement d'audit |
| **DEP-04** | Médias absents de l'image | ✅ **Corrigé le 17/12/2026** avec DEP-03 — le `COPY front-client/assets/images` est revenu avec l'étape `production`. Vérifié : `join('/api/dist','..','..','front-client','assets','images')` résout bien vers la cible du `COPY` |
| **SEC-06** | Mot de passe PostgreSQL versionné | ⚠️ Retiré du dépôt par `b94b145`, mais **toujours présent dans l'historique git** (introduit par `9830c53`, encore la tête de `main`). La valeur reste récupérable : **rotation et purge d'historique restent obligatoires** |
| **MET-01** | Course sur la réservation de créneau | 🔴 Inchangé. `appointment.service.ts` lit `isBooked` puis écrit, sans transaction ni `SELECT … FOR UPDATE` : deux réservations simultanées du même créneau passent toutes les deux |
| ARC-05 | État WebSocket en mémoire | 🔴 Inchangé (`private rooms = new Map()`). La mise à l'échelle horizontale reste fermée |
| ARC-06 | URL ngrok en dur | 🔴 `front-client/context/SocketContext.tsx:25` pointe toujours sur `privately-beloved-cowbird.ngrok-free.app` |
| ARC-07 | Aucune internationalisation | 🔴 Aucune bibliothèque i18n, aucun fichier de traduction |
| ARC-08 | JWT symétrique HS256 | 🔴 Inchangé — bloque toujours le backend complémentaire (§8) |
| SEC-13 | Autorisation des salons WebRTC | ⚠️ Le handshake vérifie désormais le jeton et son type, mais l'accès à un `roomId` n'est toujours pas lié à un rendez-vous, et `room-${Date.now()}` reste prédictible. Sans objet tant que la téléconsultation est désactivée |
| §7.1 | Suppression de compte in-app | 🔴 **Pire que constaté en août.** La route existe et est correctement gardée, mais aucun écran ne l'appelle **et elle est non fonctionnelle** : six clés étrangères vers `user` (`pain_record`, `hydration_record`, `activity`, `notification`, `appointments.patient_id`, `appointments.cancelled_by`) sont en `ON DELETE NO ACTION`. Dès qu'un utilisateur a saisi un seul relevé, la suppression échoue sur une violation d'intégrité. Voir CONF-02 du brief |
| §7.1 | CGU et politique de confidentialité | 🔴 Les deux lignes affichent « Bientôt ». Honnête, mais les deux stores exigent une URL de politique de confidentialité |
| §7.3 | `eas.json` | 🔴 `EXPO_PUBLIC_API_URL` vaut toujours `https://your-production-api.com/` |
| §7.3 | `app.json` | ⚠️ `name` et `slug` sont corrigés (« Back Relief Play » / `back-relief-app`), mais la permission Android `"NOTIFICATIONS"` reste une constante invalide |
| — | `front-client/.env` versionné | ⚠️ Toujours suivi par git. Il ne contient que deux variables `EXPO_PUBLIC_*` (URL d'API et DSN Sentry), donc aucun secret serveur — mais le fichier n'a pas sa place dans le dépôt |
| DEP-02 | CI | ⚠️ Nettement améliorée (migrations, tests unitaires, e2e, healthcheck, lint front). Mais elle **ne se déclenche ni sur `main`, ni sur `final_branch`, ni sur `videos-pauses-actives`** : la branche où le code vit réellement n'est pas testée. Toujours pas de `npm audit` ni de scan de secrets |

### 0.3 Ce que les deux derniers commits introduisent

`2adb8b2` et `8fc41b8` (13 décembre) ajoutent le contenu vidéo des pauses actives :
**13 pauses de 3 exercices, soit 39 vidéos MP4** (1080×1440, H.264, sans son, ~1 min),
chacune avec un aperçu JPG et des textes d'accessibilité. Le travail éditorial est
complet et cohérent. Son conditionnement, lui, pose quatre problèmes.

| # | Constat | Conséquence |
|---|---|---|
| **MED-01** | **133,5 Mo de MP4 versionnés sans Git LFS.** Le dépôt passe à **145 Mo** (`size-pack` 143,8 Mio, dont **140 Mo de MP4 = 97 %**) | Chaque `clone` et chaque build CI téléchargent 145 Mo. **Partiellement traité le 17/12/2026** : `.gitattributes` bascule en LFS les formats encore absents du dépôt (`.mov`, `.webm`, `.m4v`, `.m4a`, `.aac`, `.mp3`, `.ogg`). **`.mp4` en est exclu à dessein** : le suivi rétroactif d'un binaire déjà commité est un piège — mesuré, il fait apparaître les 39 vidéos comme modifiées dès qu'un `touch` invalide le cache `stat` de git, et un `commit -a` les remplacerait par des pointeurs de 132 octets tout en conservant les blobs, stockant les 134 Mo deux fois. La migration de l'historique — mesurée à **143,8 Mio → 10,1 Mio** de `size-pack`, 39/39 vidéos vérifiées bit à bit — impose de **force-pusher les 10 branches, `main` comprise**, et casse les PR #13 et #5 : elle attend un feu vert. Procédure complète et rayon d'impact dans `docs/RUNBOOK-GIT-LFS.md` |
| **MED-02** | ✅ **Corrigé le 17/12/2026.** `assetBundlePatterns` est restreint à `assets/images/**`, `assets/fonts/**` et aux seuls `.jpg` / `.json` du pack vidéo : la charge d'assets embarquée passe de **143 Mo à 9,6 Mo**, soit **133,5 Mo retirés du binaire**. | Constat initial : `assetBundlePatterns: ["assets/**"]` embarquait la totalité des assets, face au plafond de **200 Mo** de téléchargement du module de base d'un AAB chez Google Play et au seuil de **200 Mo** au-delà duquel Apple demande une confirmation en données cellulaires. La marge est désormais large |
| **MED-03** | **Aucun lecteur vidéo.** Ni `expo-av` ni `expo-video` dans `package.json`, aucun composant `<Video>` dans le code | Les 133 Mo sont aujourd'hui **embarqués mais injouables**. Le binaire porte un poids mort |
| **MED-04** | ✅ **Corrigé le 17/12/2026.** `ServeStaticModule` expose `/videos` en plus de `/images`, via `MEDIA_VIDEOS_PATH`. | **Vérifié fonctionnellement** : `200` avec `application/mp4`, `Accept-Ranges: bytes`, et une requête `Range` répond `206 Partial Content` — indispensable, sans quoi impossible de se déplacer dans une vidéo. Les fichiers ne sont **pas** copiés dans l'image, qu'ils grossiraient de 134 Mo, mais montés depuis l'hôte ; nginx les sert directement en production (`backend/PRODUCTION.md` §5) |

**La décision à prendre, et elle est structurante.**

- **Embarquer** : fonctionne hors ligne, aucun coût d'hébergement, mais un binaire de ~150 Mo, une friction d'installation réelle sur un marché grand public, et **chaque correction de vidéo impose une nouvelle soumission aux stores**.
- **Diffuser depuis l'API** : binaire allégé aux seuls aperçus JPG (≈ 3 Mo), catalogue modifiable sans republier l'app, mais nécessite du réseau et un lecteur. Les 133 Mo tiennent sans difficulté sur les 50 Go de l'instance OVHcloud.

**Recommandation : diffuser depuis l'API, en conservant les aperçus JPG dans le binaire.**
Un service de pauses actives dont le catalogue évolue ne peut pas dépendre du cycle de
validation des stores. Le préalable est d'ajouter `/videos` à `ServeStaticModule`,
d'autoriser `assets/videos` dans `.dockerignore`, de restreindre `assetBundlePatterns`
aux images et aux polices, et d'installer `expo-video`.

**Conséquence sur le budget (§6.3).** L'affirmation « les médias ne coûtent rien,
6 Mo au total » est **caduque**. En diffusion depuis l'API, une estimation prudente à
1 000 utilisateurs actifs mensuels — 3 pauses par semaine, 3 vidéos de 3,4 Mo — donne
de l'ordre de **120 à 140 Go de trafic sortant par mois**. C'est précisément là que le
choix d'OVHcloud devient avantageux : le trafic sortant des instances Public Cloud est
traditionnellement non facturé, là où Google Cloud aurait facturé ce volume autour de
**14 à 16 $/mois** depuis Montréal. **À confirmer auprès d'OVHcloud** — la politique de
bande passante n'a pas pu être vérifiée depuis cet environnement d'audit.

---

## 1. Architecture technique — état des lieux

### 1.1 Vue d'ensemble

| Couche | Technologie | État |
|---|---|---|
| Application mobile | Expo SDK 53, React Native 0.79, expo-router 5, New Architecture | Fonctionnelle, buildable |
| API | NestJS 11, TypeORM 0.3, PostgreSQL | Fonctionnelle en dev, non déployable en prod |
| Temps réel | Socket.IO (`/webrtc`), signalisation WebRTC | Signalisation seule, sans client |
| Base de données | PostgreSQL + PgBouncer | Provisionnée, schéma non versionné |
| Monitoring | Sentry (front) | Intégré |
| CI | GitHub Actions (build, tests, lint) | Partielle |

Le monorepo compte **15 modules NestJS** (`user`, `auth`, `health`, `activity`, `program`, `program-line`, `exercise`, `summary`, `notification`, `appointment`, `availability`, `practitioner_profile`, `practitioner_diplome`, `rooms`/`webrtc`), suivant tous la même structure `controller` / `service` / `entity` / `dto`.

### 1.2 Points forts

- **Découpage modulaire cohérent.** La convention NestJS est respectée partout ; l'ajout d'un module ne demande aucune décision d'architecture.
- **Stockage du token côté client bien fait.** `expo-secure-store` (Keychain / Keystore) et non AsyncStorage, avec intercepteur Axios qui purge le token et déconnecte sur `401` (`front-client/services/api.ts:38`).
- **Système de feature flags** (`front-client/config/featureFlags.ts`) permettant un lancement segmenté — la téléconsultation et l'espace praticien sont déjà désactivés pour la V1. C'est exactement la bonne approche pour un premier dépôt sur les stores.
- **Horodatages en `timestamp with time zone`** sur `appointments` et `availabilities` — indispensable pour un service Canada/France, et souvent oublié.
- **Rate limiting** global (`ThrottlerModule`) et renforcé sur `login` / `register` (5 req/min).
- **Sentry** déjà intégré côté mobile, `targetSdkVersion 35` conforme aux exigences Play Store 2025.

### 1.3 Faiblesses structurelles

| # | Faiblesse | Conséquence |
|---|---|---|
| ARC-01 | **Aucune couche d'autorisation.** `JwtAuthGuard` est appliqué route par route, manuellement. Pas de RBAC, pas de vérification de propriété des ressources. | Sécurité (§2) — et blocage direct pour la 2ᵉ interface prévue (§8) |
| ARC-02 | **`ValidationPipe` global absent.** Les décorateurs `class-validator` des 30+ DTO ne sont jamais exécutés. | Toute la validation d'entrée est du code mort |
| ARC-03 | **Aucune migration.** `migrations: ['src/migration/*.ts']` pointe vers un dossier inexistant, et vers des sources TS non présentes dans le build. | Schéma non reproductible, non déployable (§4) |
| ARC-04 | **Pas de séparation dev / prod.** Le seed s'exécute à chaque démarrage, Swagger est exposé publiquement, CORS est en `*`. | Fuites d'information et pollution des données de production |
| ARC-05 | **État WebSocket en mémoire** (`socketsByUser`, `rooms`, `initiatorByRoom`). | Rend toute mise à l'échelle horizontale impossible |
| ARC-06 | **Couplage front↔back par URL en dur.** `front-client/context/SocketContext.tsx:25` contient un tunnel ngrok. | Le socket ne fonctionnera pas en production |
| ARC-07 | **Aucune internationalisation.** Toutes les chaînes sont en français, en dur dans les composants. | Bloque le marché canadien anglophone (§7) |
| ARC-08 | **Authentification symétrique (HS256) à secret partagé.** | Bloque l'ajout d'un backend complémentaire (§8) |

---

## 2. Sécurité

### 2.1 Le chiffre principal

Inventaire automatisé des routes exposées :

```
TOTAL : 69 routes    SANS AUTHENTIFICATION : 47    AVEC JWT : 22
```

Parmi les 47 routes publiques figurent la lecture intégrale des utilisateurs, des relevés de douleur, des rendez-vous et des activités.

### 2.2 Vulnérabilités bloquantes

#### SEC-01 — Exposition complète de la base utilisateurs *(bloquant)*
`GET /user` (`backend/src/modules/user/user.controller.ts:35`) n'a aucun guard et retourne `usersRepository.find()` sans projection. L'entité `User` n'a **ni `@Exclude()` ni `select: false`** sur `password`.

Sont exposés publiquement : e-mail, nom, rôle, **hash bcrypt du mot de passe**, âge, poids, taille, sexe. Le même défaut affecte `POST /user/register`, qui renvoie l'objet `User` complet.

> Ce point constitue à lui seul une violation caractérisée du RGPD (art. 32) et de la Loi 25 québécoise, avec obligation de notification à la CNIL / CAI en cas d'exploitation.

#### SEC-02 — Modification et suppression de n'importe quel compte *(bloquant)*
`PATCH /user/:id` et `DELETE /user/:id` sont publics. N'importe qui peut supprimer un compte arbitraire ou en modifier les données.

#### SEC-03 — Escalade de privilèges à l'inscription *(bloquant)*
`CreateUserDto` expose `role: string`, repris tel quel par `usersRepository.create({...dto})`. Un `POST /user/register` avec `"role": "practitioner"` crée un compte praticien. Combiné à `PATCH /user/:id` (SEC-02), n'importe quel rôle peut être attribué à n'importe quel compte, sans authentification.

#### SEC-04 — Données de santé accessibles sans authentification *(bloquant)*
| Route | Donnée exposée |
|---|---|
| `GET /health/:id` | Relevé de douleur de n'importe quel utilisateur |
| `PATCH /health/:id`, `DELETE /health/:id` | Modification / suppression de ces relevés |
| `GET /appointments` | Tous les rendez-vous patient↔praticien |
| `GET /appointments/as-patient/:id` | Agenda médical d'un patient donné |
| `GET /activity` | Historique d'activité de tous les utilisateurs |
| `GET /pratitioner-diplome` | Diplômes et pièces justificatives des praticiens |
| `GET /practitioner-profile/by-email/:email` | Énumération d'e-mails de praticiens |

Ce sont des **données de santé au sens de l'art. 9 du RGPD** (catégorie particulière).

> *Nuance :* `HealthController.findAll()` (`GET /health`) est en pratique inaccessible, masqué par la sonde de disponibilité `GET /health` déclarée dans `AppController`, enregistré avant lui. Le listing global est donc neutralisé — **par accident, pas par conception**. Les routes unitaires `:id` restent, elles, pleinement exposées.

#### SEC-05 — Aucune validation d'entrée *(bloquant)*
`main.ts` n'appelle jamais `app.useGlobalPipes(new ValidationPipe(...))`. Aucun `@UsePipes` local n'existe. Conséquences :
- les contraintes `@IsEmail`, `@MinLength`, `@IsNumber` ne s'appliquent pas ;
- l'absence de `whitelist: true` autorise le **mass assignment** — `UserService.update()` fait un `Object.assign(user, dto)` brut ;
- des types inattendus atteignent directement TypeORM.

#### SEC-06 — Secret de production versionné *(bloquant)*
Le descripteur de déploiement contenait en clair la chaîne de connexion PostgreSQL :
```
postgresql://backrelief:8oZs…KV0@dpg-d7h6ve67r5hc73duiu1g-a/healthtracker_51um
```
Le secret est également **présent dans l'historique git** (commit `9830c53`). Il doit être considéré comme compromis : rotation obligatoire, la suppression du fichier ne suffit pas.

Par ailleurs, `front-client/.env` est versionné (le DSN Sentry public y figure — acceptable, mais la pratique est à corriger).

### 2.3 Vulnérabilités critiques

#### SEC-07 — Références directes non contrôlées (IDOR)
Ces routes sont authentifiées mais n'associent jamais la ressource à l'appelant :

| Route | Problème |
|---|---|
| `GET /user/me/:id` | Utilise `:id` au lieu de `req.user.userId` — lecture de n'importe quel profil |
| `GET /activity/:id` | `findByUser(+id)` ignore `req.user` |
| `PATCH /practitioner-profile/:id`, `DELETE /practitioner-profile/:id` | Aucun contrôle de propriété |
| `PATCH /practitioner-profile/complete-profile/:id` | Idem |
| `POST /practitioner-profile/me/availability` | `req.user` est explicitement ignoré (ligne commentée) — un utilisateur peut créer des créneaux pour un autre praticien |
| `PATCH /user/:id/settings` | Aucun contrôle de propriété |

#### SEC-08 — Faiblesses de la chaîne JWT
- **Secret de repli en dur** : `webrtc.gateway.ts:44` utilise `process.env.JWT_SECRET || 'secretKey'`. Si la variable manque, tout jeton devient forgeable.
- **Le rôle est perdu à la validation** : `jwt.strategy.ts` retourne `{ userId, email }` et **supprime `role`**, alors que le payload le contient. Aucun contrôle de rôle n'est donc possible côté API.
- **Pas de refresh token** : expiration à 1 h, sans renouvellement. L'utilisateur est déconnecté toutes les heures — un motif fréquent de rejet en revue Apple et un problème d'usage majeur.
- **Pas de révocation** : la déconnexion supprime le token côté client uniquement ; un jeton volé reste valide jusqu'à expiration.

#### SEC-09 — Mots de passe stockés en clair
`UserService.update()` ne hashe pas le champ `password` (contrairement à `create()`). Un `PATCH /user/:id` avec un mot de passe écrit une valeur **en clair** en base — et rend le compte inutilisable, `bcrypt.compare` échouant ensuite.

Le seed (`seedTF.ts:17`) insère de la même façon un praticien avec le mot de passe en clair `Password100` et une adresse e-mail personnelle réelle.

### 2.4 Vulnérabilités majeures

| # | Constat | Emplacement |
|---|---|---|
| SEC-10 | `CORS: origin '*'` avec `Authorization` autorisé, et **Swagger exposé publiquement sur `/api`** en production — l'API entière est cartographiée pour un attaquant | `main.ts:14`, `main.ts:52` |
| SEC-11 | `ssl: { rejectUnauthorized: false }` en production — le certificat du serveur PostgreSQL n'est pas vérifié (MITM possible) | `config/config.service.ts:52` |
| SEC-12 | Le throttler indexe par IP sans `trust proxy`. Derrière un load balancer, **tous les utilisateurs partagent le même quota** (10 req/min) | `app.module.ts:44` |
| SEC-13 | Salons WebRTC : tout utilisateur authentifié peut rejoindre n'importe quel `roomId` de moins de 2 participants. Les identifiants sont **prédictibles** (`room-${Date.now()}`) et aucun lien n'est vérifié avec un rendez-vous | `rooms.controller.ts:10`, `webrtc.gateway.ts:88` |
| SEC-14 | Absence de `helmet`, de `compression`, de logs structurés et de `enableShutdownHooks()` | `main.ts` |

---

## 3. Logique métier

#### MET-01 — Double réservation possible *(critique)*
`AppointmentService.create()` enchaîne : recherche du créneau → test `isBooked` → écriture `isBooked = true` → création du rendez-vous. Ces quatre étapes ne sont **ni transactionnelles ni verrouillées**, et aucune contrainte d'unicité ne protège la table.

Deux requêtes simultanées sur le même créneau produisent deux rendez-vous confirmés. Sur un service de prise de rendez-vous médical, c'est un défaut fonctionnel de premier ordre.

**Correctif** : `dataSource.transaction()` + `SELECT … FOR UPDATE` sur la disponibilité, doublé d'un index unique partiel sur `(practitioner_id, start_at) WHERE status = 'confirmed'`.

#### MET-02 — Route de l'agenda praticien cassée *(critique)*
`appointment.service.ts:88` : `relations: ['patient', 'practitionerPofile']` — faute de frappe, il manque le `r` de `practitionerProfile`. TypeORM lève une erreur à l'exécution : **`GET /appointments/practitioner/:id` échoue systématiquement**. L'agenda praticien est donc non fonctionnel (masqué à ce jour par le flag `proAgenda: false`).

#### MET-03 — L'hydratation n'est rattachée à aucun utilisateur *(critique)*
`health.controller.ts:60` charge bien l'utilisateur, puis appelle `this.healthService.setHydratation(size)` — **sans le transmettre**. Le relevé est enregistré sans propriétaire, et `GET /health/hydration-latest`, qui filtre par utilisateur, ne peut rien retrouver. Le suivi d'hydratation est cassé de bout en bout.

De plus, `@Body() size: string` lie le corps entier de la requête à une chaîne, ce qui ne correspond pas au JSON envoyé.

#### MET-04 — Seed exécuté au démarrage en production *(majeur)*
`main.ts:22-42` lance `seedRestExercise()` et `runSeed()` à chaque `bootstrap()`. Trois problèmes :
- insertion d'un compte praticien avec mot de passe en clair et **PII réelle** en base de production ;
- avec plusieurs instances, les seeds s'exécutent **en parallèle** (le garde-fou `SELECT COUNT(*)` n'est pas atomique) → doublons ;
- toute erreur est avalée par un `catch` qui journalise `'failed'` et poursuit le démarrage.

Les données de référence (exercices, programmes) doivent passer par des **migrations de données**, et les comptes de test ne doivent jamais atteindre la production.

#### MET-05 — Onboarding praticien fragile *(majeur)*
`auth.service.ts:57` crée systématiquement un rendez-vous avec `practitionerId: 1` — valeur codée en dur, contredite par le commentaire juste au-dessus (« user ID 2 »). Les trois écritures (utilisateur, profil, rendez-vous) ne sont pas transactionnelles : un échec laisse un compte orphelin sans profil.

#### MET-06 — Récurrence et fuseaux déclarés mais inexploités *(majeur)*
`Availability` porte `is_recurring`, `rrule` et `timezone`, mais aucune logique ne les lit. Les créneaux récurrents ne sont donc jamais générés, et le fuseau du praticien n'intervient pas dans le calcul des disponibilités.

**C'est un point d'attention direct pour la contrainte Canada + France** : un praticien à Montréal et un patient à Paris travaillent sur 6 h de décalage, avec des dates de passage à l'heure d'été différentes (2ᵉ dimanche de mars vs dernier dimanche de mars). Le stockage en `timestamptz` est correct ; c'est la **couche de présentation et de génération des créneaux** qui doit être rendue explicitement consciente du fuseau.

#### MET-07 — Aucune notification push *(majeur)*
Les rappels sont purement locaux (`expo-notifications` planifié sur l'appareil). Aucun jeton push n'est enregistré, aucun envoi serveur n'existe : l'entité `Notification` du backend n'est reliée à rien.

Conséquence : **aucun rappel de rendez-vous** ne peut être envoyé, et un rendez-vous annulé côté praticien ne notifie pas le patient. Pour une V1 centrée sur les rappels d'hygiène de vie, les notifications locales suffisent ; dès l'ouverture de la prise de rendez-vous, le push serveur devient indispensable.

#### MET-08 — Téléconsultation : signalisation sans client *(majeur)*
Le backend implémente une signalisation WebRTC complète (offer / answer / ICE). Côté mobile, il n'existe **ni `react-native-webrtc`, ni `RTCPeerConnection`, ni `getUserMedia`** — aucun serveur STUN/TURN n'est par ailleurs configuré. La fonctionnalité est donc inexistante côté client ; le flag `teleconsultation: false` est cohérent avec cet état.

À prévoir avant activation : bibliothèque WebRTC, serveur TURN (indispensable sur réseaux mobiles), permissions caméra/micro, et adaptateur Redis pour la signalisation multi-instances.

#### MET-09 à MET-12 — Défauts mineurs
| # | Constat |
|---|---|
| MET-09 | `GET /user/:id` déclare `@Param('email')` alors que la route expose `:id` — le paramètre est toujours `undefined` |
| MET-10 | `UserService.findOne()` lève `new Error(...)` → réponse **500** au lieu de **404** ; même motif dans `health` et `summary` |
| MET-11 | `SummaryService.getSummaryForUser()` : requête N+1 (`findOne` par activité) et `JSON.parse(act.metadata)` sans `try/catch` — une métadonnée malformée fait tomber la route |
| MET-12 | `handleJoinRoom()` contient deux tests d'appartenance redondants et contradictoires, dont l'un modifie l'initiateur du salon en cas de double join |

---

## 4. Blocages de déploiement du backend

#### DEP-01 — Le schéma n'est jamais créé en production *(bloquant)*
```ts
// config/config.service.ts
synchronize: !this.isProduction(),
migrations: ['src/migration/*.ts'],
```
`isProduction()` renvoie `true` dès que `MODE !== 'DEV'` — y compris si la variable est absente. En production :
- `synchronize` est donc `false` ;
- le dossier `src/migration/` **n'existe pas** ;
- `migrationsRun` n'est pas activé, donc aucune migration ne serait exécutée de toute façon ;
- le chemin cible des sources `.ts`, absentes du build compilé.

**Résultat : aucune table n'est créée, et la première requête échoue.** La seule façon de faire fonctionner l'API aujourd'hui est de déployer avec `MODE=DEV`, ce qui active `synchronize` — c'est-à-dire l'altération automatique du schéma de production à chaque déploiement, avec risque de perte de données.

C'est le point le plus urgent du présent audit sur le plan opérationnel.

#### DEP-02 — Aucune URL de production valide *(bloquant)*
- `eas.json` : `EXPO_PUBLIC_API_URL: "https://your-production-api.com/"` — valeur d'exemple.
- `front-client/.env` et `SocketContext.tsx:25` : tunnel **ngrok gratuit** (`privately-beloved-cowbird.ngrok-free.app`), dont l'URL change à chaque redémarrage.

Un binaire compilé avec ces valeurs est inutilisable. L'URL du socket doit en outre être dérivée de `EXPO_PUBLIC_API_URL` et non codée en dur.

#### DEP-03 — Image Docker en mode développement *(bloquant)*
```dockerfile
FROM node:20
RUN npm install          # devDependencies incluses
CMD ["npm", "run", "start"]   # = nest start → compilation au démarrage
```
L'image embarque toute la chaîne de développement, compile au lancement, s'exécute en `root`, ne fixe aucune version de base, et **aucun `.dockerignore` n'existe** dans le dépôt. Le script `start:prod` (`node dist/main.js`) n'est jamais utilisé.

Attendu : build multi-étapes, `npm ci --omit=dev` sur l'étage final, utilisateur non privilégié, `HEALTHCHECK`, image de base épinglée.

#### DEP-04 — Images servies depuis un chemin absent de l'image *(critique)*
`app.module.ts:41` sert les fichiers statiques depuis `join(__dirname, '..', '..', 'front-client', 'assets', 'images')`. Ce chemin n'existe que grâce au montage de volume de `docker-compose`. Dans une image de production ne contenant que le backend, **toutes les illustrations d'exercices renverront 404**.

Les médias doivent être déplacés vers un stockage objet (S3 / Scaleway Object Storage) servi par un CDN.

#### DEP-05 — API non décrite en infrastructure-as-code *(critique)*
Le descripteur de déploiement ne définissait qu'une base de données et un PgBouncer. **L'API elle-même n'y figurait pas** — son déploiement était donc manuel et non reproductible.

> **Révision du 17/12/2026.** Le service avait été déclaré en septembre, puis le descripteur a été supprimé du dépôt, l'hébergement passant sur OVHcloud. Le constat redevient donc ouvert pour la nouvelle cible : voir §6.3.

#### DEP-06 — Mise à l'échelle horizontale impossible *(critique)*
L'état des salons WebRTC vit dans des `Map` en mémoire du processus. Au-delà d'une instance, deux participants d'une même consultation peuvent atterrir sur des processus différents et ne jamais se voir. Nécessite `@socket.io/redis-adapter` et des sessions persistantes (sticky sessions).

#### DEP-07 — Absence de socle d'exploitation *(majeur)*
Pas de `helmet`, pas de `compression`, pas de `enableShutdownHooks()` (les déploiements coupent les requêtes en cours), pas de logs structurés (`pino`) ni d'identifiant de corrélation, pas de sonde `/ready` distincte de `/health`, pas de Sentry côté backend (uniquement côté mobile).

---

## 5. Conformité — Canada et France

Cette section relève des exigences applicables ; elle ne constitue pas un avis juridique. Une validation par un conseil spécialisé est recommandée avant lancement.

> **Les points bloquants de cette section sont compilés en consignes actionnables dans [`docs/BRIEF-CONFORMITE-V1.md`](BRIEF-CONFORMITE-V1.md)** (révisé le 17/12/2026), établi en tenant compte du fait que **la visioconférence est hors périmètre du premier déploiement**. Ce brief prévaut sur les tableaux ci-dessous pour la V1 : il en retire ce que la désactivation de la téléconsultation rend sans objet, et corrige un point sur la Loi 96.

### 5.1 France / Union européenne

| Sujet | Exigence | État |
|---|---|---|
| **Nature des données** | Les relevés de douleur, l'hydratation et les rendez-vous avec un praticien sont des **données de santé** (RGPD art. 9) | Traitées sans protection (§2) |
| **Base légale** | Consentement explicite, recueilli séparément des CGU | **Absent** — aucune case d'acceptation dans le parcours d'inscription, alors que celui-ci collecte âge, sexe, poids et taille (CONF-01 du brief) |
| **Hébergement (HDS)** | L'hébergement de données de santé produites dans un contexte de **prévention, diagnostic ou soin** impose un hébergeur **certifié HDS** (art. L1111-8 CSP) | Sans objet tant que la téléconsultation est désactivée (§5.3). OVHcloud est certifié HDS sur ses régions françaises, ce qui ouvre la cellule France sans changer de fournisseur |
| **Résidence des données** | Non obligatoire, mais fortement attendue en UE pour ce type de service | Base actuellement hors UE |
| **Droits des personnes** | Accès, rectification, effacement, portabilité | Rectification possible (`PATCH /user/me`). **Effacement cassé** : six clés étrangères vers `user` sont en `ON DELETE NO ACTION`, donc `DELETE /user/:id` échoue dès qu'un relevé existe (CONF-02). Accès et portabilité : aucun export |
| **Sous-traitants** | DPA signés (hébergeur, Sentry), registre des traitements | À constituer |
| **Sécurité** | Art. 32 — chiffrement, contrôle d'accès, journalisation | Non satisfait |

> **Point d'arbitrage important.** Tant que l'application reste positionnée « bien-être » (suivi personnel, sans intervention de professionnel de santé), l'obligation HDS est discutable. **Dès l'activation de la téléconsultation et de la prise de rendez-vous avec des praticiens, elle devient difficilement contournable.** Le choix d'hébergeur doit donc être fait maintenant en anticipant cette évolution — migrer un hébergement de données de santé après coup est nettement plus coûteux.

Il faut également veiller au **positionnement produit** : toute allégation de diagnostic ou de traitement ferait basculer l'application dans le champ du **règlement (UE) 2017/745 sur les dispositifs médicaux** (marquage CE), avec des conséquences réglementaires majeures. Le vocabulaire de l'application et des fiches store doit rester celui de la prévention et du bien-être, avec un avertissement explicite invitant à consulter un professionnel de santé.

### 5.2 Canada et Québec

| Sujet | Exigence |
|---|---|
| **PIPEDA** (fédéral) | Consentement valable, finalités limitées, mesures de sécurité proportionnées à la sensibilité — les données de santé sont au plus haut niveau |
| **Loi 25** (Québec) | Responsable de la protection des renseignements personnels désigné et publié ; politique de confidentialité accessible ; **évaluation des facteurs relatifs à la vie privée (EFVP)** avant tout transfert hors Québec ; notification obligatoire des incidents de confidentialité |
| **Loi 96** (Québec) | Le français doit être disponible et de qualité au moins équivalente aux autres langues |
| **Marché anglophone** | Le reste du Canada attend une interface en anglais |

Les données du seed (`America/Montreal`, « Établissement de santé canadien ») confirment un ciblage québécois.

> **Révision du 17/12/2026 — deux points de ce tableau tombent.** L'hébergement retenu étant à **Beauharnois, au Québec**, les données ne sortent pas de la province : **l'EFVP pour transfert hors Québec est sans objet**. Et l'application étant intégralement en français, sans bibliothèque i18n, **la Loi 96 est satisfaite par défaut** — le point redeviendra sensible le jour où une version anglaise sera ajoutée, le français devant alors rester au moins équivalent. Ce qui reste fermé est le marché anglophone, question commerciale et non réglementaire.

### 5.3 Synthèse de la contrainte bi-juridictionnelle

Les deux régimes ne pointent pas vers la même région : **c'est le positionnement produit qui tranche**, pas la géographie des utilisateurs.

- **Hors contexte de soin** (V1 bien-être, téléconsultation désactivée) : HDS n'est pas déclenché, et la décision d'adéquation dont bénéficie le Canada autorise l'hébergement des données d'utilisateurs français au Canada. Un hébergement **à Montréal** satisfait alors les deux régimes — et supprime au passage l'obligation d'EFVP de la Loi 25, les données ne quittant pas le Québec.
- **En contexte de soin** (téléconsultation, praticiens français) : le référentiel HDS v2 impose l'hébergement **dans l'EEE** depuis le 16 mai 2026. Le Canada devient alors impossible pour ces données, et l'architecture passe obligatoirement à deux cellules régionales.

Le détail des options et la décision de conception à prendre dès maintenant figurent en §6.2.

## 6. Recommandations de déploiement du backend

### 6.1 Architecture cible

**Au lancement — une machine unique (configuration retenue, §6.3) :**

```
   App mobile iOS / Android
            │ HTTPS (Let's Encrypt)
            ▼
   ┌─────────────────────────────────┐
   │  Instance OVHcloud b2-7         │   Beauharnois (BHS5), Québec
   │  Ubuntu 26.04 LTS               │
   │                                 │
   │   nginx  ──▶ API NestJS         │   reverse proxy + TLS
   │              (systemd)          │
   │                 │               │
   │              PostgreSQL         │   local, 50 Go SSD
   │          + médias (6 Mo d'images,│
   │            + 134 Mo de vidéos    │
   │            si diffusées, §0.3)   │
   └────────────────┬────────────────┘
                    │ pg_dump quotidien chiffré
                    ▼
          ┌─────────────────────┐
          │  OVH Object Storage │   sauvegardes hors machine
          └─────────────────────┘
```

**À la croissance — séparation des rôles**, sans changer d'hébergeur : une seconde instance pour la base (reliée par le réseau privé déjà provisionné), puis Redis pour le throttler et l'adaptateur Socket.IO, et un répartiteur de charge devant deux instances d'API.

### 6.2 Choix d'hébergement

Le choix ne se décide pas sur la latence, mais sur **une seule question** : l'application opère-t-elle dans un *contexte de soin* en France ?

#### La règle qui tranche

Deux faits, vérifiés en août 2026, encadrent entièrement la décision :

- **Le référentiel HDS v2, applicable depuis le 16 mai 2026, impose l'hébergement physique dans l'EEE** (UE + Norvège, Islande, Liechtenstein), avec obligation de publier une cartographie des transferts hors EEE. Conséquence directe : **aucun fournisseur ne peut couvrir depuis le Canada des données de santé françaises produites dans un contexte de soin.** Il n'existe pas de contournement contractuel — la certification AWS porte sur Paris (`eu-west-3`), celle d'Azure sur les régions France, celle de GCP sur ses régions européennes.
- **Le Canada bénéficie d'une décision d'adéquation de la Commission européenne**, renouvelée en janvier 2024 et toujours en vigueur, limitée aux organismes commerciaux soumis à la PIPEDA. Conséquence : **hors contexte de soin, héberger au Canada les données d'utilisateurs français est licite sans clauses contractuelles types.**

Les deux marchés sont donc conciliables dans une seule région **tant que la téléconsultation reste désactivée** — et structurellement inconciliables dès qu'elle est activée en France.

#### Scénario A — priorité Canada, V1 telle qu'elle est *(recommandé aujourd'hui)*

Positionnement bien-être, `teleconsultation: false`, pas de praticien français en exercice. HDS n'est pas déclenché, l'adéquation couvre le transfert. **Héberger à Montréal**, ce qui apporte un bénéfice de conformité souvent ignoré : les données restant **physiquement au Québec**, l'obligation d'EFVP de la Loi 25 pour communication hors Québec disparaît.

> **Décision prise (12/12/2026) : OVHcloud, région de Beauharnois (BHS5), Québec.**
> Le détail de la configuration commandée et son budget figurent en §6.3.

| Option | Région | Évaluation |
|---|---|---|
| **OVHcloud** — instance Public Cloud | Beauharnois (Québec) | **Retenu.** Coût environ deux fois inférieur aux offres managées, entreprise française (contrat et DPA en français), **certifié HDS en France** — ce qui permettra d'ouvrir la cellule France sans changer de fournisseur. Contrepartie : base de données auto-hébergée, administration système à la charge de l'équipe |
| **Google Cloud** — Cloud Run + Cloud SQL | `northamerica-northeast1` (Montréal) | Écarté sur le coût (≈ 89 $CA/mois) malgré une exploitation nettement plus légère. `europe-west9` certifié HDS |
| **AWS** — Fargate + RDS | `ca-central-1` (Montréal) | Écarté : même logique de coût, configuration plus exigeante |
| **Azure** | Canada East (Québec) | Non étudié. Canada Central est en Ontario — il faudrait Canada East pour rester au Québec |
| **Render** (précédent) | — | Abandonné : aucune région canadienne, non certifié HDS |

**Latence pour les utilisateurs français** : Montréal ↔ Paris représente environ 85 à 95 ms d'aller-retour, soit un round-trip supplémentaire par appel API. C'est acceptable pour cette charge de travail — et surtout, **les médias (illustrations d'exercices), qui constituent l'essentiel des octets transférés, passent par un CDN avec des points de présence dans les deux marchés**. L'écart perçu par un utilisateur français reste donc faible.

#### Scénario B — téléconsultation ou praticiens français activés

HDS v2 impose alors l'EEE pour ces données. Le Canada-primaire devient impossible pour la partie française, et l'architecture passe obligatoirement à **deux cellules** : Montréal pour le Canada, une région UE certifiée HDS (Paris) pour la France, avec partitionnement des données par marché et un service d'identité commun (§8).

#### La décision à prendre maintenant

Le choix de région est réversible ; **le modèle de données ne l'est pas.** Deux dispositions à prendre dès le P0, presque gratuites aujourd'hui et très coûteuses après coup :

1. **Ajouter un discriminant de résidence** (`region` / `data_residency`) sur `User` et sur les entités qui en dépendent, et proscrire les clés étrangères transversales entre marchés.
2. **Passer les identifiants en UUID.** Toutes les entités utilisent aujourd'hui `@PrimaryGeneratedColumn('increment')`. Si la base est un jour scindée en deux cellules, **les identifiants entiers entreront en collision** — la migration devient alors une reprise de données complète. Le changement coûte une migration aujourd'hui.

Autrement dit : héberger à Montréal pour servir la priorité canadienne, mais concevoir dès maintenant le partitionnement qui permettra d'ouvrir une cellule française sans reprise de données.

### 6.3 Budget d'hébergement — configuration OVHcloud retenue

Montants hors taxes relevés sur le bon de commande OVHcloud le 12 décembre 2026, région BHS5.

#### Configuration commandée

| Élément | Choix | Justification |
|---|---|---|
| Région | Beauharnois (BHS5), 1-AZ | Résidence québécoise — supprime l'obligation d'EFVP de la Loi 25 |
| Instance | `b2-7` — 2 vCore, 7 Go RAM, 50 Go SSD local | Entrée de gamme B2 ; héberge API NestJS **et** PostgreSQL sur la même machine |
| Image | Ubuntu 26.04 LTS (UEFI) | Support de sécurité 5 ans |
| IP publique | **Activée** | Sans elle, l'instance n'a aucun accès réseau — ni SSH, ni API |
| Snapshots locaux | Rotation 7 | Retour arrière après un déploiement défaillant |
| Réseau privé | `10.1.0.0/16`, DHCP | Gratuit ; nécessaire à l'ajout d'une seconde instance |
| Facturation | Mensuelle | 40,28 $ contre 82,86 $ en horaire pour un service permanent |

#### Options écartées

| Option | Motif |
|---|---|
| **Gateway taille S** (0,004 $/h) | Redondante avec l'IP publique, qui assure déjà l'entrant et le sortant — **économie ≈ 2,92 $/mois** |
| **Snapshot distant** | Remplacé par un `pg_dump` quotidien vers Object Storage : moins cher, et restaure une table plutôt que la machine entière |
| **b2-15 et au-delà** | Double la facture pour une charge que le `b2-7` absorbe largement |
| **Rotation 14** | 7 jours couvrent le besoin réel |
| **Engagement de durée** | N'a de sens qu'une fois la charge mesurée — à réexaminer après trois mois |
| **Script de post-installation** | Configuration faite et documentée à la main, vérifiable |

> **À vérifier avant validation : l'option « instance flexible ».** Si elle est neutre en prix, l'activer — elle seule autorise à **rétrograder** vers un modèle moins cher. Sans elle, les changements de gabarit ne se font qu'à la hausse.

#### Coût

| Poste | Par mois | Par an |
|---|---:|---:|
| Instance `b2-7`, facturation mensuelle | 40,28 $ | 483 $ |
| IP publique | ≈ 3 $ | ≈ 36 $ |
| Snapshots locaux (rotation 7) | 1 à 5 $ | 12 à 60 $ |
| Object Storage (sauvegardes BD) | ≈ 1 $ | ≈ 12 $ |
| **Total hébergement** | **≈ 45 à 50 $** | **≈ 545 à 590 $** |

Les postes « ≈ » ne figurent pas sur le bon de commande et seront confirmés sur la première facture. Le coût des snapshots dépend du mode de facturation d'OVHcloud — espace réellement consommé ou taille du disque — d'où la fourchette.

À comparer aux ≈ 89 $CA/mois de l'option Google Cloud : **la facture d'hébergement est divisée par deux**, au prix d'une administration système assurée par l'équipe plutôt que par l'hébergeur.

#### Conséquences sur le plan d'action

Le passage d'une base managée à une base auto-hébergée **ajoute des tâches au P0** :

- `pg_dump` quotidien chiffré vers Object Storage, **avec restauration testée** — obligation réglementaire pour des données de santé, pas seulement une bonne pratique ;
- durcissement du serveur : pare-feu (groupe de sécurité OVH), SSH par clé uniquement, `unattended-upgrades`, `fail2ban` ;
- reverse proxy (nginx ou Caddy) et certificat Let's Encrypt — **HTTPS obligatoire** pour l'App Transport Security d'Apple ;
- supervision : la sonde `/health` ne suffit pas, il faut une alerte quand l'instance ne répond plus.

Compter **2 à 3 jours** d'infrastructure en plus du P0 existant.

> **Un instantané système n'est pas une sauvegarde de base.** Il photographie un disque en cours d'écriture et ne garantit pas une base exploitable à la restauration. Le `pg_dump` externe n'est pas optionnel.

#### Ce que la suppression du descripteur Render emporte avec elle

`render.yaml` a été supprimé du dépôt le 17/12/2026, l'hébergement passant sur
OVHcloud. Les **17 variables d'environnement de production** qu'il déclarait sont
toutes documentées dans `backend/PRODUCTION.md` — vérifié variable par variable :
rien d'essentiel n'est perdu de ce côté. Deux éléments n'existaient en revanche
que là, et sont repris ici pour mémoire.

| Élément | Valeur | À reprendre ? |
|---|---|---|
| Étape de migration | `npm run migration:run:prod`, exécutée **avant** la bascule du trafic | **Oui, impérativement** — c'est ce qui garantit DEP-01. Sur l'instance OVHcloud, ce sera une étape explicite du script de déploiement, jamais le démarrage de l'application |
| Réglages PgBouncer | `POOL_MODE=transaction`, `SERVER_RESET_QUERY=DISCARD ALL`, `MAX_CLIENT_CONN=500`, `DEFAULT_POOL_SIZE=50` | **Pas au lancement.** Avec une seule instance d'API et la base sur la même machine, le pool interne de TypeORM suffit : interposer PgBouncer ajouterait un composant à exploiter sans bénéfice. Ces valeurs restent le point de départ le jour où la base est déplacée ou l'API dupliquée |

**DEP-05 redevient ouvert** : l'API n'est plus décrite en infrastructure-as-code.
Sur une instance unique, la forme attendue n'est plus un descripteur de
plateforme managée mais un `docker-compose.prod.yml` versionné accompagné d'un
script de déploiement idempotent — à produire avec les actions 7 à 10 du P0.

#### Simplification acquise

Sur une machine unique, **DEP-04 devient trivial** : les 6 Mo d'illustrations se copient simplement sur le disque du serveur, et `ServeStaticModule` fonctionne. Le stockage objet + CDN pour les médias n'est plus nécessaire à ce volume.

> **Révision du 17/12/2026.** Les 39 vidéos ajoutées le 13 décembre portent la médiathèque à **140 Mo**. Le disque de 50 Go l'absorbe sans difficulté, mais si les vidéos sont diffusées par l'API plutôt qu'embarquées (§0.3), le trafic sortant devient un poste à part entière : de l'ordre de **120 à 140 Go par mois à 1 000 utilisateurs actifs**. Le trafic sortant des instances OVHcloud Public Cloud est traditionnellement non facturé — **à confirmer sur la première facture**. Si ce volume devait être facturé, un CDN redeviendrait pertinent.

#### Hors hébergement

| Poste | Coût |
|---|---|
| Compte développeur Apple | 99 $US / an |
| Compte développeur Google Play | 25 $US, unique |
| Nom de domaine (`api.backrelief.ca`) | 15 à 25 $ / an |
| Certificat HTTPS (Let's Encrypt) | Gratuit |
| Sentry | Palier gratuit au lancement |
| Serveur TURN (téléconsultation) | 20 à 50 $/mois, à l'activation seulement |

### 6.4 Configuration de production à mettre en place

**Base de données**
- Migrations TypeORM obligatoires : générer une migration initiale, désactiver `synchronize` dans tous les environnements, exécuter les migrations en étape de déploiement distincte (jamais au démarrage de l'application).
- `ssl: { rejectUnauthorized: true }` avec le certificat CA du fournisseur.
- Sauvegardes PITR, chiffrement au repos, **et un test de restauration effectivement réalisé** avant le lancement.
- Conserver PgBouncer en mode `transaction` (déjà en place — bon choix).

**Application**
```ts
// main.ts — socle minimal de production
app.use(helmet());
app.use(compression());
app.enableCors({ origin: allowedOrigins, credentials: true });  // liste blanche
app.useGlobalPipes(new ValidationPipe({
  whitelist: true, forbidNonWhitelisted: true, transform: true,
}));
app.setGlobalPrefix('api/v1');
app.enableShutdownHooks();
if (process.env.NODE_ENV !== 'production') SwaggerModule.setup('docs', app, document);
app.getHttpAdapter().getInstance().set('trust proxy', 1);
```

**Secrets** — gestionnaire de secrets du fournisseur, jamais dans le dépôt. Rotation immédiate du mot de passe PostgreSQL exposé (SEC-06) et génération d'un `JWT_SECRET` de 64 octets aléatoires.

**Observabilité** — Sentry côté backend, logs JSON structurés (`nestjs-pino`) avec identifiant de corrélation, `/health` (liveness) et `/ready` (readiness, vérifiant la base), alertes sur taux d'erreur 5xx et latence p95.

### 6.5 Chaîne CI/CD

L'actuelle ne se déclenche ni sur `main` ni sur les branches de release, ne teste pas la sécurité et ne déploie pas.

```
Pull request       → lint · build · tests unitaires · tests e2e · npm audit · scan de secrets
Merge sur main     → build image · push registre · migrations · déploiement recette
Tag v*             → migrations prod · déploiement blue/green · smoke tests · EAS Build
Publication        → EAS Submit (App Store Connect + Play Console)
```

Ajouter un scan de secrets (`gitleaks`) est prioritaire compte tenu de SEC-06.

---

## 7. Publication sur l'App Store et le Play Store

### 7.1 Bloquants Apple

| # | Exigence | État |
|---|---|---|
| 1 | **Guideline 5.1.1(v) — suppression de compte depuis l'app.** Obligatoire pour toute app à création de compte | **Absent.** Aucun écran, aucune route API. Motif de rejet automatique |
| 2 | **Politique de confidentialité accessible.** Requise dans l'app et dans la fiche | Les entrées « CGV / Mentions légales » et « Politiques de confidentialités » de `app/screens/mine.tsx` sont des `TouchableOpacity` **sans `onPress`** — boutons inertes |
| 3 | **App Privacy (nutrition label).** Déclaration « Santé et forme », « Coordonnées », « Identifiants » | À produire |
| 4 | **Nom de l'application.** `name` et `slug` valent `"front-client"` | À remplacer par `BackRelief` |
| 5 | **Compte de démonstration** pour la revue (patient et, le cas échéant, praticien) | À fournir |
| 6 | **Avertissement médical** — préciser que l'app ne remplace pas un avis professionnel | À ajouter |
| 7 | Permissions caméra/micro avec `NSCameraUsageDescription` / `NSMicrophoneUsageDescription` | Non requis en V1 (téléconsultation désactivée). **À ajouter impérativement avant activation** |

`ITSAppUsesNonExemptEncryption: false` est correctement déclaré.

### 7.2 Bloquants Google

| # | Exigence | État |
|---|---|---|
| 1 | **Formulaire Data safety** | À compléter |
| 2 | **Déclaration Health Apps** — obligatoire pour les applications de santé | À compléter |
| 3 | **URL web de suppression de compte** — Google exige un parcours in-app **et** une URL publique | Absent |
| 4 | **Politique de confidentialité en ligne** | Absent |
| 5 | `targetSdkVersion 35`, format App Bundle | **Conforme** |
| 6 | Permission Android déclarée `"NOTIFICATIONS"` — cette constante n'existe pas ; la valeur attendue est `POST_NOTIFICATIONS` | À corriger |

### 7.3 Corrections de configuration mobile

| Fichier | Correction |
|---|---|
| `app.json` | `name`/`slug` → `BackRelief` ; `scheme` → `backrelief` ; corriger la permission notifications ; ajouter une description store |
| `eas.json` | Remplacer l'URL d'API d'exemple ; compléter `submit.production` (Apple Team ID, `ascAppId`, clé de compte de service Google) |
| `front-client/.env` | Retirer du suivi git, ajouter au `.gitignore`, passer par les secrets EAS |
| `SocketContext.tsx` | Dériver l'URL du socket de `EXPO_PUBLIC_API_URL` |
| `package.json` | Ajouter `expo-updates` — sans OTA, le moindre correctif impose un cycle de revue complet (24-72 h) |

### 7.4 Internationalisation

Aucune bibliothèque i18n n'est présente ; toutes les chaînes sont en français, en dur dans les composants. Pour le marché canadien : mise en place de `i18next` + `expo-localization`, extraction des chaînes, et traduction FR/EN — **y compris les fiches store et la politique de confidentialité**.

Le français reste obligatoire au Québec (Loi 96), l'anglais est nécessaire pour le reste du Canada.

---

## 8. Préparer la base et le backend complémentaires

La contrainte annoncée — un backend et/ou une base supplémentaires, reliés à la fois à l'application actuelle et à une seconde interface — a une conséquence directe : **plusieurs décisions doivent être prises maintenant**, car elles deviennent coûteuses à rattraper une fois deux systèmes en production.

### 8.1 À corriger dès maintenant

| Sujet | Situation actuelle | Cible |
|---|---|---|
| **Signature des jetons** | HS256, secret symétrique partagé (`JWT_SECRET`) | **RS256 / EdDSA + endpoint JWKS.** Chaque service valide les jetons avec la clé publique, sans jamais détenir de secret de signature. C'est la décision la plus structurante : avec HS256, tout nouveau service devrait recevoir le secret capable de forger des jetons |
| **Rôle dans le jeton** | Supprimé par `jwt.strategy.ts` | Propager `role` (et à terme les permissions) dans `req.user` |
| **Autorisation** | Guards posés à la main, sans RBAC | `RolesGuard` + décorateur `@Roles()` + guard de propriété, appliqués **globalement** avec un décorateur `@Public()` explicite pour les exceptions |
| **Versionnement d'API** | Aucun préfixe | `/api/v1` dès maintenant — impossible à introduire sans casse une fois des clients déployés |
| **Contrat d'API** | Swagger généré mais public | OpenAPI versionné, publié en interne, servant de contrat aux deux interfaces |

### 8.2 Architecture recommandée pour l'extension

**Ne pas partager la base de données entre services.** C'est l'anti-pattern classique de ce type d'extension : deux backends écrivant dans les mêmes tables se couplent par le schéma, et toute migration devient un déploiement coordonné à risque.

```
   App mobile          Seconde interface (web / pro / admin)
        │                          │
        └───────────┬──────────────┘
                    ▼
          ┌───────────────────┐
          │  API Gateway/BFF  │   authentification, quotas, routage, CORS
          └────┬─────────┬────┘
               │         │
     ┌─────────▼──┐   ┌──▼──────────────┐
     │ API actuelle│   │ Nouveau service │
     │ (santé,     │   │ (nouveau        │
     │  praticiens)│   │  domaine)       │
     └─────┬───────┘   └──────┬──────────┘
           │                  │
     ┌─────▼─────┐      ┌─────▼─────┐
     │ schéma A  │      │ schéma B  │    bases (ou schémas) distincts
     └───────────┘      └───────────┘
           └────── événements ───────┘
              (Redis Streams / RabbitMQ)
```

**Principes à retenir**

1. **Identité centralisée.** Un seul émetteur de jetons — service `auth` extrait, ou fournisseur managé (Keycloak, Ory, Auth0, Cognito). Les deux interfaces et les deux backends s'y réfèrent.
2. **Découpage par domaine métier**, pas par couche technique. Les frontières naturelles ici : *Identité*, *Suivi santé*, *Praticiens & rendez-vous*, *Contenus*, *Messagerie*.
3. **Une base par service.** Démarrer avec des **schémas PostgreSQL distincts sur la même instance** est un compromis raisonnable : isolation logique immédiate, séparation physique possible plus tard sans changement applicatif.
4. **Communication.** Lectures synchrones en HTTP via le gateway ; propagation d'état par événements. Ne jamais laisser un service lire directement les tables d'un autre.
5. **Le RBAC devient obligatoire, pas optionnel.** Une interface professionnelle ou d'administration multiplie les rôles ; le modèle « guard posé route par route » ne tiendra pas.
6. **Traçabilité.** Identifiant de corrélation propagé de bout en bout, et journal d'audit sur les accès aux données de santé — attendu tant par le RGPD que par la Loi 25.

### 8.3 Séquencement conseillé

L'ajout du second backend ne doit pas précéder l'assainissement de l'existant : greffer un service sur une API dont 47 routes sont ouvertes propagerait le défaut. L'ordre recommandé est **P0 (§9) → RBAC + JWKS + `/api/v1` → extraction du service d'identité → nouveau service métier**.

---

## 9. Plan d'action priorisé

Les charges sont des ordres de grandeur en jours-homme, pour un développeur familier du code.

### P0 — Avant toute mise en production *(≈ 6–9 j — révisé le 17/12/2026)*

Les actions 1 à 12 du plan d'août sont **faites**, à deux exceptions près reprises
ci-dessous. Reste :

| # | Action | Réf. | Charge |
|---|---|---|---|
| ~~1~~ | ~~Rétablir l'étape `production` du Dockerfile~~ — **fait le 17/12/2026**. L'image de production est rétablie et placée en dernière étape ; l'invariant d'ordre est documenté en tête du `Dockerfile`. Reste à construire l'image une fois sur un hôte disposant de Docker | DEP-03, DEP-04 | ✅ |
| 2 | Faire tourner le secret PostgreSQL et **purger l'historique git** — il est encore récupérable dans `9830c53` | SEC-06 | 0,5 j |
| 3 | Transaction + verrou `FOR UPDATE` sur la réservation de créneau | MET-01 | 1 j |
| 4 | Remplacer l'URL ngrok en dur par `EXPO_PUBLIC_API_URL` dans `SocketContext.tsx` | ARC-06 | 0,25 j |
| 5 | Renseigner `EXPO_PUBLIC_API_URL` dans `eas.json` ; retirer `front-client/.env` du suivi git ; corriger la permission Android `NOTIFICATIONS` | §7.3 | 0,5 j |
| 6 | Étendre les déclencheurs de la CI à la branche de développement réelle ; ajouter `npm audit` et un scan de secrets | DEP-02 | 0,5 j |
| 7 | Provisionner l'instance OVHcloud BHS5 et migrer la base | §6.3 | 1 j |
| 8 | Durcissement serveur : pare-feu, SSH par clé, `unattended-upgrades`, `fail2ban` | §6.3 | 0,5 j |
| 9 | nginx + Let's Encrypt sur le domaine de l'API (HTTPS obligatoire pour Apple ATS) | §6.3 | 0,5 j |
| 10 | `pg_dump` quotidien chiffré vers Object Storage, **avec restauration testée** | §6.3 | 1 j |
| 11 | Ajouter le discriminant de résidence (`region` / `data_residency`) — le passage en UUID est fait | §6.2 | 0,5 j |

### P0 bis — Conditionnement des médias *(≈ 2–2,5 j restants)*

À trancher avant la première build soumise, parce que la décision change le binaire
et le coût d'hébergement (§0.3).

| # | Action | Réf. | Charge |
|---|---|---|---|
| ~~12~~ | ~~Décider : vidéos embarquées ou diffusées par l'API~~ — **tranché le 17/12/2026 : diffusées par l'API** | MED-02 | ✅ |
| ~~13a~~ | ~~Exposer `/videos` et restreindre `assetBundlePatterns`~~ — **fait le 17/12/2026**, vérifié jusqu'aux requêtes `Range` | MED-02, MED-04 | ✅ |
| 13b | Installer `expo-video`, brancher le lecteur sur `pauses.json` et transmettre `texte_alternatif` au lecteur d'écran | MED-03 | 1,5 j |
| 14 | ~~Déclarer les médias en Git LFS~~ ✅ **fait** (`.gitattributes`) — reste la **migration d'historique** : gain mesuré 143,8 Mio → 10,1 Mio, mais force-push des 10 branches et PR #13/#5 à solder d'abord (`docs/RUNBOOK-GIT-LFS.md`) | MED-01 | 0,5 j + fenêtre équipe |

### P1 — Avant soumission aux stores *(≈ 7–11 j)*

| # | Action | Réf. | Charge |
|---|---|---|---|
| 15 | Écran de suppression de compte in-app + page web de suppression — la route `DELETE /user/:id` est prête et gardée | §7.1, §7.2 | 1 j |
| 16 | Écrans CGU et politique de confidentialité, à la place des mentions « Bientôt » | §7.1 | 1,5 j |
| 17 | i18n FR/EN, y compris fiches store | §7.4 | 3–4 j |
| 18 | Corriger MET-05, MET-09, MET-10, MET-11 (MET-02 et MET-03 sont faits) | §3 | 1 j |
| 19 | Sentry backend et `/ready` — les logs structurés sont faits (`nestjs-pino`) | DEP-07 | 0,5 j |
| 20 | Formulaires Data safety, Health Apps, App Privacy ; comptes de démonstration | §7 | 1 j |

### P2 — Post-lancement / préparation de l'extension *(≈ 15–20 j)*

| # | Action | Réf. |
|---|---|---|
| 21 | Garde JWT **globale** + décorateur `@Public()`, pour que toute route ajoutée soit protégée par défaut (le RBAC lui-même est fait) | ARC-01, §8.1 |
| 25 | Passage à RS256/EdDSA + JWKS | §8.1 |
| 26 | Préfixe `/api/v1` et contrat OpenAPI publié | §8.1 |
| 27 | Notifications push serveur (jetons + envoi + rappels de rendez-vous) | MET-07 |
| 28 | Génération des créneaux récurrents, gestion explicite des fuseaux | MET-06 |
| 29 | `expo-updates` pour les correctifs OTA | §7.3 |
| 30 | Redis (throttler + adaptateur socket.io) et mise à l'échelle horizontale | DEP-06 |
| 31 | Journal d'audit des accès aux données de santé | §8.2 |
| 32 | Extraction du service d'identité, puis nouveau service métier | §8.3 |

### Avant réactivation de la téléconsultation

Client WebRTC (`react-native-webrtc`), serveur TURN, permissions caméra/micro et purpose strings iOS, autorisation d'accès aux salons liée au rendez-vous (SEC-13), identifiants de salon non prédictibles, adaptateur Redis, et validation HDS du périmètre.

---

## Annexe — Inventaire des routes publiques

### État au 17/12/2026 (`8fc41b8`) — 8 routes ouvertes sur 74

```
GET    /                                       sonde racine
GET    /health                                 sonde de disponibilité
POST   /user/register                          inscription patient
POST   /user/login                             connexion
POST   /auth/login                             connexion (5 req/min)
POST   /auth/refresh                           renouvellement de jeton (20 req/min)
POST   /auth/register-practitioner             inscription praticien (5 req/min)
GET    /practitioner-profile/by-email/:email   liste blanche PUBLIC_PRACTITIONER_EMAILS,
                                               projection sans donnée de compte, 10 req/min
```

Les 66 autres routes sont couvertes par `JwtAuthGuard`, le plus souvent au niveau du
contrôleur, et 23 d'entre elles par `RolesGuard` + `@Roles()`. Le conflit de route sur
`GET /health` a disparu : `AppModule` ne déclare plus que `AppController`, chaque module
porte désormais son propre contrôleur. La sonde mériterait tout de même un chemin dédié
(`/healthz`) pour lever toute ambiguïté avec le module métier `health`.

### État au 21/08/2026 (`f3d2ff4`) — 47 routes ouvertes sur 69

Conservé pour mémoire, afin de mesurer l'écart.


```
GET    /                                    GET    /notification/:id
GET    /activity                            PATCH  /notification/:id
POST   /appointments                        DELETE /notification/:id
GET    /appointments                        POST   /practitioner-profile
GET    /appointments/as-patient/:id         GET    /practitioner-profile/by-email/:email
GET    /appointments/practitioner/:id       POST   /pratitioner-diplome
POST   /auth/login                          GET    /pratitioner-diplome
POST   /auth/register-practitioner          GET    /pratitioner-diplome/:id
POST   /availabilities                      PATCH  /pratitioner-diplome/:id
GET    /availabilities                      DELETE /pratitioner-diplome/:id
POST   /exercise                            POST   /program
GET    /exercise                            GET    /program
GET    /exercise/:id                        GET    /program/:id
PATCH  /exercise/:id                        PATCH  /program/:id
DELETE /exercise/:id                        DELETE /program/:id
GET    /health          (liveness)          POST   /program-line
GET    /health          (relevés, masqué)   GET    /program-line
GET    /health/:id                          GET    /program-line/:id
PATCH  /health/:id                          PATCH  /program-line/:id
DELETE /health/:id                          DELETE /program-line/:id
POST   /notification                        GET    /user
GET    /notification                        PATCH  /user/:id
                                            DELETE /user/:id
                                            POST   /user/login
                                            POST   /user/register
```

Note (août 2026) : `GET /health` était déclaré deux fois — sonde de disponibilité dans `AppController` et lecture des relevés de douleur dans `HealthController`. `AppController` étant enregistré en premier, c'est la sonde qui répond et le listing des relevés qui est masqué. Le conflit doit être levé explicitement : la sonde mérite un chemin dédié (`/healthz`), et le module métier un préfixe distinct.

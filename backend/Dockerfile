# syntax=docker/dockerfile:1
#
# DEP-03 : image de production.
#
# Historique : l'étape `production` avait été introduite par ce28842, puis
# supprimée par c3dcf2f (« separe dev to prod file ») sans que le fichier
# annoncé soit créé. Le Dockerfile s'arrêtait alors à l'étape `development`.
#
# INVARIANT À NE PAS CASSER : `production` doit rester la DERNIÈRE étape de ce
# fichier. Sans `--target`, Docker construit la dernière étape — c'est le seul
# levier dont disposent certaines plateformes managées. Si une étape est ajoutée
# après celle-ci, c'est elle qui partira en production.
#
# Le contexte de build est la RACINE du dépôt (cf. docker-compose.yml), car
# l'API sert aussi les illustrations d'exercices depuis front-client/.
# Construction explicite :
#   docker build --target production -t back-relief-api -f backend/Dockerfile .

# Version épinglée : une reconstruction produit la même base qu'aujourd'hui.
FROM node:20.20.2-bookworm-slim AS base
WORKDIR /api
ENV NPM_CONFIG_UPDATE_NOTIFIER=false

# ---------------------------------------------------------------- dépendances
FROM base AS dependencies
# bcrypt est un module natif : ses outils de compilation restent confinés à
# cette étape, qui n'est jamais embarquée dans l'image finale.
RUN apt-get update \
    && apt-get install -y --no-install-recommends python3 make g++ \
    && rm -rf /var/lib/apt/lists/*
COPY backend/package.json backend/package-lock.json ./
RUN npm ci

# ------------------------------------------------------------------- build
FROM dependencies AS build
COPY backend/tsconfig.json backend/tsconfig.build.json backend/nest-cli.json ./
COPY backend/src ./src
# `npm prune --omit=dev` retire la chaîne de développement APRÈS compilation.
# `typeorm` est une dépendance de production : `npm run migration:run:prod`
# reste donc exécutable depuis l'image finale, en étape de déploiement.
RUN npm run build \
    && npm prune --omit=dev

# ------------------------------------------------- développement (docker compose)
FROM dependencies AS development
ENV NODE_ENV=development
COPY backend/ ./
CMD ["npm", "run", "start:dev"]

# --------------------------------------------------------------- production
FROM base AS production
ENV NODE_ENV=production

COPY --from=build --chown=node:node /api/node_modules ./node_modules
COPY --from=build --chown=node:node /api/dist ./dist
COPY --from=build --chown=node:node /api/package.json ./package.json

# Les illustrations d'exercices sont servies par l'API sur /images : sans elles
# l'application mobile affiche des vignettes vides. Le chemin correspond à
# celui attendu par ServeStaticModule (../../front-client/assets/images
# relativement à /api/dist, soit /front-client/assets/images).
# ≈ 6 Mo : les embarquer garde le déploiement atomique.
COPY --chown=node:node front-client/assets/images /front-client/assets/images

# MED-02 : les vidéos des pauses actives (≈ 134 Mo) ne sont DÉLIBÉRÉMENT pas
# copiées ici. Elles sont montées depuis l'hôte à l'emplacement désigné par
# MEDIA_VIDEOS_PATH, et servies par nginx en production (backend/PRODUCTION.md).
# Les embarquer alourdirait de 134 Mo chaque construction et chaque poussée
# d'image, pour un contenu qui change à un rythme éditorial, pas applicatif.
# Le point de montage est créé ici pour que le dossier existe même sans volume.
RUN mkdir -p /front-client/assets/videos && chown node:node /front-client/assets/videos

# Exécution sans privilèges : l'utilisateur `node` existe dans l'image de base.
USER node

EXPOSE 3000

# `node` dispose de fetch en global : pas de curl à installer dans l'image.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

# Démarrage direct du JavaScript compilé : plus de compilation au lancement.
CMD ["node", "dist/main.js"]

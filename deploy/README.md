# Déploiement de l'API Back Relief sur une instance OVHcloud

Pile : **nginx** (TLS) → **API NestJS** → **PostgreSQL 16**, le tout en
conteneurs, décrit par `docker-compose.prod.yml` à la racine du dépôt.

Les valeurs des variables sont documentées une seule fois, dans
`backend/PRODUCTION.md` §1. Ce document ne traite que de la mise en œuvre.

---

## 1. Prérequis

| | Détail |
|---|---|
| Nom de domaine | **Obligatoire.** Un certificat Let's Encrypt ne peut pas être émis pour une IP nue. L'enregistrement `A` (et `AAAA` si IPv6) doit pointer sur l'instance **avant** l'étape 3. |
| Docker | Docker Engine ≥ 24 et le plugin `compose` v2 (`docker compose version`). |
| Pare-feu | **80 et 443 ouverts.** Rien d'autre côté entrant hors SSH. En particulier **pas 3000 ni 5433** : l'API et la base ne publient aucun port, elles ne sont joignables que par le réseau interne de la pile. |
| Secret PostgreSQL | **Roté** avant la mise en service (`backend/PRODUCTION.md` §3). Celui de l'ancien descripteur `render.yaml` est à considérer comme compromis. |

## 2. Configuration

```bash
cp .env.prod.example .env.prod
```

Renseigner `.env.prod`, en particulier les trois secrets — chacun généré
séparément, jamais recopié de l'un à l'autre :

```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"   # JWT_SECRET
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"   # JWT_REFRESH_SECRET
node -e "console.log(require('crypto').randomBytes(24).toString('base64url'))"  # POSTGRES_PASSWORD
```

`.env.prod` est ignoré par git (`.gitignore`). Le vérifier avant tout commit :

```bash
git check-ignore -v .env.prod   # doit répondre
```

## 3. Première émission du certificat

**À faire avant le premier `up`.** La configuration nginx référence
`/etc/letsencrypt/live/${DOMAIN}/fullchain.pem` : tant que ce fichier n'existe
pas, nginx refuse de démarrer. Le service `certbot` de la pile ne sait que
*renouveler* un certificat déjà obtenu.

Le port 80 doit être libre à ce moment-là (la pile n'est pas encore démarrée) :

```bash
set -a; . ./.env.prod; set +a

docker compose --env-file .env.prod -f docker-compose.prod.yml \
  run --rm -p 80:80 --entrypoint certbot certbot \
  certonly --standalone -d "$DOMAIN" \
  --agree-tos --no-eff-email -m <votre-adresse@exemple.ca>
```

`run` crée au passage les volumes `certbot-conf` et `certbot-www` sous le bon
préfixe de projet, que la pile réutilisera.

Pour répéter l'opération sans consommer le quota de Let's Encrypt (5 émissions
par domaine et par semaine), ajouter `--dry-run`.

## 4. Démarrage

```bash
docker compose --env-file .env.prod -f docker-compose.prod.yml up -d --build
```

Ordre imposé par la pile, et il compte :

1. `db` démarre et attend d'être `healthy` (`pg_isready`) ;
2. `migrate` joue `npm run migration:run:prod` puis **se termine** ;
3. `api` ne démarre **que si `migrate` a réussi** — une migration en échec
   arrête le déploiement au lieu de servir un schéma incomplet ;
4. `nginx` expose 80/443.

## 5. Vérification

```bash
# Les migrations ont bien abouti
docker compose --env-file .env.prod -f docker-compose.prod.yml logs migrate

# Aucune migration en attente
docker compose --env-file .env.prod -f docker-compose.prod.yml \
  run --rm --entrypoint "npm run typeorm -- -d dist/database/data-source.js migration:show" api

# L'API répond derrière TLS
curl -sS "https://$DOMAIN/health"          # {"status":"ok","timestamp":...}

# La documentation Swagger est bien fermée
curl -s -o /dev/null -w '%{http_code}\n' "https://$DOMAIN/api"    # 404 attendu

# Les pages légales sont servies (exigence Apple / Google Play)
curl -s -o /dev/null -w '%{http_code}\n' "https://$DOMAIN/legal/confidentialite"
curl -s -o /dev/null -w '%{http_code}\n' "https://$DOMAIN/legal/suppression-compte"

# La redirection HTTP → HTTPS fonctionne
curl -s -o /dev/null -w '%{http_code}\n' "http://$DOMAIN/health"  # 301 attendu
```

**Contrôle qui vaut d'être fait une fois** — que la base n'est pas joignable de
l'extérieur. Depuis une autre machine :

```bash
nc -vz "$DOMAIN" 5433    # doit échouer
nc -vz "$DOMAIN" 3000    # doit échouer
```

## 6. Exploitation

```bash
# Mise à jour après un git pull
docker compose --env-file .env.prod -f docker-compose.prod.yml up -d --build

# Journaux
docker compose --env-file .env.prod -f docker-compose.prod.yml logs -f api

# Sauvegarde de la base (à planifier — rien ne le fait automatiquement ici)
docker compose --env-file .env.prod -f docker-compose.prod.yml exec -T db \
  pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DATABASE" --format=custom \
  > "backrelief-$(date +%F).dump"
```

**Retour arrière.** Les migrations ont toutes un `down()` réversible, mais la
remise en état d'un schéma n'est pas une restauration de données : prendre une
sauvegarde **avant** chaque déploiement qui embarque une migration.

## 7. Ce qui n'est pas couvert ici

- **La pile n'a jamais été exécutée.** Elle a été écrite à partir du
  `Dockerfile` et de `PRODUCTION.md`, et sa cohérence relue, mais aucun démon
  Docker n'était disponible pour la construire et la lancer. Le premier
  déploiement est donc aussi le premier test.
- **Sauvegardes automatiques** : aucune planification n'est fournie. La
  commande `pg_dump` ci-dessus est à placer dans une tâche planifiée, avec
  dépôt des archives **hors de l'instance**.
- **Supervision** : rien ne surveille la pile. `/health` est prêt à être
  interrogé par une sonde externe.
- **Journalisation des accès aux données de santé** : absente, alors que
  l'article 32 du RGPD la rend souhaitable (`backend/PRODUCTION.md` §7).
- **Visioconférence** : hors périmètre V1. Le trafic WebSocket n'est
  délibérément pas relayé par nginx ; le bloc à décommenter est en fin de
  `deploy/nginx/backrelief.conf.template`.

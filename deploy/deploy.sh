#!/usr/bin/env bash
# =============================================================================
#  Déploie un commit précis de l'API sur le serveur de production.
#
#  Exécuté SUR LE SERVEUR : par la CI (via SSH, cf. .github/workflows/ci.yml)
#  ou à la main (cf. deploy/README.md §8).
#
#    DEPLOY_PATH=/chemin/du/depot DEPLOY_SHA=<sha complet> bash deploy/deploy.sh
#
#  Étapes : contrôles → construction → sauvegarde → migrations → bascule →
#  vérification. Rien n'est modifié en production avant la fin de la sauvegarde.
#
#  Le dépôt est public, donc les journaux GitHub Actions aussi : la sortie
#  détaillée (Docker, API, SQL) va dans un fichier resté sur le serveur, seul
#  l'avancement est affiché.
#
#  Variables facultatives :
#    DEPLOY_BRANCH   branche dont le commit doit faire partie (backend_deployment)
#    BACKUP_DIR      dossier des sauvegardes (~/backrelief-backups)
#    FIRST_INSTALL   1 pour autoriser un déploiement sans base existante
# =============================================================================
set -Eeuo pipefail

say() { printf '==> %s\n' "$*" >&3; }
fail() {
  trap - ERR
  printf 'ÉCHEC : %s\n' "$*" >&3
  [ -z "${LOG_FILE:-}" ] || printf 'Détail sur le serveur : %s\n' "$LOG_FILE" >&3
  exit 1
}

compose() {
  docker compose --env-file .env.prod -f docker-compose.prod.yml "$@" </dev/null
}

http_code() {
  curl --silent --output /dev/null --max-time 10 --write-out '%{http_code}' "$@" || true
}

# /health ne touche pas la base. Une connexion avec un compte inexistant, si :
# 401 prouve que l'API lit bien la table des utilisateurs.
api_is_ready() {
  [ "$(http_code http://127.0.0.1:3000/health)" = 200 ] || return 1
  [ "$(http_code -H 'Content-Type: application/json' \
    -d '{"email":"sonde-deploiement@example.invalid","password":"sonde"}' \
    http://127.0.0.1:3000/user/login)" = 401 ]
}

main() {
  # 3 = avancement visible ; 1 et 2 seront redirigés vers le journal.
  exec 3>&1
  trap 'fail "commande interrompue (ligne $LINENO)"' ERR

  local branch="${DEPLOY_BRANCH:-backend_deployment}"
  local backup_dir="${BACKUP_DIR:-$HOME/backrelief-backups}"
  local sha="${DEPLOY_SHA:-}"

  [[ "$sha" =~ ^[0-9a-f]{40}$ ]] || fail "DEPLOY_SHA doit être un identifiant de commit complet"
  [ -n "${DEPLOY_PATH:-}" ] || fail "DEPLOY_PATH est vide"
  cd "$DEPLOY_PATH" || fail "DEPLOY_PATH est introuvable"

  # Sauvegardes et journaux contiennent des données personnelles.
  umask 077
  mkdir -p "$backup_dir/logs"
  local stamp
  stamp="$(date -u +%Y%m%dT%H%M%SZ)"
  LOG_FILE="$backup_dir/logs/deploy-$stamp-${sha:0:12}.log"
  exec >"$LOG_FILE" 2>&1

  exec 9>"$backup_dir/.deploy.lock"
  flock -n 9 || fail "un autre déploiement est en cours"

  say "Contrôles préalables"
  [ -f .env.prod ] || fail ".env.prod est absent du serveur"
  docker info >/dev/null || fail "Docker est inaccessible pour cet utilisateur"
  [ -z "$(git status --porcelain --untracked-files=no)" ] ||
    fail "des fichiers suivis par git ont été modifiés sur le serveur ; à traiter avant de déployer"
  git fetch origin "+refs/heads/$branch:refs/remotes/origin/$branch"
  git merge-base --is-ancestor "$sha" "refs/remotes/origin/$branch" ||
    fail "ce commit n'appartient pas à la branche $branch"
  # `umask 077` rendrait illisibles dans l'image les fichiers extraits ici.
  (umask 022 && git checkout --detach "$sha")

  # Sans volume de base, Compose en créerait un VIDE et l'API servirait une
  # base neuve : c'est ce qui arriverait si DEPLOY_PATH ou le nom de projet
  # différaient de la pile en service.
  local project volume
  project="$(compose config | sed -n 's/^name: //p' | head -n 1)"
  volume="$(docker volume ls --quiet \
    --filter "label=com.docker.compose.project=$project" \
    --filter "label=com.docker.compose.volume=pgdata")"
  if [ -z "$volume" ] && [ "${FIRST_INSTALL:-0}" != 1 ]; then
    fail "aucune base existante pour cette pile ; voir deploy/README.md §8 (première installation)"
  fi

  # Prioritaire sur la valeur de .env.prod.
  export IMAGE_TAG="$sha"

  say "Construction de l'image ${sha:0:12}"
  compose build api migrate

  if [ -n "$volume" ]; then
    say "Sauvegarde de la base"
    [ -n "$(compose ps --quiet --status running db)" ] ||
      fail "la base existe mais n'est pas démarrée : sauvegarde impossible"
    local dump="$backup_dir/backrelief-$stamp-${sha:0:12}.dump"
    # shellcheck disable=SC2016 # variables du conteneur, pas de l'hôte
    compose exec -T db sh -c \
      'exec pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --format=custom' >"$dump.partial"
    # Une archive tronquée ou vide est illisible par pg_restore.
    docker compose --env-file .env.prod -f docker-compose.prod.yml \
      exec -T db pg_restore --list <"$dump.partial" >/dev/null ||
      fail "la sauvegarde est illisible"
    mv "$dump.partial" "$dump"
  else
    say "Première installation : aucune base à sauvegarder"
  fi

  # Jouées avant la bascule : si une migration échoue, l'ancienne API continue
  # de tourner.
  say "Migrations"
  compose run --rm -T migrate || fail "une migration a échoué ; l'API en service n'a pas été remplacée"

  say "Bascule de l'API"
  compose up --detach --no-build

  say "Vérification de l'API et de sa base"
  local _
  for _ in $(seq 1 20); do
    if api_is_ready; then
      say "Déploiement réussi : ${sha:0:12}"
      return 0
    fi
    # La route de connexion est limitée à 5 appels par minute.
    sleep 6
  done

  compose logs --tail 200 api
  fail "l'API ne répond pas correctement ; retour arrière : deploy/README.md §8"
}

main

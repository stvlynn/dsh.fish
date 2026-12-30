#!/bin/sh
# Only local Docker. Each run gets a private network, database and credentials.
set -eu
cd "$(dirname "$0")"
[ "$#" -eq 0 ] || { echo 'This test does not accept a target.' >&2; exit 2; }
project="dsh-load-$(node -p 'crypto.randomUUID()')"
LOAD_SECRET=$(node -p 'crypto.randomUUID()')
export LOAD_SECRET
unset DOCKER_HOST DOCKER_CONTEXT DOCKER_TLS DOCKER_TLS_VERIFY DOCKER_CERT_PATH
compose() {
  docker --host=unix:///var/run/docker.sock compose --env-file /dev/null -p "$project" -f compose.yaml "$@"
}
trap 'compose down -v --timeout 5' EXIT
trap 'exit 130' INT TERM
compose up --pull never -d --wait --wait-timeout 240 database redis

# Pass inputs via stdin so unprivileged container users need no access to
# the checkout. The shared development fixtures use SQLite's || syntax.
{
  cat ../../backend/mysql-migrations/0001_initial.sql
  printf "\nSET SESSION sql_mode = CONCAT(@@sql_mode, ',PIPES_AS_CONCAT');\n"
  cat ../../backend/scripts/seed-local.sql
  printf '\n'
  cat seed.sql
} | compose exec -T database sh -c 'MYSQL_PWD="$MYSQL_PASSWORD" mysql --user=reader dsh_fish_validation'

compose up --pull never -d --wait --wait-timeout 240 nginx
compose run --pull never --rm --no-deps -T load <probe.mjs

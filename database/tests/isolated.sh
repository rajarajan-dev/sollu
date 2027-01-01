#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
unset PGHOSTADDR PGSERVICE PGOPTIONS
tmp=$(mktemp -d /tmp/sollu-pg.XXXXXXXX)
export PGHOST="$tmp" PGPORT=55439 PGUSER=sollu_test PGDATABASE=postgres
cleanup() {
  if [[ -f "$tmp/data/postmaster.pid" ]]; then
    pg_ctl -D "$tmp/data" -m fast -w stop || return
  fi
  rm -rf -- "$tmp"
}
trap cleanup EXIT
initdb -D "$tmp/data" -U "$PGUSER" --auth-local=trust --auth-host=reject --locale=C -E UTF8 >/dev/null
pg_ctl -D "$tmp/data" -l "$tmp/log" -o "-k $tmp -p $PGPORT -c listen_addresses='' -c shared_buffers=128MB" -w start
psql -X -v ON_ERROR_STOP=1 -f ../migrations/001_vocabulary.sql -f ../migrations/002_dashboard.sql -f ../migrations/003_storage.sql -f ../migrations/004_backups.sql -f checks.sql
if [[ "${1:-}" == --scale ]]; then
  psql -X -v ON_ERROR_STOP=1 -f scale.sql
fi
if [[ "${1:-}" == --api ]]; then
  cd ../../apps/api
  export DB_HOST="$PGHOST" DB_PORT="$PGPORT" DB_NAME="$PGDATABASE" DB_USER="$PGUSER"
  export VOCABULARY_ROOT="$tmp/markdown" ADMIN_EMAIL=admin@example.test
  ADMIN_PASSWORD=$(node -p "require('node:crypto').randomUUID()")
  export ADMIN_PASSWORD
  mkdir "$VOCABULARY_ROOT"
  pnpm run build
  node dist/auth.js
  unset VOCABULARY_STORAGE_PARENT
  createdb -T postgres migration_test
  node test/vocabulary.cjs
  (
    cd ../../packages/shared
    pnpm exec tsc -p tsconfig.json --rootDir src --noEmit false --moduleResolution node16 --module node16 --outDir "$tmp/client"
    mkdir "$tmp/source"
    DB_NAME=migration_test VOCABULARY_ROOT="$tmp/source" NODE_PATH="$PWD/node_modules" node ../../apps/api/test/migration.cjs
    NODE_PATH="$PWD/node_modules" node ../../apps/api/test/client.cjs
  )
fi

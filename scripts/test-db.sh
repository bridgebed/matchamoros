#!/usr/bin/env bash
# Aplica las migraciones en una base vacía y revisa los permisos (supabase/tests).
# Necesita psql y un Postgres con PostGIS; la conexión va en PGHOST, PGPORT, PGUSER y PGPASSWORD.
# No toca Supabase: crea y borra su propia base, matchamoros_test.
set -euo pipefail
cd "$(dirname "$0")/.."

db=matchamoros_test
export PGOPTIONS="-c client_min_messages=warning"
run() { psql -X -q -v ON_ERROR_STOP=1 -d "$@"; }

run postgres -c "drop database if exists $db" -c "create database $db template template0 encoding 'UTF8'"
trap 'run postgres -c "drop database if exists $db"' EXIT

run "$db" -f supabase/tests/supabase-stub.sql
for file in supabase/migrations/*.sql; do
  # Cada una completa o nada, como en el SQL Editor.
  run "$db" -1 -o /dev/null -f "$file" || { echo "No se pudo aplicar $file" >&2; exit 1; }
done
run "$db" -t -A -f supabase/tests/helpers.sql -f supabase/tests/permissions.sql -f supabase/tests/report.sql

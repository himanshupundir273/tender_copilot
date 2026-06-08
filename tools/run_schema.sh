#!/bin/bash
# Run supabase schema using psql. Requires psql and appropriate connection environment variables.
# Usage: ./run_schema.sh POSTGRES_URL
if [ -z "$1" ]; then
  echo "Usage: $0 postgres://user:pass@host:port/dbname"
  exit 1
fi
PSQL="$1"
psql "$PSQL" -f supabase/schema.sql

#!/bin/sh
set -e

if [ "$RUN_MIGRATION" = "true" ]; then
  echo "Running database migrations..."
  bunx prisma migrate deploy
fi

exec "$@"
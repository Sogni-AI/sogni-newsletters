#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

if [[ $# -gt 1 || ( $# -eq 1 && "$1" != --dry-run ) ]]; then
  echo "Usage: $0 [--dry-run]" >&2
  exit 64
fi

# Only publish versioned paths. Stage the transfers before replacing pages so
# the archive doesn't link to a movie that is still uploading.
# Force 755 directories and 644 files so nginx can read everything. Keep the
# a=…,u+w form: macOS rsync drops u=rw when another "=" clause follows it.
git ls-files -z -- . | rsync --from0 --files-from=- --checksum --delay-updates \
  --itemize-changes --perms --chmod=Da=rx,Du+w,Fa=r,Fu+w \
  --exclude='*.send.html' --exclude='/sync.sh' "$@" \
  . sogni-api:/var/www/news.sogni.ai/sogni-sync/

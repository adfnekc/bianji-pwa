#!/usr/bin/env bash
set -euo pipefail

# 生成可直接上传到任意 HTTPS 静态托管的运行目录 dist/。
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DIST="$ROOT/dist"

rm -rf "$DIST"
mkdir -p "$DIST"

cd "$ROOT"
cp index.html styles.css app.js domain.js store.js sw.js manifest.webmanifest "$DIST/"
cp -R icons "$DIST/"
: > "$DIST/.nojekyll"

echo "已生成 $DIST"
du -sh "$DIST"

#!/usr/bin/env bash
# Rebuilds public/vendor/three.js: only the parts of three.js (MIT, https://threejs.org) that public/cricket3d.js uses,
# in one small file, so the page still needs no build step. Run this only when cricket3d.js starts using
# something new from three.js (the error in the browser will name it). Needs Node and a three.js checkout.
#   bash tools/build-three.sh /path/to/three.js/build
set -e
cd "$(dirname "$0")/.."
SRC="${1:?give the path to three.js/build (three.module.js and three.core.js)}"
names=$(grep -o "T\.[A-Z][A-Za-z0-9]*" public/cricket3d.js | sort -u | sed 's/T\.//' | paste -sd, -)
tmp=$(mktemp -d)
cp "$SRC/three.module.js" "$SRC/three.core.js" "$tmp/"
echo "export { $names } from './three.module.js';" > "$tmp/entry.js"
npx --yes esbuild "$tmp/entry.js" --bundle --format=esm --minify --legal-comments=none --outfile=public/vendor/three.js
echo "/* three.js r187 (subset) | MIT licence | public/vendor/three.LICENSE */" | cat - public/vendor/three.js > "$tmp/out.js" && mv "$tmp/out.js" public/vendor/three.js

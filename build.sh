#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
SRC="$SCRIPT_DIR/src"

build() {
  local target="$1"
  local dist="$SCRIPT_DIR/dist/$target"

  rm -rf "$dist"
  mkdir -p "$dist"

  # Copy shared source files
  cp "$SRC"/content.js "$dist/"
  cp "$SRC"/popup.html "$dist/"
  cp "$SRC"/popup.js "$dist/"
  cp "$SRC"/popup.css "$dist/"
  cp "$SRC"/background.js "$dist/"

  # Copy browser-specific manifest
  if [ "$target" = "firefox" ]; then
    cp "$SRC/manifest.firefox.json" "$dist/manifest.json"
  else
    cp "$SRC/manifest.json" "$dist/manifest.json"
  fi

  echo "Built $target → dist/$target/"
}

build chrome
build firefox

echo ""
echo "Done. Load the extension from:"
echo "  Chrome:  chrome://extensions → Load unpacked → dist/chrome/"
echo "  Firefox: about:debugging → Load Temporary Add-on → dist/firefox/manifest.json"

#!/bin/bash

# Bundle Sanctuary Chrome Extension for store upload
VERSION=$(node -p "require('./manifest.json').version")
OUTPUT="sanctuary-v${VERSION}.zip"

# Remove old bundle if it exists
[ -f "$OUTPUT" ] && rm "$OUTPUT"

zip "$OUTPUT" \
  manifest.json \
  background/service-worker.js \
  blocked/blocked.html \
  blocked/blocked.css \
  blocked/blocked.js \
  options/options.html \
  options/options.css \
  options/options.js \
  popup/popup.html \
  popup/popup.css \
  popup/popup.js \
  utils/storage.js \
  icons/icon16.png \
  icons/icon32.png \
  icons/icon48.png \
  icons/icon128.png \
  icons/icon.svg

echo "Created $OUTPUT"

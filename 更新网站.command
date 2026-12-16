#!/bin/zsh
set -eu
cd -- "${0:A:h}"
python3 -I -B -S export.py
node --check public/app.js
node --check public/browser.js
node --check public/cloud.js
node --check public/config.js
node check.cjs
node sync.test.cjs
git add -- public/index.html public/app.js public/content.json public/hills.svg public/style.css public/browser.js public/cloud.js public/config.js
if ! git diff --cached --quiet; then
  git commit -m "Update RayFit lessons and browser app"
fi
git push -u origin main

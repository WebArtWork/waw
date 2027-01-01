---
'@wawjs/cli': minor
---

A module's npm `overrides` now apply. npm reads overrides only from the folder it installs into, so waw writes
the ones an installed module declares in its `package.json` into `node_modules/.waw/<name>/package.json` and
installs that version again.

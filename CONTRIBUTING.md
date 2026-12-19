# Contributing to waw

1. Branch from `master`: `feat/<topic>`, `fix/<topic>`, `docs/<topic>` or `chore/<topic>`.
2. `npm ci`, make the change, then `npm run verify` (lint, formatting, tests).
3. Add a changeset when the published CLI changes: `npx changeset`, `patch` for a fix and `minor` for a feature,
   with one or two sentences for the developers of API projects.
4. Push and open a pull request. CI must pass; a developer reviews and merges.

Report bugs and feature requests as issues. Modules (core, sem and the others) live in
[waw-packages](https://github.com/WebArtWork/waw-packages). Rules for this repository are in
[AGENTS.md](AGENTS.md).

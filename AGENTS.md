# waw CLI: agent guide

`@wawjs/cli`, the `waw` command of API ITKP's reference stack. It merges config, discovers local modules
(`server/<name>`) and global modules (`config.modules`), orders them, then runs a module's `cli.js` command or
starts the runtime under nodemon. Framework behavior lives in modules, never here. The generic modules are in
`WebArtWork/waw-packages`; the family rules are `api/AGENTS.md` in the frameworks workspace.

## Files

| File                              | What it holds                                                                      |
| --------------------------------- | ---------------------------------------------------------------------------------- |
| `index.js`                        | Entry: `waw version`, CLI dispatch, or the runtime under nodemon                   |
| `util.modules.js`                 | Module discovery, npm and git installs, `before`/`after` ordering                  |
| `util.source.js`                  | `resolveSource`: what a `config.modules` entry means (exact version, package, git) |
| `util.install.js`                 | `installIsolated`: one npm module in its own folder, with its `overrides`          |
| `util.cli.js`                     | Finds and runs a command from the modules' `cli.js` files, last module first       |
| `util.runtime.js`                 | Loads each module's `index.js` with the shared `waw` object                        |
| `util.waw.js`                     | The shared `waw` object: paths, merged config, fs helpers, terminal, git, events   |
| `util.git.js`, `util.terminal.js` | Git and interactive terminal helpers for modules                                   |

## Rules

- Modules are named with **exact versions** in `config.json` (`"sem": "26.0.2"`). Keep refusing ranges; the
  `npm` shorthand and the `waw`/`itkp` git sources stay only as deprecated, warned fallbacks until a later major.
- Exact versions for every dependency here too (`.npmrc` has `save-exact=true`).
- No framework code: no Express, MongoDB or routes. Keep the shared `waw` object backward compatible within 27.
- `README.md` (people) and `AI_INSTRUCTIONS.md` (agents; `waw ai` prints it) change with the behavior.

## Versions and releases

- The major is the waw major, 27, shared with waw-packages. Features `minor`, fixes `patch`.
- Branch from `master`, add a changeset (`npx changeset`), open a pull request. CI checks the changeset, lint,
  formatting, tests, the audit and the package contents. Codex reviews; a developer merges; agents never merge.
- The Release workflow then opens "chore(release): publish"; merging it publishes `@wawjs/cli` with npm trusted
  publishing and creates the tag and GitHub release. Agents never publish or tag by hand.
- Dependabot opens one grouped npm pull request a week and one GitHub Actions pull request a month. The Dependabot changeset workflow
  commits a `patch` changeset when `dependencies` change; a dev dependency or Actions update releases nothing.

## Commands

```powershell
npm ci
npm run verify
```

## Writing and commits

Plain, short sentences; no em dash anywhere. Conventional commits. Never commit secrets (`server.json`).

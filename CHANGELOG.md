# @wawjs/cli

## 26.2.0

### Minor Changes

- [#6](https://github.com/WebArtWork/waw/pull/6) [`1736de4`](https://github.com/WebArtWork/waw/commit/1736de4e2a94caa05c9416fe078aff9cf67b839c) Thanks [@CrackerakiUA](https://github.com/CrackerakiUA)! - `config.json` modules take an exact version: `"sem": "26.0.2"` installs `@wawjs/waw-sem@26.0.2`, and a changed
  version is installed on the next start. `"@scope/pkg@1.2.3"` works for other packages. Ranges are refused.
  `"npm"`, bare package names and the `waw`/`itkp` git sources still work but print a warning; move them to exact
  versions.

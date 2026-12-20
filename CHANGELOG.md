# @wawjs/cli

## 26.2.1

### Patch Changes

- [#12](https://github.com/WebArtWork/waw/pull/12) [`6eae393`](https://github.com/WebArtWork/waw/commit/6eae3932ec259dc5ec81441ff1dce39134176fdd) Thanks [@CrackerakiUA](https://github.com/CrackerakiUA)! - Load local modules whose folder is a symlink or Windows junction to a folder elsewhere, such as a package from a waw-packages checkout. Before, waw skipped them, and with no other module found it fell back to cloning the old waw-core repository. Broken links are skipped.

## 26.2.0

### Minor Changes

- [#6](https://github.com/WebArtWork/waw/pull/6) [`1736de4`](https://github.com/WebArtWork/waw/commit/1736de4e2a94caa05c9416fe078aff9cf67b839c) Thanks [@CrackerakiUA](https://github.com/CrackerakiUA)! - `config.json` modules take an exact version: `"sem": "26.0.2"` installs `@wawjs/waw-sem@26.0.2`, and a changed
  version is installed on the next start. `"@scope/pkg@1.2.3"` works for other packages. Ranges are refused.
  `"npm"`, bare package names and the `waw`/`itkp` git sources still work but print a warning; move them to exact
  versions.

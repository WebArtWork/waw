---
'@wawjs/cli': minor
---

`config.json` modules take an exact version: `"sem": "26.0.2"` installs `@wawjs/waw-sem@26.0.2`, and a changed
version is installed on the next start. `"@scope/pkg@1.2.3"` works for other packages. Ranges are refused.
`"npm"`, bare package names and the `waw`/`itkp` git sources still work but print a warning; move them to exact
versions.

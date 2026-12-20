---
'@wawjs/cli': patch
---

Load local modules whose folder is a symlink or Windows junction to a folder elsewhere, such as a package from a waw-packages checkout. Before, waw skipped them, and with no other module found it fell back to cloning the old waw-core repository. Broken links are skipped.

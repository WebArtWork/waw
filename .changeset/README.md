# Changesets

Every pull request that changes a published file of a package adds a changeset:

```powershell
npx changeset
```

Pick the packages, `patch` for a fix and `minor` for a feature (the major stays 26, see `AGENTS.md`), and write
one or two sentences for the developers of API projects. The text becomes the `CHANGELOG.md` entry and the
GitHub release, linked to the pull request.

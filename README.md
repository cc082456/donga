# Donga

`@cc082456/donga` is a read-only file classification CLI. It can classify a filename or list regular files directly inside a directory by category. It never moves, deletes, or modifies files.

## Local use

Requires Node.js 22 or newer.

```powershell
npm ci
npm test
node .\src\cli.js classify photo.jpg
node .\src\cli.js scan .\
```

The `scan` command is non-recursive and does not follow symlinks. `classify` accepts a filename and does not require that the file exists.

## Container

```powershell
docker build -t donga:local .
docker run --rm donga:local classify photo.jpg
```

The CI workflow builds the image and verifies that the local container returns `image` for `photo.jpg`. Versioned images are published to `ghcr.io/cc082456/donga`.

## Release

The npm package version is currently `1.0.1`. To prepare the next patch release, update `package.json` and `package-lock.json` together, commit the change, then tag the matching version:

```powershell
npm version patch
git push origin main --follow-tags
```

Pushing a `v*` tag publishes the matching version to GitHub Packages and the matching Docker image to GHCR, after tests pass. For the current `1.0.1` package, the release tag must be `v1.0.1`. Publishing uses the workflow's `GITHUB_TOKEN`; no npm token is stored in the repository. Set the package visibility/access in GitHub Packages as desired.

## Dependency maintenance and security

- Dependabot checks npm, the Docker base image, and GitHub Actions weekly. npm and Actions patch/minor updates are grouped.
- Auto-merge is enabled only for Dependabot patch/minor updates. Configure branch protection so required CI checks must pass; major updates are never auto-merged.
- `npm audit` runs weekly and on dependency/source changes. It creates or updates one security issue when findings or scan errors exist, and uploads JSON/Markdown reports as a workflow artifact.
- Snyk runs in scheduled/trusted workflows when the repository secret `SNYK_TOKEN` is configured. Without it, the report marks Snyk as skipped while `npm audit` still runs.

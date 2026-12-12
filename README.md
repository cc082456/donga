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
docker run --rm donga:local src/cli.js classify photo.jpg
```

The image starts a read-only web preview on port 8080 by default; `GET /healthz` is its health endpoint. Pass `src/cli.js` as the first argument to use the packaged CLI. CI builds the image, verifies classification in a local container, and probes the web health endpoint. Versioned images are published to `ghcr.io/cc082456/donga`.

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

## Frontend and Cloud Run deployment

The static browser UI lives in `web/`. It classifies selected filenames locally in the browser; it never uploads file contents. `.github/workflows/vercel.yml` deploys `main` to Vercel Production and creates a Vercel Preview for same-repository pull requests. Configure the Vercel project's root directory as `web` and add the repository secrets `VERCEL_TOKEN`, `VERCEL_ORG_ID`, and `VERCEL_PROJECT_ID`. Fork pull requests intentionally do not receive deployment secrets or preview deployments.

`.github/workflows/cloud-run.yml` builds the Docker image, pushes it to Google Artifact Registry, deploys to Cloud Run using GitHub OIDC, and checks `/healthz`. `.github/workflows/cloud-run-monitor.yml` checks the live service every 15 minutes and opens or closes one monitoring issue based on health.

Configure these repository variables:

- `GCP_PROJECT_ID`
- `GCP_REGION` (for example `us-central1`)
- `GCP_ARTIFACT_REPOSITORY` (for example `donga`)

Configure these repository secrets:

- `GCP_WORKLOAD_IDENTITY_PROVIDER` (full Google Workload Identity Provider resource name)
- `GCP_SERVICE_ACCOUNT` (deploy service-account email)

In Google Cloud, create the Artifact Registry Docker repository and a Workload Identity Federation provider restricted to this GitHub repository. Grant the federated principal `roles/iam.workloadIdentityUser` on the deploy service account. Grant that service account `roles/artifactregistry.writer`, `roles/run.admin`, and `roles/iam.serviceAccountUser` as required to deploy. No service-account key is stored in GitHub. Cloud Run request logs and built-in service metrics are available in Google Cloud; the scheduled health workflow adds an external synthetic check.

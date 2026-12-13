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

`npm test` reports application and experiment-analysis source coverage and fails unless line, branch, and function coverage each reach 80%. The Node CI workflow runs the same command on pushes and pull requests.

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

The static browser UI lives in `web/`. It classifies selected filenames locally in the browser; it never uploads file contents. `.github/workflows/vercel.yml` deploys `main` to Vercel Production and creates a Vercel Preview for same-repository pull requests. Configure the Vercel project's root directory as `web` and add the repository secret `VERCEL_TOKEN` plus repository variables `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID`. Fork pull requests intentionally do not receive deployment secrets or preview deployments.

`.github/workflows/cloud-run.yml` builds the Docker image, pushes it to Google Artifact Registry, deploys to Cloud Run using GitHub OIDC, and checks `/healthz`. `.github/workflows/cloud-run-monitor.yml` checks the live service every 15 minutes and opens or closes one monitoring issue based on health.

### Feature flags and experiments

The Node server exposes runtime flags and the `summary_layout` A/B experiment to the browser. All three flags default to enabled:

- `DONGA_FLAG_CATEGORY_BREAKDOWN`
- `DONGA_FLAG_CATEGORY_BADGES`
- `DONGA_FLAG_CLEAR_FILES`

Set a flag to `true` or `false` to change its default. A comma-separated `DONGA_FLAG_<NAME>_TARGETS` variable overrides that default for specific browser user IDs, using `user-id:true` or `user-id:false` entries. For example:

```text
DONGA_FLAG_CATEGORY_BADGES=false
DONGA_FLAG_CATEGORY_BADGES_TARGETS=8f71b4a0-3a8b-4e8c-a0d3-123456789abc:true
```

The browser stores a generated user ID in local storage. Configure both `DONGA_EXPERIMENT_SUMMARY_LAYOUT_START_AT` and `DONGA_EXPERIMENT_SUMMARY_LAYOUT_END_AT` as UTC ISO timestamps exactly 14 days apart to run the experiment; otherwise users stay in `control`. During the window, the server assigns each ID consistently to `control` or `compact` using a stable hash; optionally set `DONGA_EXPERIMENT_SUMMARY_LAYOUT_SALT` to change assignments. Exposure, file-selection, and preview-clear events are written as structured JSON to server stdout, without sending file names or contents. Facilitators can also record `session_started`, `session_validated`, `session_invalidated`, `task_completed`, `safety_pass`, and `unsafe_approval` events for the pre-registered user study. These facilitator events require a separately managed `DONGA_RESEARCH_TOKEN` and an `Authorization: Bearer ...` header; never expose or commit that token to the browser. Export the 14-day JSONL event window and analyze it with:

```powershell
node .\scripts\analyze-experiment.js .\events.jsonl "START_ISO" "END_ISO"
```

The analyzer reports M1/M2 by variant and excludes synthetic IDs beginning with `synthetic:`. LLM persona feedback is simulation only, not participant evidence. These runtime APIs are available on the Node/Cloud Run deployment; the Vercel deployment serves static assets only.

Configure these repository variables:

- `GCP_PROJECT_ID`
- `GCP_REGION` (for example `us-central1`)
- `GCP_ARTIFACT_REPOSITORY` (for example `donga`)

Configure these repository secrets:

- `GCP_WORKLOAD_IDENTITY_PROVIDER` (full Google Workload Identity Provider resource name)
- `GCP_SERVICE_ACCOUNT` (deploy service-account email)

In Google Cloud, create the Artifact Registry Docker repository and a Workload Identity Federation provider restricted to this GitHub repository. Grant the federated principal `roles/iam.workloadIdentityUser` on the deploy service account. Grant that service account `roles/artifactregistry.writer`, `roles/run.admin`, and `roles/iam.serviceAccountUser` as required to deploy. No service-account key is stored in GitHub. Cloud Run request logs and built-in service metrics are available in Google Cloud; the scheduled health workflow adds an external synthetic check.

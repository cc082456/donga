# Deployment strategy

## Environments

| Environment | Platform | Trigger | Purpose |
|---|---|---|---|
| Pull request preview | Vercel Preview | Same-repository PR changing `web/` | Review the browser UI without changing production |
| Production frontend | Vercel | `main` push changing `web/` | Static frontend with a stable Vercel production domain |
| Production container | Google Cloud Run | `main` push changing app/container files, or manual dispatch | Run the same frontend in a managed container |

The UI classifies selected file names in the browser. It never uploads file contents. The Cloud Run service serves the same static assets and exposes `/healthz`; it is stateless and can scale to zero.

The Node server also exposes `/api/config` and `/api/experiment-events` for runtime feature flags and the `summary_layout` A/B experiment. Configure the `DONGA_FLAG_CATEGORY_BREAKDOWN`, `DONGA_FLAG_CATEGORY_BADGES`, and `DONGA_FLAG_CLEAR_FILES` environment variables as `true` or `false`; each flag also accepts a `<FLAG>_TARGETS` variable containing comma-separated `user-id:true` or `user-id:false` overrides. The browser's generated user ID is stored locally. Set `DONGA_EXPERIMENT_SUMMARY_LAYOUT_START_AT` and `DONGA_EXPERIMENT_SUMMARY_LAYOUT_END_AT` to UTC ISO timestamps exactly 14 days apart to activate the experiment; outside that window users receive `control`. Assignments remain stable during the window unless `DONGA_EXPERIMENT_SUMMARY_LAYOUT_SALT` changes. Event records contain only the user ID, experiment, variant, event name, and timestamp and are written to server stdout. Facilitator-only session outcomes require a `DONGA_RESEARCH_TOKEN` stored securely in the Cloud Run environment; never put it in browser code or source control. Vercel serves only static files and does not provide these runtime APIs.

## Vercel setup

1. Create a Vercel project connected to this repository. Set its root directory to `web`, framework preset to **Other**, and leave the build command empty.
2. Add the repository Actions secret `VERCEL_TOKEN` and variables `VERCEL_ORG_ID` and `VERCEL_PROJECT_ID`.
3. Merge a change under `web/` to `main` to deploy production. A same-repository PR changing `web/` gets a preview URL comment. Fork PR deployments are skipped so secrets are not exposed.

## Google Cloud setup

1. Create a Google Cloud project, enable Cloud Run, Artifact Registry, and IAM Credentials APIs, and create a Docker-format Artifact Registry repository in the chosen region.
2. Create a Workload Identity Federation pool/provider for GitHub Actions. Restrict its attribute condition to `assertion.repository == "cc082456/donga"` and the intended branch/ref.
3. Create a deploy service account. Grant the federated GitHub principal `roles/iam.workloadIdentityUser` on that account. Grant the service account `roles/artifactregistry.writer`, `roles/run.admin`, and `roles/iam.serviceAccountUser` for deployment.
4. Set repository Actions variables `GCP_PROJECT_ID`, `GCP_REGION`, and `GCP_ARTIFACT_REPOSITORY`.
5. Set repository Actions secrets `GCP_WORKLOAD_IDENTITY_PROVIDER` (provider resource name) and `GCP_SERVICE_ACCOUNT` (service-account email).
6. Merge a container or `src/` change to `main`, or run **Deploy Donga to Google Cloud Run** manually.

The workflow builds an immutable image tagged with the commit SHA, pushes it to Artifact Registry, and deploys `donga-web`. It configures Cloud Run startup and liveness HTTP probes at `/healthz`, performs a post-deploy curl check, and prints the service URL in the run log. GitHub Actions uses OIDC; no service-account JSON key is stored.

## Health and monitoring

- The container includes a Docker `HEALTHCHECK`; Cloud Run uses explicit startup and liveness HTTP probes.
- Deployment is not considered successful until the public service URL returns HTTP 200 with `{"status":"ok"}` at `/healthz`.
- `.github/workflows/cloud-run-monitor.yml` runs every 15 minutes, checks the same endpoint, opens or updates one GitHub issue when it fails, and closes it after recovery.
- Cloud Run request logs and built-in service metrics are available in Google Cloud Logging and Monitoring. Configure alerting/retention there according to the project's operational requirements.

## Rollback

Each deployed revision uses an immutable Artifact Registry image tagged with its commit SHA. Use Cloud Run revision traffic management to send traffic back to the last healthy revision; do not overwrite a SHA tag.

# Release the static UI

Build and exercise the Linux amd64 image locally with Docker and Node 24.

```sh
docker buildx build --platform linux/amd64 --provenance=false --load --tag edgeagent-ui:local .
bash tools/release/verify-image.sh edgeagent-ui:local
```

A `vX.Y.Z` tag on a reviewed commit from `main` triggers the
[release workflow](../.github/workflows/release-image.yml). It runs the UI
quality and browser gates at that commit, builds and smoke-tests the production
container, then copies the tested image to GHCR as an OCI manifest. The registry
tag includes the release version, workflow run and attempt. Select the image
for deployment by digest. The GitHub Release appears after signature and
attestation verification succeeds. If the run fails after image upload, the
uploaded candidate has no release handoff.

## Deployment handoff v1

The GitHub Release carries `deployment-handoff.json` and
`deployment-handoff.sigstore.json`. The latter proves that the release workflow
attested the JSON as a predicate of the exact OCI image digest. The handoff
contains the release tag and source commit, the immutable image coordinates
and platform, and both Browser API contract identities, versions and schema
SHA-256 digests. The release workflow compares those values with the verified
contract metadata packaged inside the image. A `schemaVersion` change denotes
a change to the format of the handoff.

Use the reviewed tag, revision and admitted image digest from the promotion
proposal. Verify the bundle and require that its verified predicate equals the
downloaded handoff before reading its fields.

```bash
set -euo pipefail
repo=stanimirivanov/edge-agent-ui
workflow="$repo/.github/workflows/release-image.yml"
# Set tag, revision and ref from the reviewed promotion inputs.
# ref has the form ghcr.io/stanimirivanov/edge-agent-ui@sha256:<digest>
cosign verify --certificate-identity "https://github.com/$workflow@refs/tags/$tag" \
  --certificate-oidc-issuer https://token.actions.githubusercontent.com "$ref"

gh attestation verify "oci://$ref" --repo "$repo" --signer-workflow "$workflow" \
  --source-ref "refs/tags/$tag" --source-digest "$revision" --deny-self-hosted-runners \
  --predicate-type "https://github.com/$repo/attestations/deployment-handoff/v1" \
  --bundle deployment-handoff.sigstore.json --format json |
  jq -e --slurpfile handoff deployment-handoff.json \
    'any(.[]; .verificationResult.statement.predicate == $handoff[0])'
```

The release also carries the image signature bundle, SLSA provenance bundle,
and CycloneDX SBOM with its bundle. The SBOM inventories packages detected in the
final container filesystem. The source lockfile records the frontend dependency
graph, including packages compiled into the browser bundle. Use GHCR credentials
with package read access if anonymous pulls are disabled.

## Runtime contract

Serve port 8080 as UID and GID 10001, with a read-only root filesystem, dropped
capabilities, and a writable `/tmp`. `GET /healthz` checks the static server.
The app uses route fallback and content-hashed assets. The image has no data
volumes, database migrations, or runtime credentials.

GitOps must route `/browser/` on the same HTTPS origin to Gateway's
session-enabled browser listener. Send other application paths to the UI
image and allow the ingress to handle TLS. Qualify rollout and rollback against
the [GitOps compatibility decision](https://github.com/stanimirivanov/edge-agent-gitops/blob/main/docs/decisions/0003-verify-rollout-and-rollback-compatibility.md).

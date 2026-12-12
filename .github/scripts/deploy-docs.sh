#!/usr/bin/env bash
# charlotte's `docs` deploy target: runs the Deploy docs workflow (docs.yml) on
# the release tag and waits for it. GitHub Pages deploys only from a workflow,
# so this is the command charlotte runs and waits on. Needs gh signed in (GH_TOKEN
# in Actions, with actions: write).
set -euo pipefail

: "${CHARLOTTE_TAG:?run through charlotte deploy, or set CHARLOTTE_TAG}"
newest() {
  gh run list --workflow docs.yml --event workflow_dispatch --limit 1 --json databaseId --jq '.[0].databaseId // ""'
}

BEFORE=$(newest)
gh workflow run docs.yml --ref main -f ref="$CHARLOTTE_TAG"
RUN=''
for _ in $(seq 1 30); do
  sleep 2
  RUN=$(newest)
  if [[ -n "$RUN" && "$RUN" != "$BEFORE" ]]; then break; fi
  RUN=''
done
if [[ -z "$RUN" ]]; then
  echo "The Deploy docs run didn't start" >&2
  exit 1
fi
gh run watch "$RUN" --exit-status

#!/usr/bin/env bash
# Cut a release: checks, version bump, tag, push, GitHub release.
# The pushed tag starts .github/workflows/release.yml, which publishes the
# Docker image to GHCR.
#
# Usage: scripts/release.sh patch|minor|major   (or pnpm release:patch …)
set -euo pipefail

bump="${1:-}"
case "$bump" in
  patch | minor | major) ;;
  *)
    echo "Usage: $0 patch|minor|major" >&2
    exit 1
    ;;
esac

cd "$(git rev-parse --show-toplevel)"

branch="$(git branch --show-current)"
if [[ "$branch" != "main" ]]; then
  echo "Release from main only (now on '$branch')." >&2
  exit 1
fi

if [[ -n "$(git status --porcelain)" ]]; then
  echo "The working tree has changes. Commit or stash them first." >&2
  exit 1
fi

git fetch --quiet origin main
if [[ "$(git rev-parse HEAD)" != "$(git rev-parse origin/main)" ]]; then
  echo "main is not the same as origin/main. Pull or push first." >&2
  exit 1
fi

echo "› Checks"
pnpm lint
pnpm format:check
pnpm typecheck
pnpm test

# npm only edits package.json here; no lockfile, no commit, no tag.
version="$(npm version "$bump" --no-git-tag-version)"
echo "› Releasing $version"

git add package.json
git commit --quiet -m "Release $version"
git tag -a "$version" -m "Release $version"
git push --quiet origin main
git push --quiet origin "$version"

if command -v gh > /dev/null; then
  gh release create "$version" --verify-tag --generate-notes --title "$version"
else
  echo "gh not found: tag pushed, but no GitHub release page was made."
fi

echo "✓ $version tagged. The image build runs in GitHub Actions (Release)."

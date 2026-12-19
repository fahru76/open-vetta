#!/usr/bin/env bash
set -euo pipefail

fork_sha=${1:?missing fork SHA}
upstream_sha=${2:?missing upstream SHA}
[[ $fork_sha =~ ^[a-f0-9]{40}$ && $upstream_sha =~ ^[a-f0-9]{40}$ ]]
[[ $(git rev-parse HEAD) == "$fork_sha" && -z $(git status --porcelain) ]]

# A retry for the same inputs must produce the same merge commit and release ref.
export GIT_AUTHOR_DATE GIT_COMMITTER_DATE
GIT_AUTHOR_DATE=$(git show -s --format=%cI "$fork_sha")
GIT_COMMITTER_DATE=$GIT_AUTHOR_DATE
export GIT_AUTHOR_NAME='github-actions[bot]' GIT_COMMITTER_NAME='github-actions[bot]'
export GIT_AUTHOR_EMAIL='41898282+github-actions[bot]@users.noreply.github.com'
export GIT_COMMITTER_EMAIL=$GIT_AUTHOR_EMAIL

if ! git -c commit.gpgSign=false -c rerere.enabled=false merge --no-edit --no-ff \
  -m "Merge upstream $upstream_sha for the fork Windows installer" "$upstream_sha"; then
  git diff --name-only --diff-filter=U
  git merge --abort || true
  echo '::error::Could not combine upstream main with the fork. The previous release was not changed.'
  exit 1
fi

#!/usr/bin/env bash
#
# Verify this personal fork's package identity, version scheme, exact tarball
# file set, and spec and plan paths. CI and release validation run this check;
# neither workflow publishes to npm.
#
# Usage: scripts/check-npm-package.sh
set -euo pipefail

cd "$(dirname "$0")/.."

fail() {
  echo "check-npm-package: $*" >&2
  exit 1
}

name=$(node -p "require('./package.json').name")
version=$(node -p "require('./package.json').version")
upstream=$(sed -nE 's/.*Original project: https:\/\/github.com\/obra\/superpowers, upstream release `v([0-9]+\.[0-9]+\.[0-9]+)`.*/\1/p' SOURCE.md)
[[ "$upstream" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]] ||
  fail "SOURCE.md must name exactly one pinned obra/superpowers release"

# Resolving an upstream sync's package.json conflict with upstream's side
# would retarget the squatted `superpowers` name on npm.
[ "$name" = "@yarikmix/omp-superpowers" ] ||
  fail "name is '$name', expected '@yarikmix/omp-superpowers'"
native_name=$(node -p "require('./.omp-plugin/plugin.json').name")
[ "$native_name" = "$name" ] ||
  fail "native manifest name '$native_name' differs from package name '$name'"
[ "$(node -p "require('./package.json').private === true && !('publishConfig' in require('./package.json'))")" = true ] ||
  fail "package must be private and omit publishConfig"
[ ! -e skills/receiving-code-review ] ||
  fail "receiving-code-review belongs only to @omp-utils/code-review"

# База версии берётся из происхождения форка, а не из манифеста чужого хоста.
if [[ ! "$version" =~ ^([0-9]+\.[0-9]+\.[0-9]+)-omp\.[1-9][0-9]*$ ]]; then
  fail "version '$version' is not <upstream version>-omp.<n>"
fi
base=${BASH_REMATCH[1]}
[ "$base" = "$upstream" ] ||
  fail "version base $base is not the synced upstream $upstream (SOURCE.md); after a sync the version is $upstream-omp.1"

# Проверяем и неотслеживаемые возвраты адаптеров, но не локальные игнорируемые файлы.
while IFS= read -r -d '' path; do
  [[ -e "$path" || -L "$path" ]] || continue
  [[ "$path" == skills/using-superpowers/references/omp-tools.md ]] && continue
  fail "foreign host distribution or tool map: $path"
done < <(git ls-files --cached --others --exclude-standard -z -- \
  .agents .antigravity-plugin .claude-plugin .codex-plugin .cursor-plugin \
  .devin-plugin .hermes-plugin .kimi-plugin .muse-plugin .opencode .pi/extensions \
  GEMINI.md gemini-extension.json index.js hooks assets .version-bump.json \
  scripts/bump-version.sh scripts/package-codex-plugin.sh \
  scripts/render-antigravity-logo.sh scripts/sync-to-codex-plugin.sh \
  tests/antigravity tests/claude-code tests/codex-plugin-sync tests/codex \
  tests/devin tests/explicit-skill-requests tests/hermes tests/hooks tests/kimi \
  tests/opencode tests/skill-size tests/version-bump \
  'skills/using-superpowers/references/*-tools.md' \
  skills/writing-skills/references/CLAUDE_MD_TESTING.md \
  skills/writing-skills/references/anthropic-best-practices.md)

# Удалённые, но ещё не закоммиченные файлы не входят в ожидаемый пакет.
runtime=(extensions/superpowers.ts)
while IFS= read -r -d '' path; do
  [[ -f "$path" ]] && runtime+=("$path")
done < <(
  git ls-files -z .omp-plugin agents skills
  # Единственный разрешённый новый файл при незакоммиченном переименовании.
  if ! git ls-files --error-unmatch skills/using-superpowers/references/omp-tools.md >/dev/null 2>&1; then
    printf '%s\0' skills/using-superpowers/references/omp-tools.md
  fi
)

# The tarball holds exactly what omp loads (the extension, skills, agents) plus
# the docs npm always ships: nothing missing, nothing extra.
expected=$(
  {
    printf '%s\n' "${runtime[@]}"
    printf '%s\n' CHANGELOG.md LICENSE README.md SOURCE.md package.json
  } | LC_ALL=C sort
)
# npm 11 prints `pack --json` as an array of results, npm 12 as an object keyed
# by package name.
actual=$(
  npm pack --dry-run --json 2>/dev/null |
    node -e '
      let s = "";
      process.stdin.on("data", (d) => { s += d; }).on("end", () => {
        const out = JSON.parse(s);
        const pkg = Array.isArray(out) ? out[0] : Object.values(out)[0];
        for (const f of pkg.files) console.log(f.path);
      });
    ' |
    LC_ALL=C sort
)
if [ "$expected" != "$actual" ]; then
  diff <(printf '%s\n' "$expected") <(printf '%s\n' "$actual") >&2 || true
  fail "tarball differs from the tracked runtime files ('<' missing, '>' unexpected)"
fi

# This fork saves specs to docs/specs/ and plans to docs/plans/; upstream uses
# docs/superpowers/. An upstream sync can bring the old path back in new or
# conflicting text, and agents follow whatever the shipped skills say.
# Проверяем существующие файлы; код выше 1 означает ошибку, а не отсутствие совпадений.
rc=0
stale=$(grep -n 'docs/superpowers' "${runtime[@]}") || rc=$?
case $rc in
  0)
    printf '%s\n' "$stale" >&2
    fail "shipped files name docs/superpowers; this fork saves to docs/specs/ and docs/plans/"
    ;;
  1) ;;
  *) fail "grep for docs/superpowers failed (exit $rc)" ;;
esac

echo "check-npm-package: $name@$version, $(printf '%s\n' "$actual" | wc -l | tr -d ' ') files"

#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
SCRIPT_UNDER_TEST="$REPO_ROOT/skills/systematic-debugging/find-polluter.sh"
TEST_ROOT="$(mktemp -d)"
trap 'rm -rf "$TEST_ROOT"' EXIT
FAILURES=0

check() {
  if "$@"; then
    echo "  [PASS] $*"
  else
    echo "  [FAIL] $*"
    FAILURES=$((FAILURES + 1))
  fi
}

# Настоящий npm запускает локальные Bash-тесты без установки зависимостей.
setup_project() {
  PROJECT="$TEST_ROOT/project"
  rm -rf "$PROJECT"
  mkdir -p "$PROJECT/src/nested"
  printf '%s\n' '{"private":true,"scripts":{"test":"bash runner.sh"}}' > "$PROJECT/package.json"
  printf '%s\n' '#!/usr/bin/env bash' 'printf "%s\n" "$1" >> invocations' 'bash "$1"' > "$PROJECT/runner.sh"
  printf 'exit 0\n' > "$PROJECT/src/top.test.sh"
  printf 'exit 0\n' > "$PROJECT/src/nested/clean.test.sh"
}

run_scan() {
  RC=0
  OUTPUT="$(cd "$PROJECT" && bash "$SCRIPT_UNDER_TEST" "${2:-pollution.marker}" "$1" 2>&1)" || RC=$?
  printf '%s\n' "$OUTPUT"
}

setup_project
run_scan 'src/**/*.test.sh'
check test "$RC" -eq 0
check test "$(wc -l < "$PROJECT/invocations" | tr -d ' ')" -eq 2

setup_project
run_scan './src/**/*.test.sh'
check test "$RC" -eq 0
check test "$(wc -l < "$PROJECT/invocations" | tr -d ' ')" -eq 2

setup_project
run_scan 'missing/**/*.test.sh'
check test "$RC" -eq 2
check test ! -e "$PROJECT/invocations"

setup_project
printf 'echo runner-failed >&2\nexit 7\n' > "$PROJECT/src/nested/clean.test.sh"
run_scan 'src/**/*.test.sh'
check test "$RC" -eq 2
check test "${OUTPUT#*runner-failed}" != "$OUTPUT"

setup_project
printf 'touch pollution.marker\nexit 7\n' > "$PROJECT/src/nested/clean.test.sh"
run_scan 'src/**/*.test.sh'
check test "$RC" -eq 1
check test -e "$PROJECT/pollution.marker"
check test "${OUTPUT#*FOUND POLLUTER}" != "$OUTPUT"

setup_project
printf 'touch pollution.marker\n' > "$PROJECT/src/nested/dirty test.test.sh"
run_scan 'src/**/*.test.sh'
check test "$RC" -eq 1
check test "${OUTPUT#*./src/nested/dirty test.test.sh}" != "$OUTPUT"
check test -e "$PROJECT/pollution.marker"

# Каждый **/ независимо допускает ноль уровней; соседний глубокий тест чистый.
for polluter in \
  'src/unit/bad test.test.sh' \
  'src/feature/unit/bad test.test.sh' \
  'src/unit/nested/bad test.test.sh' \
  'src/feature/unit/nested/bad test.test.sh'; do
  setup_project
  mkdir -p "$PROJECT/src/feature/unit/deep" "$PROJECT/$(dirname "$polluter")"
  printf 'exit 0\n' > "$PROJECT/src/feature/unit/deep/ok.test.sh"
  printf 'exit 0\n' > "$PROJECT/$polluter"
  run_scan 'src/**/unit/**/*.test.sh'
  check test "$RC" -eq 0
  check test "$(wc -l < "$PROJECT/invocations" | tr -d ' ')" -eq 2
  printf 'touch pollution.marker\n' > "$PROJECT/$polluter"
  run_scan 'src/**/unit/**/*.test.sh'
  check test "$RC" -eq 1
  check test -e "$PROJECT/pollution.marker"
  check test "${OUTPUT#*./$polluter}" != "$OUTPUT"
done

# Много сегментов не должно порождать экспоненциальное число вариантов.
setup_project
pattern=src/
for ((segment=0; segment<24; segment++)); do
  pattern="${pattern}**/"
done
run_scan "${pattern}*.test.sh"
check test "$RC" -eq 0
check test "$(wc -l < "$PROJECT/invocations" | tr -d ' ')" -eq 2

# Уже существующий файл, каталог .git и битая ссылка остаются нетронутыми.
for kind in file git symlink; do
  setup_project
  marker=pollution.marker
  case "$kind" in
    file) printf 'keep me\n' > "$PROJECT/$marker" ;;
    git) marker=.git; mkdir "$PROJECT/$marker"; printf 'keep me\n' > "$PROJECT/$marker/keep" ;;
    symlink) ln -s missing-target "$PROJECT/$marker" ;;
  esac
  run_scan 'src/**/*.test.sh' "$marker"
  check test "$RC" -eq 2
  check test ! -e "$PROJECT/invocations"
  case "$kind" in
    file) check test "$(cat "$PROJECT/$marker")" = 'keep me' ;;
    git) check test "$(cat "$PROJECT/$marker/keep")" = 'keep me' ;;
    symlink) check test "$(readlink "$PROJECT/$marker")" = missing-target ;;
  esac
done

setup_project
rm "$PROJECT/package.json"
run_scan 'src/**/*.test.sh'
check test "$RC" -eq 2

if [ "$FAILURES" -ne 0 ]; then
  echo "$FAILURES test(s) failed"
  exit 1
fi
echo 'All scan tests passed'

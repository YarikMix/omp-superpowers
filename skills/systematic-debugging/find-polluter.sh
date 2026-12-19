#!/usr/bin/env bash
# Поиск теста, создающего отсутствующий файл или каталог, из корня проекта.
# Запуск: bash /absolute/path/find-polluter.sh <absent_path> <test_pattern>
# Пример: bash /absolute/path/find-polluter.sh 'tmp/pollution.marker' 'src/**/*.test.ts'
set -euo pipefail

if [ $# -ne 2 ]; then
  echo "Usage: bash $0 <absent_path> <test_pattern>" >&2
  exit 2
fi

POLLUTION_CHECK=$1
TEST_PATTERN=${2#./}
exists() { [ -e "$POLLUTION_CHECK" ] || [ -L "$POLLUTION_CHECK" ]; }
if exists; then
  echo "Pollution path already exists; left untouched: $POLLUTION_CHECK" >&2
  exit 2
fi

# Храним достижимые границы пути, а не 2^N вариантов раскрытия **/.
matches_pattern() {
  local file=${1#./} pattern=$TEST_PATTERN chunk prefix suffix start end
  local -a offsets=(0) next=()
  while [[ "$pattern" == *'**/'* ]]; do
    chunk=${pattern%%'**/'*}
    pattern=${pattern#*'**/'}
    next=()
    for ((end=0; end<=${#file}; end++)); do
      for start in "${offsets[@]}"; do
        [ "$start" -le "$end" ] || continue
        prefix=${file:start:end-start}
        if [[ "$prefix" == $chunk || "$prefix" == $chunk*/ ]]; then
          next+=("$end")
          break
        fi
      done
    done
    [ "${#next[@]}" -ne 0 ] || return 1
    offsets=("${next[@]}")
  done
  for start in "${offsets[@]}"; do
    suffix=${file:start}
    [[ "$suffix" == $pattern ]] && return 0
  done
  return 1
}

# NUL сохраняет пробелы и переводы строк; файл позволяет проверить код find.
LIST=$(mktemp) || exit 2
trap 'rm -f "$LIST"' EXIT
# Широкий фильтр сокращает список; точное сопоставление выполняется ниже.
DISCOVERY_PATTERN=${TEST_PATTERN//\*\*\//\*}
if ! find . -type f -path "./$DISCOVERY_PATTERN" -print0 > "$LIST"; then
  echo 'Test discovery failed' >&2
  exit 2
fi
TEST_FILES=()
while IFS= read -r -d '' TEST_FILE; do
  if matches_pattern "$TEST_FILE"; then
    TEST_FILES+=("$TEST_FILE")
  fi
done < "$LIST"
TOTAL=${#TEST_FILES[@]}
echo "Found $TOTAL test files"
if [ "$TOTAL" -eq 0 ]; then
  echo 'No tests matched; scan inconclusive' >&2
  exit 2
fi

COUNT=0
for TEST_FILE in "${TEST_FILES[@]}"; do
  if exists; then
    echo "Pollution path appeared before test; scan inconclusive: $POLLUTION_CHECK" >&2
    exit 2
  fi
  COUNT=$((COUNT + 1))
  echo "[$COUNT/$TOTAL] Testing: $TEST_FILE"
  rc=0
  npm test "$TEST_FILE" || rc=$?
  # Созданный след важнее кода теста; его нельзя удалять ради нового запуска.
  if exists; then
    echo 'FOUND POLLUTER!'
    printf '   Test: %s\n   Created: %s\n' "$TEST_FILE" "$POLLUTION_CHECK"
    exit 1
  fi
  if [ "$rc" -ne 0 ]; then
    echo "Test runner exited $rc without pollution; scan inconclusive: $TEST_FILE" >&2
    exit 2
  fi
done

echo 'No polluter found - all tests clean!'
exit 0

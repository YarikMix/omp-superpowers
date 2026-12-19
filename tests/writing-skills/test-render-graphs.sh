#!/usr/bin/env bash
set -u

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
SCRIPT_UNDER_TEST="$REPO_ROOT/skills/writing-skills/render-graphs.js"
# Шим менеджера версий не находит Node при пустом PATH в проверке отсутствия dot.
NODE_BIN="$(node -p 'process.execPath')"

PASSES=0
FAILURES=0
TEST_ROOT="$(mktemp -d)"

cleanup() {
  rm -rf "$TEST_ROOT"
}
trap cleanup EXIT

pass() {
  echo "  [PASS] $1"
  PASSES=$((PASSES + 1))
}

fail() {
  echo "  [FAIL] $1"
  FAILURES=$((FAILURES + 1))
}

assert_contains() {
  local haystack="$1"
  local needle="$2"
  local description="$3"

  if printf '%s' "$haystack" | grep -Fq -- "$needle"; then
    pass "$description"
  else
    fail "$description"
    echo "    expected to find: $needle"
  fi
}

assert_not_contains() {
  local haystack="$1"
  local needle="$2"
  local description="$3"

  if printf '%s' "$haystack" | grep -Fq -- "$needle"; then
    fail "$description"
    echo "    did not expect to find: $needle"
  else
    pass "$description"
  fi
}

fixture="$TEST_ROOT/fixture-skill"
mkdir -p "$fixture" "$TEST_ROOT/empty-path"
cat >"$fixture/SKILL.md" <<'EOF'
---
name: fixture-skill
---

# Fixture Skill

```dot
digraph fixture_graph {
  start -> end;
}
```
EOF

echo "Writing-skills render-graphs tests"

missing_dot_output="$(PATH="$TEST_ROOT/empty-path" "$NODE_BIN" "$SCRIPT_UNDER_TEST" "$fixture" 2>&1)"
missing_dot_status=$?

if [[ "$missing_dot_status" -ne 0 ]]; then
  pass "missing Graphviz exits non-zero"
else
  fail "missing Graphviz exits non-zero"
fi
assert_contains "$missing_dot_output" "Error: graphviz (dot) not found." "missing Graphviz reports install guidance"
assert_not_contains "$missing_dot_output" "ReferenceError: require is not defined" "script runs as an ES module"

# Без системного dot проверяем протокол процесса; реальный рендер доступен через PATH.
mkdir -p "$TEST_ROOT/selective-dot"
cat >"$TEST_ROOT/selective-dot/dot" <<'EOF'
#!/usr/bin/env bash
if [[ "${1:-}" == "-V" ]]; then
  exit 0
fi
input="$(cat)"
if [[ "$input" == *"-> ;"* ]]; then
  echo "syntax error" >&2
  exit 1
fi
if [[ "${1:-}" == "-Tcanon" ]]; then
  printf '%s\n' "$input"
else
  printf '<svg xmlns="http://www.w3.org/2000/svg"><g/></svg>\n'
fi
EOF
chmod +x "$TEST_ROOT/selective-dot/dot"
render_path="$PATH"
if ! command -v dot >/dev/null 2>&1; then
  render_path="$TEST_ROOT/selective-dot:$PATH"
fi

render_output="$(PATH="$render_path" "$NODE_BIN" "$SCRIPT_UNDER_TEST" "$fixture" 2>&1)"
render_status=$?

if [[ "$render_status" -eq 0 ]]; then
  pass "fixture diagram renders"
else
  fail "fixture diagram renders"
  printf '%s\n' "$render_output"
fi

assert_contains "$render_output" "Found 1 diagram(s)" "reports discovered diagram"
assert_contains "$render_output" "Rendered: fixture_graph.svg" "reports rendered SVG"

if [[ -f "$fixture/diagrams/fixture_graph.svg" ]]; then
  pass "writes SVG output"
else
  fail "writes SVG output"
fi

if [[ -f "$fixture/diagrams/fixture_graph.svg" ]] && grep -Fq "<svg" "$fixture/diagrams/fixture_graph.svg"; then
  pass "SVG output has SVG markup"
else
  fail "SVG output has SVG markup"
fi

crlf_fixture="$TEST_ROOT/crlf-skill"
mkdir -p "$crlf_fixture"
printf '```dot\r\ndigraph crlf_graph {\r\n  start -> end;\r\n}\r\n```\r\n' >"$crlf_fixture/SKILL.md"
crlf_output="$(PATH="$render_path" "$NODE_BIN" "$SCRIPT_UNDER_TEST" "$crlf_fixture" 2>&1)"
crlf_status=$?
if [[ "$crlf_status" -eq 0 && -f "$crlf_fixture/diagrams/crlf_graph.svg" ]]; then
  pass "CRLF diagram renders successfully"
else
  fail "CRLF diagram renders successfully"
fi
assert_contains "$crlf_output" "Found 1 diagram(s)" "CRLF diagram is discovered"

broken_fixture="$TEST_ROOT/broken-skill"
mkdir -p "$broken_fixture"
printf '```dot\ndigraph broken { -> ; }\n```\n' >"$broken_fixture/SKILL.md"
for mode in normal combine; do
  if [[ "$mode" == combine ]]; then
    broken_output="$(PATH="$render_path" "$NODE_BIN" "$SCRIPT_UNDER_TEST" "$broken_fixture" --combine 2>&1)"
  else
    broken_output="$(PATH="$render_path" "$NODE_BIN" "$SCRIPT_UNDER_TEST" "$broken_fixture" 2>&1)"
  fi
  broken_status=$?
  if [[ "$broken_status" -ne 0 ]]; then
    pass "broken DOT fails in $mode mode"
  else
    fail "broken DOT fails in $mode mode"
  fi
done

truncated_fixture="$TEST_ROOT/truncated-skill"
mkdir -p "$truncated_fixture"
printf '```dot\ndigraph broken { a -> b;\n```\n' > "$truncated_fixture/SKILL.md"
truncated_output="$(PATH="$render_path" "$NODE_BIN" "$SCRIPT_UNDER_TEST" "$truncated_fixture" --combine 2>&1)"
truncated_status=$?
if [[ "$truncated_status" -ne 0 && ! -e "$truncated_fixture/diagrams/truncated_skill_combined.svg" ]]; then
  pass "truncated combined DOT fails without writing SVG"
else
  fail "truncated combined DOT fails without writing SVG"
fi
assert_not_contains "$truncated_output" "Rendered:" "truncated combined DOT never reports success"
assert_not_contains "$truncated_output" "at extractGraphBody" "truncated combined DOT reports controlled failure"

valid_combine_fixture="$TEST_ROOT/valid-combine"
mkdir -p "$valid_combine_fixture"
cat > "$valid_combine_fixture/SKILL.md" <<'EOF'
```dot
digraph empty {}
```
```dot
strict digraph "quoted-name" { a [label="brace }"]; a -> b; }
```
```dot
digraph { subgraph cluster_inner { c -> d; } }
```
EOF
valid_combine_output="$(PATH="$render_path" "$NODE_BIN" "$SCRIPT_UNDER_TEST" "$valid_combine_fixture" --combine 2>&1)"
valid_combine_status=$?
if [[ "$valid_combine_status" -eq 0 && -s "$valid_combine_fixture/diagrams/valid_combine_combined.svg" ]] &&
  grep -q 'c -> d' "$valid_combine_fixture/diagrams/valid_combine_combined.dot"; then
  pass "combine preserves empty, quoted, strict, unnamed and nested valid diagrams"
else
  fail "combine preserves empty, quoted, strict, unnamed and nested valid diagrams"
  printf '%s\n' "$valid_combine_output"
fi

combined_output="$(PATH="$render_path" "$NODE_BIN" "$SCRIPT_UNDER_TEST" "$fixture" --combine 2>&1)"
combined_status=$?
if [[ "$combined_status" -eq 0 && -s "$fixture/diagrams/fixture_skill_combined.svg" ]]; then
  pass "valid DOT still renders in combine mode"
else
  fail "valid DOT still renders in combine mode"
fi

mixed_fixture="$TEST_ROOT/mixed-skill"
mkdir -p "$mixed_fixture"
cat >"$mixed_fixture/SKILL.md" <<'EOF'
```dot
digraph bad_graph { -> ; }
```
```dot
digraph good_graph { a -> b; }
```
EOF
mixed_output="$(PATH="$render_path" "$NODE_BIN" "$SCRIPT_UNDER_TEST" "$mixed_fixture" 2>&1)"
mixed_status=$?
if [[ "$mixed_status" -ne 0 ]]; then
  pass "mixed DOT exits non-zero"
else
  fail "mixed DOT exits non-zero"
fi
assert_contains "$mixed_output" "Failed: bad_graph" "mixed DOT reports failed block"
assert_contains "$mixed_output" "Rendered: good_graph.svg" "mixed DOT continues rendering"
if [[ -f "$mixed_fixture/diagrams/good_graph.svg" ]] &&
  grep -Fq '<svg' "$mixed_fixture/diagrams/good_graph.svg" &&
  [[ ! -e "$mixed_fixture/diagrams/bad_graph.svg" ]]; then
  pass "mixed DOT writes only the valid SVG"
else
  fail "mixed DOT writes only the valid SVG"
fi

echo
echo "Results: $PASSES passed, $FAILURES failed"

if [[ "$FAILURES" -gt 0 ]]; then
  exit 1
fi

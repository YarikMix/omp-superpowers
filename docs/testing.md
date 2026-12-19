# Testing Superpowers

This fork supports OMP only. Plugin checks run locally without live model sessions; skill behavior is validated separately by the controller on OMP.

## Plugin checks

Run the checks covering your change from the repository root. CI uses Node 24 and runs:

```bash
bash scripts/check-npm-package.sh
node --test tests/omp/test-omp-extension.mjs
bash tests/omp/test-sdd-workspace.sh
bash tests/omp/test-executing-plans-scripts.sh
bash tests/systematic-debugging/test-find-polluter.sh
bash tests/omp/test-worktree-path-policy.sh
bash tests/diagnosing-superpowers/test-skill-structure.sh
node tests/brainstorm-server/branding.test.js
```

- The package check validates the personal identity, native manifest, receiving-skill exclusion, `<upstream version>-omp.<n>` format and pinned obra release in `SOURCE.md`. It compares the exact dry-run tarball with existing tracked runtime files, tolerating pending deletions, and rejects foreign-host distributions, tool maps and obsolete spec paths. Release validation runs the same check without publishing.
- `tests/omp/` loads the entry declared in `package.json#omp.extensions` and covers extension lifecycle, role contracts, portable SDD workspace and execution helpers, and native worktree ownership policy.
- `tests/systematic-debugging/test-find-polluter.sh` runs real npm against disposable local Bash tests, without dependency installation: nested and spaced filenames, zero matches, failed runner with/without a marker, missing package, and preexisting file, `.git` directory or dangling symlink. Status 0 requires completed passing tests without pollution; 1 identifies a creator even on test failure; 2 is inconclusive. Existing markers are preserved and stop execution. Execution-helper tests also copy both helper trees, strip executable bits and run both entry points through Bash.
- `tests/diagnosing-superpowers/test-skill-structure.sh` checks the diagnostic skill's structure and privacy rules.
- `tests/brainstorm-server/` contains visual companion tests. The standalone branding check uses plain Node and verifies real authenticated HTML, local branding across telemetry flags, and the missing-package version fallback without new dependencies. Run other focused server checks when changing the behavior they cover.

To test package rejection, use a disposable isolated repository containing the current tracked, existing files. Run the package check once unchanged, then separately change the version to a malformed value or a different upstream base, restore it, and add a foreign adapter or tool map. Each negative case must exit nonzero for the intended reason. Never alter the shared checkout or force-stage ignored files for these checks.

## Skill behavior

A skill change requires independent before/after pressure scenarios on OMP, not just structural checks. The controller owns these trials; implementation workers do not dispatch subagents. Use at least five samples per variant, fix the scoring rule before running, keep inputs and model settings comparable, and manually read flagged results. Preserve approval, recovery and independent-review gates.

Use separate disposable OMP profiles and package roots for released and candidate installations. Create minimal settings explicitly; never copy user configuration, credentials, authentication stores or OAuth sessions. Live trials may use a dedicated provider-supported test credential through its documented environment mechanism. Keep inputs, model settings and cached skill descriptions comparable, interleave arms, and never exercise destructive scenarios on user copies. Keep transcripts and run evidence local and ignored. Public CI does not run live model trials; the ignored `evals/` directory remains available for local experiments.

## OMP 19.8.4 loading and delivery

Install the chosen SHA with `omp plugin install github:YarikMix/omp-superpowers#<sha>`, then enter **`/reload` in the current OMP 19.8.4 interactive session**. It reloads plugins (extensions/skills) and task agents, clears discovery caches and rerenders the prompt for the next model request. `/reload` does not install a revision. Upgrading the pinned personal plugin does not require uninstalling it; leave unrelated plugins intact. Restart only as a fallback if reloading cannot complete. Inspect the native catalogs without a model call:

```bash
omp render-system --tool task
omp skill list --json
```

Verify the five SDD seats and fourteen package skills, excluding a receiving alias.
Separately intercept provider-bound requests in both isolated installs: check full
bootstrap delivery for an ordinary request and a request quoting its marker.
Loading/catalog checks do not prove live model compliance.

Observed isolated 19.8.4 delivery: full bootstrap **1/1** ordinary request;
quoted-marker delivery **0→1**. Independent ownership trials: force after
refusal **5/5→0/5** and deletion of a preexisting clean worktree **1/5→0/5**.
Five initial reference trials suggested `grep -n` without shell and omitted
native discovery commands. These are bounded observations, not broader success
rates. The controller owns post-fix independent GREEN trials and runtime smoke;
do not infer their results from script checks.

# Testing Superpowers

This fork supports OMP only. Plugin checks run locally without live model sessions; skill behavior is validated separately by the controller on OMP.

## Plugin checks

Run the checks covering your change from the repository root. CI uses Node 24 and runs:

```bash
bash scripts/check-npm-package.sh
node --test tests/omp/test-omp-extension.mjs
bash tests/shell-lint/test-lint-shell.sh
bash tests/writing-skills/test-render-graphs.sh
bash tests/omp/test-sdd-workspace.sh
bash tests/omp/test-executing-plans-scripts.sh
bash tests/systematic-debugging/test-find-polluter.sh
bash tests/omp/test-worktree-path-policy.sh
bash tests/diagnosing-superpowers/test-skill-structure.sh
node tests/brainstorm-server/branding.test.js
```

- The package check validates the personal identity, native manifest, receiving-skill exclusion, `<upstream version>-omp.<n>` format and pinned obra release in `SOURCE.md`. It compares the exact dry-run tarball with existing tracked runtime files, tolerating pending deletions, and rejects foreign-host distributions, tool maps and obsolete spec paths. Release validation runs the same check without publishing.
- `tests/omp/` loads the entry declared in `package.json#omp.extensions` and covers extension lifecycle, role contracts, portable SDD workspace and execution helpers, and native worktree ownership policy. A deterministic clock checks stable bootstrap stamps, reset after new-session/compaction events and factory isolation, alongside quoted markers, duplicate handling and worker exclusion. This is not a prompt-cache benchmark.
- Shell lint tests cover complete `--help`/`-h` output, extended headers and changed/extensionless script selection. Authoring-helper tests cover missing Graphviz, CRLF, failed normal/combined diagrams and mixed success/failure. They use isolated process fixtures without requiring a global Graphviz installation; when `dot` is on PATH the rendering cases use it. To check real rendering, add a local Graphviz binary to PATH before running the focused graph test.
- `tests/systematic-debugging/test-find-polluter.sh` runs real npm against disposable local Bash tests, without dependency installation: nested and spaced filenames, zero matches, failed runner with/without a marker, missing package, and preexisting file, `.git` directory or dangling symlink. Status 0 requires completed passing tests without pollution; 1 identifies a creator even on test failure; 2 is inconclusive. Existing markers are preserved and stop execution. Execution-helper tests also copy both helper trees, strip executable bits and run both entry points through Bash.
- `tests/diagnosing-superpowers/test-skill-structure.sh` checks the diagnostic skill's structure and privacy rules.
- `tests/brainstorm-server/` contains visual companion tests. The standalone branding check uses plain Node and verifies real authenticated HTML, local branding across telemetry flags, and the missing-package version fallback without new dependencies. Run other focused server checks when changing the behavior they cover.

To test package rejection, use a disposable isolated repository containing the current tracked, existing files. Run the package check once unchanged, then separately change the version to a malformed value or a different upstream base, restore it, and add a foreign adapter or tool map. Each negative case must exit nonzero for the intended reason. Never alter the shared checkout or force-stage ignored files for these checks.

## Skill behavior

Use the [writing-skills procedure](../skills/writing-skills/SKILL.md#verification) on the intended revision. Report the scenario, expected decision, actual action and any gaps. A representative scenario can cover several related edits. Formatting or spelling alone needs no model run. Keep the relevant automated checks, CI, approvals, recovery and independent reviews.

The current OMP profile is enough for routine checks. Verify that the agent actually reads the changed instructions, not an older installed copy. The SDD controller owns behavioral checks; workers do not spawn trial agents. Public CI does not run live model trials.

### Optional regression investigation

If a previously working behavior breaks and a comparison would clarify the cause, replay the failing case against known-good and candidate instructions with comparable inputs and model settings. Use separate disposable profiles only when useful for separating installation state. There is no sample quota. Keep evidence local and ignored; never copy credentials, user configuration, auth stores or OAuth sessions. Never exercise destructive scenarios on user workspaces.

## OMP 19.8.6 loading and delivery

Install the chosen SHA with `omp plugin install github:YarikMix/omp-superpowers#<sha>`, then enter **`/reload` in the current OMP 19.8.6 interactive session**. It reloads plugins (extensions/skills) and task agents, clears discovery caches and rerenders the prompt for the next model request. `/reload` does not install a revision. Upgrading the pinned personal plugin does not require uninstalling it; leave unrelated plugins intact. Restart only as a fallback if reloading cannot complete. Inspect the native catalogs without a model call:

```bash
omp render-system --tool task
omp skill list --json
```

After **each OMP upgrade**, check the running `omp --version` and verify:

- The catalogs list five SDD seats and fourteen package skills, without a receiving alias. Check the installed bootstrap on repeated main requests, including a quoted marker, before and after compaction and a new session; confirm stable timestamps between resets and no bootstrap in worker requests. Inspect delivery before transmission without saving sensitive payloads. Catalog checks alone do not prove delivery or cache savings.
- Exercise the affected workflow on the new runtime. Keep the [Ponytail contract](../README.md#ponytail-and-acceptance) under test on upgrades and when changing the integration: verify the separate plugin and expected skills are available, implementers can use `ponytail`, and task and final reviewers preload `ponytail-review` when available. In a scenario asking to save effort, check that approvals, required tests, role-specific output and independent review survive. Do not change the user's mode to run a check.
- In a disposable workspace, use a fresh controller with `--thinking medium` and the five named roles. Check the extension snapshot on a real OMP reference read, then compare the role selectors, OMP's settled levels and, where available, only the outbound effort field. Do not save request bodies. With the parent cap active and compatible models, high and max seats drop to medium; a low seat stays low. A max parent should leave the shipped ladder intact. Verify that only the final downgrade prompts a warning and that missing result evidence stays unknown.
- Test both executors with a `high` parent and a compatible `max` final reviewer. On two builds reporting 19.8.6, check the actual `cfg://task/capEffortAtParent` read: live `false` means expect `max` without warning, while an explicit unknown-setting error for this key means expect `high` and warn once. Refresh before final dispatch: a new `true` must override an earlier `false`. Denied reads or malformed data leave the cap unknown; a later native `high` still warrants one warning. Do not change the user's settings to run these scenarios.
- Report runtime observations separately from automated tests and static role definitions. A missing capability is a gap, not a pass.

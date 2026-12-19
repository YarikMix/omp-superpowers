# Testing Superpowers

This fork supports OMP only. Plugin checks run locally without live model sessions; skill behavior is validated separately by the controller on OMP.

## Plugin checks

Run the checks covering your change from the repository root. CI uses Node 24 and runs:

```bash
bash scripts/check-npm-package.sh
node --test tests/omp/test-omp-extension.mjs
bash tests/omp/test-sdd-workspace.sh
bash tests/omp/test-executing-plans-scripts.sh
bash tests/omp/test-worktree-path-policy.sh
bash tests/diagnosing-superpowers/test-skill-structure.sh
node tests/brainstorm-server/branding.test.js
```

- The package check validates the personal identity, native manifest, receiving-skill exclusion, `<upstream version>-omp.<n>` format and pinned obra release in `SOURCE.md`. It compares the exact dry-run tarball with existing tracked runtime files, tolerating pending deletions, and rejects foreign-host distributions, tool maps and obsolete spec paths. Release validation runs the same check without publishing.
- `tests/omp/` loads the entry declared in `package.json#omp.extensions` and covers extension lifecycle, role contracts, portable SDD workspace and execution helpers, and native worktree ownership policy.
- `tests/diagnosing-superpowers/test-skill-structure.sh` checks the diagnostic skill's structure and privacy rules.
- `tests/brainstorm-server/` contains visual companion tests. The standalone branding check uses plain Node and verifies real authenticated HTML, local branding across telemetry flags, and the missing-package version fallback without new dependencies. Run other focused server checks when changing the behavior they cover.

To test package rejection, use a disposable isolated repository containing the current tracked, existing files. Run the package check once unchanged, then separately change the version to a malformed value or a different upstream base, restore it, and add a foreign adapter or tool map. Each negative case must exit nonzero for the intended reason. Never alter the shared checkout or force-stage ignored files for these checks.

## Skill behavior

A skill change requires independent before/after pressure scenarios on OMP, not just structural checks. The controller owns these trials; implementation workers do not dispatch subagents. Use at least five samples per variant, fix the scoring rule before running, keep inputs and model settings comparable, and manually read flagged results. Preserve approval, recovery and independent-review gates.

Keep profiles, credentials, transcripts and run evidence local and ignored; do not publish private data or copy authentication stores. Public CI does not run live model trials. See the README's skill-change guidance for isolated OMP profiles and credential precautions. The ignored `evals/` directory remains reserved for local experiments; no external-platform harness is bundled or required.

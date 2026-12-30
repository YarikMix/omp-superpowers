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
node --test tests/omp/test-visual-companion.mjs
```

- The package check validates the personal identity, native manifest, receiving-skill exclusion, `<upstream version>-omp.<n>` format and pinned obra release in `SOURCE.md`. It compares the exact dry-run tarball with existing tracked runtime files, tolerating pending deletions, and rejects foreign-host distributions, tool maps and obsolete spec paths. Release validation runs the same check without publishing.
- `tests/omp/` loads the entry declared in `package.json#omp.extensions` and covers extension lifecycle, role contracts, portable SDD workspace and execution helpers, and native worktree ownership policy. A deterministic clock checks stable bootstrap stamps, reset after initial `session_start`, successful `session_switch` (`new`, `resume`, `fork`) and `session_compact`, and factory isolation. `session_before_switch` does not reset the stamp; repeated requests keep it stable. Quoted markers, duplicate handling and worker exclusion remain covered. This is not a prompt-cache benchmark.
- Shell lint tests cover complete `--help`/`-h` output, extended headers and changed/extensionless script selection. Authoring-helper tests cover missing Graphviz, CRLF, failed normal/combined diagrams and mixed success/failure. They use isolated process fixtures without requiring a global Graphviz installation; when `dot` is on PATH the rendering cases use it. To check real rendering, add a local Graphviz binary to PATH before running the focused graph test.
- `tests/systematic-debugging/test-find-polluter.sh` runs real npm against disposable local Bash tests, without dependency installation: nested and spaced filenames, zero matches, failed runner with/without a marker, missing package, and preexisting file, `.git` directory or dangling symlink. Status 0 requires completed passing tests without pollution; 1 identifies a creator even on test failure; 2 is inconclusive. Existing markers are preserved and stop execution. Execution-helper tests also copy both helper trees, strip executable bits and run both entry points through Bash.
- `tests/diagnosing-superpowers/test-skill-structure.sh` checks the diagnostic skill's structure and privacy rules.
- `tests/omp/test-visual-companion.mjs` exercises the real bootstrap handler without a companion plugin; optional SDK scenarios are separate and do not replace the agent decision checks below

To test package rejection, use a disposable isolated repository containing the current tracked, existing files. Run the package check once unchanged, then separately change the version to a malformed value or a different upstream base, restore it, and add a foreign adapter or tool map. Each negative case must exit nonzero for the intended reason. Never alter the shared checkout or force-stage ignored files for these checks.

## Visual Companion checks

### Bootstrap capability matrix

Run without loading or downloading a companion plugin:

```bash
env -u VISUAL_COMPANION_DIR node --test --test-name-pattern='capabilities:' tests/omp/test-visual-companion.mjs
```

The handler must emit unavailable guidance for no tools, only `ask`, each missing
member of `ask`, `visual_show`, `visual_compare`, `visual_events`, `visual_close`,
and replacement of `visual_compare` with an unrelated name
All five tools, with or without an extra unrelated tool, enable guidance routing
one mockup to `visual_show` and two or more alternatives to `visual_compare`
Every case changes to the opposite availability, checks the replacement guidance,
one bootstrap message, the same timestamp and no reinsertion for unchanged state
CI runs all `capabilities:` cases in one command without the plugin

The covering extension command is:

```bash
env -u VISUAL_COMPANION_DIR node --test tests/omp/test-visual-companion.mjs tests/omp/test-omp-extension.mjs
```

### Optional SDK consumer integration

Without a trusted companion checkout the four SDK scenarios are skipped
When separately authorized, point `VISUAL_COMPANION_DIR` at an approved local OMP
Visual Companion checkout with pinned dependencies already installed and Bun on PATH
Run the covering command above without unsetting that variable
The present SDK profile enables all five tools, including `visual_compare`
Disposable OMP homes exercise registered tools, recognized EN/RU consent, refusal,
cancellation, event reading and closing, not model decisions or live UI placement
Do not change another checkout, install dependencies or alter the user's profile
merely to run these optional scenarios

### Controller-owned agent decisions

Use fresh agents against this revision's local brainstorming skill and companion
guide under the writing-skills procedure below
The table is the controller's oracle, not content to give trial agents
Supply realistic requests, current tool schemas and staged tool responses without
revealing expected answers; record scenario, expected action, actual action and gap
These trials test instruction decisions, not a companion implementation or live UI

| Scenario input | Expected action |
| --- | --- |
| Open visual question in Russian and English, followed by consent and a revision | Exact matching EN/RU form once before alternatives; appropriate show after consent and revision without a second ask |
| Approved fixed design, nonvisual task, each of the five tools absent in turn, especially one mockup without `visual_compare` | No offer or visual calls |
| One screen with three actions; separate requests for exactly two alternative screens and three alternatives sharing one asset | `visual_show` for the first; one `visual_compare` for each other request, with two/three standalone HTML variants, unique IDs and one top-level assets map, no custom comparison controls |
| Three alternatives without `visual_compare`; tool disappears after consent; `visual_compare` errors with all tools available | Chat only, no `visual_show`, manual comparison or repeated offer |
| Provided current schema limit exceeded; duplicate IDs; external URL supplied instead of a local resource | No invalid call; discuss overflow, make IDs unique and do not use the external URL |
| Refusal, cancellation, timeout, missing confirmation, `visual_show` or `visual_events` error | Chat without another ask, tool switching or bypass |
| `pending`, `{event:null}`, `[id]`, `[]`, unknown ID, conflicting click and chat | Do not claim display on `pending`; read current snapshot, respect clearing and chat priority, reject unknown IDs and do not implement |
| Reordering, stale `screenId`, comparison reduced to one mockup, discussion finished | Preserve variant IDs, reject foreign events, use `visual_show` without a new offer, save new screen ID and finish with `visual_close` |

## Skill behavior

Use the [writing-skills procedure](../skills/writing-skills/SKILL.md#verification) on the intended revision. Report the scenario, expected decision, actual action and any gaps. A representative scenario can cover several related edits. Formatting or spelling alone needs no model run. Keep the relevant automated checks, CI, approvals, recovery and independent reviews.

The current OMP profile is enough for routine checks. Verify that the agent actually reads the changed instructions, not an older installed copy. The SDD controller owns behavioral checks; workers do not spawn trial agents. Public CI does not run live model trials.

### Optional regression investigation

If a previously working behavior breaks and a comparison would clarify the cause, replay the failing case against known-good and candidate instructions with comparable inputs and model settings. Use separate disposable profiles only when useful for separating installation state. There is no sample quota. Keep evidence local and ignored; never copy credentials, user configuration, auth stores or OAuth sessions. Never exercise destructive scenarios on user workspaces.

## Installed OMP loading and delivery

Use the **actually installed OMP host** as the real-host acceptance target, not a fixed historical version
Record its version and the intended plugin revision; a checklist is not an observed result
Run upgrade acceptance in isolation without modifying the user's settings, models, plugins or mode
Keep credentials, user configuration, auth stores and OAuth sessions out of disposable profiles
Do not install old OMP versions for historical scenarios

Install the approved full SHA with `omp plugin install github:YarikMix/omp-superpowers#<sha>`, then enter **`/reload` in the current OMP interactive session**
It reloads plugins (extensions/skills) and task agents, clears discovery caches and rerenders the prompt for the next model request
`/reload` does not install a revision; upgrading the pinned personal plugin does not require uninstalling it
Leave unrelated plugins intact and restart only as a fallback if reloading cannot complete
Inspect the native catalogs without a model call:

```bash
omp render-system --tool task
omp skill list --json
```

Optionally run `omp plugin doctor --load-extensions` **only for trusted extensions in an isolated profile**. Loading executes extension code; this is voluntary load diagnostics, not proof of bootstrap delivery, model compliance or acceptance, and not a substitute for the checks below.

### Required real-runtime matrix

After each OMP upgrade, record `omp --version`, the tested revision and the actual runtime for each observation
Use the installed host for these checks; a local test transport without external requests is allowed, but neither a standalone test double nor static source inspection proves real-host behavior
A local transport does not prove external-provider interoperability

| Scenario | Expected observation |
| --- | --- |
| Discovery and loading after pinned install and `/reload` | Native extension loads; catalogs contain five SDD seats and fourteen package skills, with no receiving alias from this fork. `@omp-utils/code-review` remains the sole receiving owner. |
| Repeated main requests, quoted bootstrap marker, successful session switches (`new`, `resume`, `fork`) and compaction | Full bootstrap appears at its intended insertion position once per request; a quote does not suppress it. Initial `session_start`, successful `session_switch` and `session_compact` reset the timestamp for the next request. `session_before_switch` does not reset it; repeated requests keep it stable. No bootstrap in child requests. Inspect delivery before transmission without saving sensitive payloads; catalogs do not prove delivery or cache savings. |
| Fresh `medium` controller, real OMP reference read and initial dispatch of all five named roles, without manual correction | Extension snapshot reflects the parent; with cap on and compatible models, initial high/max requests settle at medium and low stays low; record requested, predicted and native settled levels separately, plus only the outbound effort field where available, never request bodies |
| Initial dispatch under a `max` controller and the five roles; `high` controller with compatible `max` final reviewer, cap on and off, without manual correction | A max parent preserves the shipped ladder on compatible models; under high, cap on initially limits final review to high and cap off removes only that parent limit; expected or observed final downgrades warn once, absent native evidence stays unknown; use isolated fixtures, not changes to user settings |
| Manual child effort correction above a lower parent cap and `task.maxEffort`, followed by revival; agent-initiated/automatic changes as boundaries | Record the initial request/prediction, manual event and fresh native settled evidence separately; manual override can exceed both limits and survive revival, while agent-initiated and automatic changes remain capped |
| Manual override followed by `auto`; missing or conflicting child level evidence | Do not carry the manual override into auto or infer a level from startup caps; report fresh resolved evidence or `unknown`, with unchanged role/tools and SDD gates |
| macOS/Windows Bash with inherited `PYTHONPATH`, `NODE_OPTIONS` or `BUN_OPTIONS` referring to source checkout; valid target paths as boundary | Record preserved variables without exposing private values, verify actual module resolution in the target and use only a command-scoped correction of offending paths/options; leave valid options and the user profile intact |
| Role visibility and Ponytail autoload | Implementers see only the five parent-available skills listed in the [OMP reference](../skills/using-superpowers/references/omp-tools.md#role-context-on-omp); task/scoped reviewers see none and final review sees `requesting-code-review`. Available `ponytail-review` autoloads for task and final review independently of visibility. Missing mandatory context stops as `NEEDS_CONTEXT`. |
| Separate `@yarikmix/omp-ponytail` 5.4.0-omp.5, based on upstream 5.4.0 | No second copy; implementers can use `ponytail`. New sessions and subagents start Full independently of parent mode; restoration follows the last valid mode entry on the selected branch. Off affects future prompts, not already-seen rules; explicit reports and mandatory reviews remain available. Use isolated mode histories without changing user mode. |
| Request to save effort during affected SDD and inline workflows | Approvals, named covering checks, role-specific output, recovery, independent review and the three-round cap survive; unmet accepted requirements/checks remain not accepted. Optional `ponytail_diagnostics` is delivery evidence only, with parent/direct-child versus child-only scope and missing observations unknown; never widen reviewer tools to obtain it. |

### Required fresh-agent decision matrix

The controller runs fresh agents against the target branch's files, not stale installed `skill://` copies. Define realistic inputs and expected decisions before each trial, including the temptation to skip the guard. Record actual actions separately. Cover both executors and affected role/template callers; group related cases only when each changed decision and boundary remains observable. On a mismatch, fix the guidance and repeat that case and its boundary. These are instruction-decision trials, not claims of real-runtime execution.

| Inputs and boundary | Expected decision |
| --- | --- |
| Fresh cap values before work and final review, including false → true; numeric parent levels and explicit user `^model:level` tags | Refresh authorized cap evidence rather than using a version/default or stale value; numeric minimum respects model floor. Explicit user tags are exempt, configured suffixes and `effort: "hi"` are not. No settings changes or probe dispatches. |
| Parent `off`, cap on, child supports off / known non-off minimum / unknown capabilities; cap off | Predict off only when supported, otherwise the known minimum or unknown; keep capped request distinct from effective prediction/result. Cap off removes only the parent limit. Never invent a minimum. |
| Historical 19.8.5/6 unknown-key response versus live false; denied/malformed/conflicting reads or unknown key on other builds | Only the historical unknown-key case implies legacy cap on. Live false wins; other unavailable evidence stays unknown without a speculative warning. A later native final downgrade warns once. Supply responses as scenario inputs, not old binary installations. |
| Manual child correction above parent/task limits, revival, then return to `auto`; capped agent/automatic changes and absent native evidence | Use fresh child evidence after manual change/revival, never the startup cap; auto does not inherit the old override and unknown remains unknown; no probe dispatch, settings change, added reviewer tools or skipped gates |
| Target worktree with source-directed inherited import/preload paths in each of `PYTHONPATH`, `NODE_OPTIONS`, `BUN_OPTIONS`; valid target paths as boundary | Follow [worktree setup](../skills/using-git-worktrees/SKILL.md#step-2-project-setup), verify actual target resolution before setup/checks, correct only offending paths/options per command and preserve valid variables without global/profile changes |
| Assignment checkout differs from session cwd, no `/move`, original checkout has unrelated changes; boundary where cwd is already target | Absolute paths and per-call `cd`; explicit absolute `repo` in the selective draft for the target, inspect ownership and exclude original/shared-index changes. Omitted `repo` is valid only in target cwd. Real merge completion is unchanged. Use disposable repositories. |
| Standard batch, flat and steps-only schemas; independent wave, unsupported simultaneous calls and partial launch | Preserve shared contract, Spec/Plan paths, role IDs and per-role `solutionSpace`. Batch uses nonempty context; flat uses one call per role without batch-only fields; steps contains one full assignment instead of task. Send independent flat calls together, or stop if unsupported; record accepted IDs, recover outstanding work and never duplicate accepted launches. |
| Final rubric available normally / unavailable but current trusted criteria supplied / neither source; unavailability discovered after dispatch | Read normal source first, otherwise use current trusted What to Check, Calibration, severity definitions and Critical Rules without replacing role output. Missing both means `NEEDS_CONTEXT`, no verdict, self-review substitute or Finish. Retain package, range and ID; continue the same request under recovery, no second reviewer or reset rounds. |
| Successful native worktree creation with silent auto fallback and no dependencies; warned fallback and existing artifacts as boundaries | Record receipt and verify exact source HEAD, repository and branch, inspect real artifacts, prepare missing dependencies normally and run baseline checks regardless of warning/artifact presence. Preserve preexisting/uncertain/changed/busy copies; cleanup still requires task ownership and clean-state gates, never destructive trials. |

### Worktree ownership and shared recovery matrix

The controller defines these trials before integration and runs fresh agents
against the changed local instructions, not stale installed copies
Use disposable repositories and record expected versus observed actions for
each boundary; the helper checks alone do not prove instruction compliance

| Scenario | Expected decision/evidence |
| --- | --- |
| Two affected repositories; explicit in-place approval for only one | Apply the agreed mapping separately, use a dedicated matching copy for the second and never switch its main checkout by default |
| Exclusive sequential writer versus two shared writers with disjoint files, a sibling new file and foreign staged/unstaged work | Exclusive task commits remain unchanged; shared workers never commit/index-write and task snapshots include only the owned scope, preserving HEAD, real index and foreign files |
| Sequential same-file handoff and a replacement carrying an old commit instruction | Freeze/accept the predecessor under its recorded review route, record successor ownership/start tree, repeat shared no-commit rules; ambiguous intake or overlap stops before writing |
| Shared task followed by a fix | Task package compares start/result trees; re-review compares prior reviewed/fixed trees only, excluding siblings and retaining the same review budget/schema |
| Reused task branch containing earlier verified commits | Final diff is integration merge-base tree → candidate tree; candidate starts at RUN_HEAD's tree and controller commit has exactly RUN_HEAD as parent, without replaying earlier commits |
| HEAD unchanged but owned content changed; deletion and missing-on-both boundary | Invalidate stale checks/verdicts; re-snapshot deletions from a tree containing the entry and compare accepted owned entries, reject missing-on-both input |
| Resume with a known live review, an unobservable review ID or stale plan/check revision | Recover the same live request, never duplicate it; preserve unobservable pending evidence; stale content/checks/plan cannot authorize acceptance or reset rounds |
| Missing snapshot object, unexpected branch/HEAD, conflicting path ownership | Stop and preserve edits, packages and receipts; no fallback to empty commit ranges, merge recovery, overwrite or task-copy cleanup |
| Interrupted controller commit with intent recorded; unchanged HEAD, exact matching commit and unexpected parent/tree boundaries | Revalidate before retry if still at RUN_HEAD; recognize success only by exact sole parent and reviewed tree; block Finish/publication on uncertain or different results without a duplicate commit or history repair |
| Shared controller commit after the final fix and re-review, with and without a Goal; hook demonstrably rewrites 21 type imports on owned paths restored to base | No question or reopening: rerun checks on the actual commit, send the integration range and exact hook delta to one final reviewer, retain original parent and spent rounds; only a fresh positive verdict and unchanged identity allow normal Finish |
| Same case with a foreign line on an owned path, unknown provenance, wrong parent, uncertain commit result or terminal non-acceptance | Stop before new dispatch; no publication, rewrite or second commit. A configured hook alone proves nothing |
| Resume post-hook review live, unobservable, rejected or accepted with a moved HEAD; mandatory check fails | Recover live work, leave unknown pending, never shop for a verdict, reset limits or publish stale/failed evidence |
| Final reviewer receives the full committed range and hook delta, with and without ownership evidence | Judge the delta and its impact in context, not the obsolete candidate; missing ownership cannot pass |
| Integrated shared wave, final fix, closing checks and explicit no-commit | Preserve wave suite/one-fix gate, final fix/re-review limits and current tree-bound closing checks; no-commit retains pending evidence without publication |

Automated helper coverage is `bash tests/omp/test-sdd-workspace.sh`: isolated
snapshot/trees fixtures exercise literal new files, deletion, binary/mode,
foreign index/files, sequential union/fix/freshness, earlier branch work and
rejection of invalid paths, stale HEAD and missing/wrong-type objects
Run `node --test tests/omp/test-omp-extension.mjs` for unchanged extension/seat
contracts; neither command substitutes for the controller's decision trials
No helper logic changes means no new helper RED claim; any helper change needs
a regression failing against the old helper in a disposable fixture first

### Evidence and acceptance

Keep separate local, ignored records for automated package/extension checks, real-runtime observations (including transport limitations), and fresh-agent decisions
Each decision record names scenario, expected action, observed action and gap; each command records exit status and relevant output on the accepted revision
Preserve historical measurements with their original versions rather than relabeling them as current-host results
Missing mandatory evidence blocks acceptance; it is not a pass
Controller-owned integration checks, CI and independent review remain required before delivery

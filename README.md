# omp-superpowers

Personal OMP-only fork [`@yarikmix/omp-superpowers`](https://github.com/YarikMix/omp-superpowers), based on [LoneExile/omp-superpowers](https://github.com/LoneExile/omp-superpowers) and [obra/superpowers](https://github.com/obra/superpowers). [SOURCE.md](SOURCE.md) pins provenance; [CHANGELOG.md](CHANGELOG.md) preserves history.

Version **7.1.0-omp.6** selectively adapts upstream 7.1.0 for the installed OMP host and ships **14 skills and 5 SDD agents**
Install and retain `@omp-utils/code-review` separately: it alone owns `receiving-code-review`
No other-host adapters or npm publication are supported

## Get started

Install an approved immutable commit, replacing `<sha>` with its full SHA:

```bash
omp plugin install github:YarikMix/omp-superpowers#<sha>
```

For installation or upgrade, run the install command with the chosen SHA, then enter **`/reload` in the current OMP interactive session**
It reloads plugins (extensions/skills) and task agents, clears discovery caches and rerenders the prompt for the next model request
`/reload` does not install a revision; no uninstall is required before upgrading the pinned personal plugin
Leave unrelated plugins intact and restart only as a fallback if reloading cannot complete
Source installs use the repository root; marketplace installation is not verified
On OMP 18.18.1, `--plugin-dir` loaded skills but not the extension

Check catalogs without calling a model:

```bash
omp render-system --tool task
omp skill list --json
```

The first output must include the five `sdd-*` seats below; the second must show the fourteen skills from this package, without its own receiving skill. These checks do **not** prove bootstrap delivery or model compliance. After `/reload`, continue work in the current session, or read a skill explicitly with `read skill://<name>` / `/skill:<name>`.

The bootstrap belongs on every main-session request immediately after initial compaction summaries, never in subagent requests. Its timestamp stays stable until a new session or compaction; this is not a measured prompt-cache savings claim. Quoting its marker must not suppress the full instruction; only the exact bootstrap already in its insertion position is a duplicate.

## How work flows

- **Quick, clear task:** direct work.
- **Small change:** brainstorming proposes it; chat approval includes the repository → dedicated task checkout/branch mapping, then test-first implementation and one selective commit
- **Project:** brainstorming writes a design, writing-plans writes a plan, then you approve design, plan, execution method and workspace together.
- **Subagent-driven development:** fresh implementers, risk-based task review, covering checks, ledger and independent final review. Independent tasks may run in parallel worktrees. Compact start/recovery routes share closing and pending-review rules without loading the inline executor.
- **Native execution:** the session implements the plan itself; independent final review remains mandatory.
- **Finish:** local merge, PR, keep or explicitly confirmed discard. Approval, testing and recovery gates still apply when the request is fully specified.

Specs and plans use `docs/specs/` and `docs/plans/`; temporary briefs, reports and ledgers use ignored `.superpowers/sdd/`. Helpers run from the target git working tree by absolute path through Bash, including nested helpers; a missing executable bit is not an installation prerequisite. Outside a committed working tree they stop rather than select the repository holding the plan.

### Visual Companion

Visual previews are optional and supplied by the separate
[OMP Visual Companion](https://github.com/YarikMix/omp-visual-companion) plugin
Superpowers has no dependency on it and does not install it or start a fallback server
Without all five current tools — `ask`, `visual_show`, `visual_compare`,
`visual_events` and `visual_close` — brainstorming continues in chat without an
offer or visual calls, even for a single mockup or after earlier consent

For a new UI feature or open visual choice, brainstorming offers local previews
once through `ask` before showing alternatives
After an explicit yes, use `visual_show` for one mockup (even with several controls)
or one `visual_compare` for two or more alternatives, without a second consent question
Comparison variants have standalone HTML and unique, stable semantic IDs; the plugin
owns comparison controls, while shared local assets belong in one top-level map
Use the current tool schema's limits; discuss overflow rather than dropping alternatives
Refusal, cancellation, timeout, missing consent, tool loss or any tool error keeps
the discussion in chat without another offer, tool substitution or manual comparison
An approved fixed design or nonvisual fix needs no offer
The plugin owns local placement and private links, not Superpowers

Both show tools return the current screen ID and status; `pending` does not prove display
Revisions recheck all five tools and choose by the current number of alternatives
without another consent offer, preserving variant IDs but saving the returned screen ID
`visual_events` reads only that screen's current snapshot; comparison selection is
`[id]` or `[]` after clearing, and `{event:null}` is no interaction, not a preference
Reject stale screen events and unknown IDs rather than restoring an old selection
`visual_close` ends brainstorming and revokes consent without clearing diagram history
Chat overrides conflicting clicks; neither clicking nor preview consent approves implementation
Custom JavaScript runs in an isolated VM with a narrow `ui` interface, not the
browser DOM, network, filesystem or OMP tools
See the [companion guide](skills/brainstorming/visual-companion.md) for forms and examples

Maintainers can run the SDK consumer check against an approved local plugin checkout
with `VISUAL_COMPANION_DIR` pointing to it and Bun available, then run
`node --test tests/omp/test-omp-extension.mjs tests/omp/test-visual-companion.mjs`
The check uses disposable OMP homes without provider credentials or a browser
Ordinary CI covers the full capability matrix, including each missing tool and
availability changes, without downloading or loading a companion plugin
Controller-owned fresh-agent trials check the decisions separately

### The five seats

Both plan executors check the fresh parent level and, when permitted, read `cfg://task/capEffortAtParent` before work and again before a new final review
Its live value, not the installed version or an earlier reading, determines the initial prediction
With the cap on, an ordinary `max` reviewer under a `high` parent starts limited to `high`, subject to the model minimum; cap off removes only the parent limit
Agent-initiated and automatic effort changes remain capped, but a user's manual child override can exceed both the parent cap and `task.maxEffort` and persist after revival
After a manual change or revival, use fresh native child evidence, not the startup cap, to report the current level
Returning to `auto` does not carry the earlier manual override; unresolved auto or missing evidence stays `unknown`
Since 19.8.8, parent `off` requests `off`: expect `off` if supported, otherwise its known minimum (such as `low`), or `unknown` when capabilities are unknown
Only an unknown key on historical 19.8.5/6 means the legacy cap is on; live `false` still wins, and other unavailable evidence stays `unknown`
Explicit user `^model:level` tags are exempt, not configured suffixes or `effort: "hi"`; `hi` uses only OMP's standard thinking scale
The controller recomputes predictions when inputs change, warns once for an expected or first observed lower final review without blocking it, and records requests, predictions and OMP-reported levels separately in the private ledger
An effort change never widens reviewer tools, changes roles or waives SDD gates; the plugin never changes your settings

| Agent | Shipped model · thinking | Fallback |
|---|---|---|
| `sdd-implementer` | claude-sonnet-5-5 · medium | `@task` |
| `sdd-reviewer` | claude-sonnet-5-5 · high | `@task` |
| `sdd-rereviewer` | claude-sonnet-5-5 · low | `@task` |
| `sdd-escalation-implementer` | claude-opus-5-5 · max | `@slow` |
| `sdd-final-reviewer` | claude-opus-5-5 · max | `@slow` |

Configure your own provider through `/agents` or `task.agentModelOverrides` in your existing OMP configuration. Use catalog IDs and supported thinking levels; an override replaces the whole model list, including fallback. Delete an override to restore the seat default. Overrides apply on the next dispatch. A configured level is a request, not proof of what ran. Ordinary per-call model overrides stay off; dispatch named SDD seats, not generic `task` or `reviewer` substitutes.

Implementers see only parent-available `ponytail`, `test-driven-development`, `systematic-debugging`, `verification-before-completion` and `writing-skills`
Task/scoped reviewers see no skill catalog; final review sees `requesting-code-review`
Available `ponytail-review` autoloads independently for task and final review
Missing mandatory context means `NEEDS_CONTEXT`, not permission to skip it; controllers supply applicable domain requirements directly

Reviewers are read-only by contract, not a sandbox. Task/scoped reviewers have no shell or filesystem writes; for truncated output they use ranged `read` with `:raw`, not shell commands. All three reviewers set `memory: false` and `mcp: none`; operator MCP overrides can re-enable servers, without relaxing read-only rules. Implementers inherit parent MCP and memory settings. Files, dispatch context and extensions remain outside these boundaries.

Inspect the active `task` schema: standard batch calls carry nonempty `context` and per-role tasks with `solutionSpace`. For a flat schema, send one call per role with the shared contract inside each assignment, without `context`, `tasks` or `wake`. If it uses `steps`, send one full assignment in that array instead of `task`, never both. Send independent flat calls in a wave together; if unsupported, stop the wave rather than changing settings or silently serializing. Record accepted IDs after a partial launch and recover only unsubmitted/failed work, never resend accepted assignments. In a supported batch use `wake: "all"` only for joint conclusions; use `each` for actionable results. Partial notices are not a completion barrier. With `task.pendingJobs: handoff`, accepted checks require the command, successful exit status and relevant output for the accepted revision, not a DONE label or transfer. See the [OMP reference](skills/using-superpowers/references/omp-tools.md).

### When a commit hook changes reviewed files

If a hook changes a shared SDD controller commit, publication stays blocked
For verified hook edits within the agreed scope, the agent reruns checks and
requests independent review of the actual commit without waiting for you,
with or without a Goal. Unknown edits still stop the run. This grants no
extra fix round or publication permission

### Ponytail and acceptance

Native `@yarikmix/omp-ponytail` remains separate (5.4.0-omp.5, based on upstream Ponytail 5.4.0, not a fork SHA). Do not copy its rules or install a second Ponytail. New sessions and subagents start in Full regardless of the parent's mode; restoration uses the last valid mode entry in the selected session branch. Only explicit `/ponytail on` or `/ponytail off` changes that branch's mode; SDD never changes it. Off affects future prompts, not rules already seen, and explicit reports and mandatory reviews remain available.

The optional read-only `ponytail_diagnostics` tool provides delivery evidence, not a quality verdict or acceptance gate. A parent sees its session and directly confirmed SDD children; a child sees only itself. Missing observations stay unknown. Diagnostics never replace mandatory checks, independent review or the required result, and never authorize widening reviewer tools.

Initial and follow-up assignments carry explicit spec/plan paths, the literal SDD invariant and named covering checks. Role/report contracts win over generic closing text. At the three-round cap unmet accepted requirements or mandatory checks remain **not accepted**: no parking-as-complete, fourth round or extra reviewer. Existing independent reviews and interrupted-wave evidence survive recovery.

## Settings

Optional keys to merge deliberately into **your existing** `~/.omp/agent/config.yml`:

```yaml
task:
  enableEffort: true
  showResolvedModelBadge: true
astGrep:
  enabled: true
```

`enableEffort` permits risk-based `effort: "hi"`, bounded by `task.maxEffort`; the badge exposes actual model routing. `astGrep.enabled` enables structural search. `task.enableLsp` controls formatting/diagnostics, not whether a listed `lsp` tool is available. The two structured reviewers declare `structured: true`; no global structured setting is needed.

Keep `task.batch`, `task.perCallModel` (off), `retry.modelFallback` and `task.isolation.enabled` (off) unchanged unless intentionally configuring OMP itself. Role allowlists do not change global auto-learn settings and are not a token-savings measurement.

## Separate copies: worktrees and ovnfs

Agree one dedicated task checkout/branch per affected repository, reusing verified matching copies
Explicit in-place approval names that repository only; plan approval, a clean checkout or failed creation does not grant it
Never switch the main checkout's branch by default
`/wt <branch>` is a user-managed worktree transition carrying WIP; `/move <path>` moves tools into an agent-created native worktree. Until then, use absolute file paths and prefix every shell call with `cd "<absolute worktree path>" && …`; `cd` does not move session cwd. Bind selective commits to that checkout with `commit.draft(repo="/absolute/worktree/path")` in Python or `commit.draft({ repo: "/absolute/worktree/path" })` in JavaScript. Inspect and select only task-owned lines, never changes in the original checkout or shared index. Once session cwd is the target, omitting `repo` is valid; real merge completion keeps its prescribed merge commit.

Since OMP 19.8.12, native worktree creation in `auto` can fall back to a plain checkout silently with exit 0. After recording successful creation and verifying the checkout base, inspect actual dependencies/build artifacts, prepare missing dependencies with the project's normal setup and run required baseline checks. Neither silence, success nor existing artifacts waives setup validation or proves a clone. Preserve ownership and cleanup gates below.

On macOS and Windows, Bash preserves `PYTHONPATH`, `NODE_OPTIONS` and `BUN_OPTIONS`
If an inherited import/preload path points into the source checkout, verify actual module resolution from the target before setup or tests and make only a command-scoped correction when needed
Do not globally clear valid variables or treat `cd` as proof of import isolation
See [worktree setup](skills/using-git-worktrees/SKILL.md#step-2-project-setup)

With [ovnfs](https://github.com/stencil-hq/ovnfs) installed, follow `using-git-worktrees` for the host's session-copy procedure and record source/setup/ownership evidence
Exclusive parallel SDD tasks still use native worktrees in the plan repository for review and merge; if a task used ovnfs, fetch its branch rather than applying it into the user's folder

### Shared SDD checkout

Isolated parallel task copies remain the default; a sole sequential writer in
a dedicated copy stays exclusive after its predecessor commits and stops
When multiple writers or outstanding uncommitted scopes share a checkout,
record shared mode before dispatch, exact disjoint paths/resources, owners,
clean/absent intake and pinned HEAD/starting trees
Serialize same-file work only after freezing and accepting the predecessor
All shared workers, replacements and fixers report changes/checks without
committing, staging, stashing, changing branches, reverting, merging or pushing
Only the controller selectively commits after checks and independent acceptance

Task review uses starting → result tree, fixes prior reviewed → fixed tree,
and final review integration merge-base → accepted candidate tree
Earlier verified branch commits remain visible in final review but are not
replayed into the one new controller commit per repository
The candidate starts at pinned run HEAD; record commit intent, compare the
selective draft to reviewed content, then verify exact sole parent and tree
Constant HEAD is not freshness: revalidate current scope, trees, plan, checks
and review identity on resume and before acceptance
Missing objects, overlap, unexpected changes or uncertain commit recovery stop
Finish/publication without resetting rounds or deleting evidence/copies
Explicit no-commit instructions retain accepted pending evidence
Reviewers remain read-only; no additional review seats or approval exceptions

### Finishing and cleanup

Finishing inside ovnfs brings the feature branch back using `ovnfs apply <checkout> --branch <feature-branch>`, then merges only if the original folder is clean and on the base branch. Plain apply loses commits; applying directly to the checked-out base branch can move the index without updating files (measured on OMP 18.18.1). Ignored `.superpowers/` artifacts do not return with apply.

Cleanup requires verified successful creation by this task, matching canonical path/repository/branch and, for SDD, its ledger. Preserve preexisting, user-managed `/wt`, uncertain, changed or busy copies and their branches. Remove only a verified unchanged task-owned copy, from another directory; never force/prune or remove active cwd. A refused removal stays refused. PR/keep and discard protections remain binding.

Do not substitute `task.isolation` for SDD wave worktrees. In the OMP 18.18.3 ovnfs checks, patch mode returned uncommitted edits, branch mode applied before review, and later fixes sent to isolated workers did not reach the plan branch. Those measurements are version-specific, not a promise about newer isolation behavior.

## Compatibility and validation

The acceptance target is the **actually installed OMP host**, not a fixed version requirement or a claim that every scenario has been measured
Record its version and the tested plugin revision, then check changed skill behavior with realistic scenarios against that revision's files
After an OMP upgrade, verify the running binary, catalogs, bootstrap delivery, behavior and Ponytail integration
Keep automated tests, CI and all SDD gates; see [testing](docs/testing.md) for the checks
A/B is optional for investigating a specific regression, not a release requirement

## Delivery and maintenance

Install approved immutable GitHub commits; this private package is not published to npm. Keep personal identity, native manifest, `<upstream version>-omp.<n>` version convention, provenance, fourteen skills/five seats and external receiving ownership intact. Do not change user settings, credentials or other plugins during maintenance. Use independent review and validation CI before integration; [release validation](.github/workflows/release.yml) checks the package without publication. Historical reports and [changelog](CHANGELOG.md) entries are evidence, not current runtime guarantees.

## License

MIT, inherited from upstream. Not affiliated with obra / Prime Radiant.

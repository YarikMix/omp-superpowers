# omp-superpowers

Personal OMP-only fork [`@yarikmix/omp-superpowers`](https://github.com/YarikMix/omp-superpowers), based on [LoneExile/omp-superpowers](https://github.com/LoneExile/omp-superpowers) and [obra/superpowers](https://github.com/obra/superpowers). [SOURCE.md](SOURCE.md) pins provenance; [CHANGELOG.md](CHANGELOG.md) preserves history.

Ships **14 skills and 5 SDD agents**. Install and retain `@omp-utils/code-review` separately: it alone owns `receiving-code-review`. No other-host adapters or npm publication are supported.

## Get started

Install an approved immutable commit, replacing `<sha>` with its full SHA:

```bash
omp plugin install github:YarikMix/omp-superpowers#<sha>
```

For installation or upgrade, run the install command with the chosen SHA, then enter **`/reload` in the current OMP 19.8.4 interactive session**. It reloads plugins (extensions/skills) and task agents, clears discovery caches and rerenders the prompt for the next model request. `/reload` does not install a revision; no uninstall is required before upgrading the pinned personal plugin. Leave unrelated plugins intact. Restart only as a fallback if reloading cannot complete. Source installs use the repository root; marketplace installation is not verified. On OMP 18.18.1, `--plugin-dir` loaded skills but not the extension.

Check catalogs without calling a model:

```bash
omp render-system --tool task
omp skill list --json
```

The first output must include the five `sdd-*` seats below; the second must show the fourteen skills from this package, without its own receiving skill. These checks do **not** prove bootstrap delivery or model compliance. After `/reload`, continue work in the current session, or read a skill explicitly with `read skill://<name>` / `/skill:<name>`.

The bootstrap belongs on every main-session request immediately after initial compaction summaries, never in subagent requests. Quoting its marker must not suppress the full instruction; only the exact bootstrap already in its insertion position is a duplicate.

## How work flows

- **Quick, clear task:** direct work.
- **Small change:** brainstorming proposes it; after chat approval the session implements on a branch, test first, with one selective commit.
- **Project:** brainstorming writes a design, writing-plans writes a plan, then you approve design, plan, execution method and workspace together.
- **Subagent-driven development:** fresh implementers, risk-based task review, covering checks, ledger and independent final review. Independent tasks may run in parallel worktrees.
- **Native execution:** the session implements the plan itself; independent final review remains mandatory.
- **Finish:** local merge, PR, keep or explicitly confirmed discard. Approval, testing and recovery gates still apply when the request is fully specified.

Specs and plans use `docs/specs/` and `docs/plans/`; temporary briefs, reports and ledgers use ignored `.superpowers/sdd/`. Helpers run from the target git working tree by absolute path through Bash, including nested helpers; a missing executable bit is not an installation prerequisite. Outside a committed working tree they stop rather than select the repository holding the plan.

### The five seats

| Agent | Shipped model · thinking | Fallback |
|---|---|---|
| `sdd-implementer` | claude-sonnet-5-5 · medium | `@task` |
| `sdd-reviewer` | claude-sonnet-5-5 · high | `@task` |
| `sdd-rereviewer` | claude-sonnet-5-5 · low | `@task` |
| `sdd-escalation-implementer` | claude-opus-5-5 · max | `@slow` |
| `sdd-final-reviewer` | claude-opus-5-5 · max | `@slow` |

Configure your own provider through `/agents` or `task.agentModelOverrides` in your existing OMP configuration. Use catalog IDs and supported thinking levels; an override replaces the whole model list, including fallback. Delete an override to restore the seat default. Overrides apply on the next dispatch; `session_init.resolvedModel` or the resolved-model badge shows what actually ran. Ordinary per-call model overrides stay off; dispatch named SDD seats, not generic `task` or `reviewer` substitutes.

On OMP 19.8.4, implementers see only parent-available `ponytail`, `test-driven-development`, `systematic-debugging`, `verification-before-completion` and `writing-skills`. Task/scoped reviewers see no skill catalog; final review sees `requesting-code-review`. Available `ponytail-review` autoloads independently for task and final review. Missing mandatory context means `NEEDS_CONTEXT`, not permission to skip it. Controllers supply applicable domain requirements directly.

Reviewers are read-only by contract, not a sandbox. Task/scoped reviewers have no shell or filesystem writes; for truncated output they use ranged `read` with `:raw`, not shell commands. All three reviewers set `memory: false` and `mcp: none`; operator MCP overrides can re-enable servers, without relaxing read-only rules. Implementers inherit parent MCP and memory settings. Files, dispatch context and extensions remain outside these boundaries.

For batch delivery use `wake: "all"` only for joint conclusions; use `each` for actionable results. Partial notices are not a completion barrier. With `task.pendingJobs: handoff`, accepted checks require the command, successful exit status and relevant output for the accepted revision, not a DONE label or transfer. See the [OMP reference](skills/using-superpowers/references/omp-tools.md).

### Ponytail and acceptance

Native `@dietrichgebert/ponytail` remains separate (5.3.3, pinned to `7801d061243d7b753bad0e0b3c057cd250b11755`). Preserve effective defaults; absent one this installation initially uses `full`. Modes are per-session: parent off-mode does not change workers' shared default. SDD does not reactivate off-mode or copy its rules.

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

The default is a branch in the current checkout, not another copy. `/wt <branch>` is a user-managed worktree transition carrying WIP; an agent-created native worktree requires `/move <path>` to move tools. `cd` affects only that shell call: every later call must name its target directory again.

With [ovnfs](https://github.com/stencil-hq/ovnfs) installed, OMP's separate-checkout instructions select `ovnfs new` for a requested session copy. It includes uncommitted and untracked files. Parallel SDD tasks still need native worktrees in the plan repository for review and merge; if a task used ovnfs, fetch its branch rather than applying it into the user's folder.

Finishing inside ovnfs brings the feature branch back using `ovnfs apply <checkout> --branch <feature-branch>`, then merges only if the original folder is clean and on the base branch. Plain apply loses commits; applying directly to the checked-out base branch can move the index without updating files (measured on OMP 18.18.1). Ignored `.superpowers/` artifacts do not return with apply.

Cleanup requires verified successful creation by this task, matching canonical path/repository/branch and, for SDD, its ledger. Preserve preexisting, user-managed `/wt`, uncertain, changed or busy copies and their branches. Remove only a verified unchanged task-owned copy, from another directory; never force/prune or remove active cwd. A refused removal stays refused. PR/keep and discard protections remain binding.

Do not substitute `task.isolation` for SDD wave worktrees. In the OMP 18.18.3 ovnfs checks, patch mode returned uncommitted edits, branch mode applied before review, and later fixes sent to isolated workers did not reach the plan branch. Those measurements are version-specific, not a promise about newer isolation behavior.

## Compatibility and validation

The current hardening target is **OMP 19.8.4**. On every OMP upgrade, check the running binary and repeat catalog, bootstrap-delivery and independent behavior checks; a source checkout may lag the binary. See [testing](docs/testing.md) for focused local checks, isolated profiles and trial discipline.

Observed evidence is limited: isolated OMP 19.8.4 delivered the full bootstrap in **1/1** ordinary request and changed **0→1** when asked to quote its marker. Independent instruction trials originally permitted force after refusal in **5/5**, versus **0/5** after the ownership rule; deletion of a preexisting clean worktree changed **1/5→0/5**. Five initial reference trials suggested unavailable `grep -n` without shell and lacked native discovery commands. Controller-owned post-fix trials are required; catalog/loading checks are not real-model behavior tests.

For A/B, use disposable separate OMP profiles and package roots for release and candidate. Create minimal test settings explicitly, never copy user config, credentials, auth stores or OAuth sessions. If live models are needed, supply a provider-supported test credential through its documented environment mechanism. Fix scoring before at least five independent samples per variant, keep inputs/model settings and cached skill descriptions comparable, interleave arms and manually inspect flagged results. Keep private evidence ignored; never test destructive cleanup on user working copies. Separately intercept provider-bound requests in isolated installs to inspect full bootstrap delivery, including a quoted-marker request.

## Delivery and maintenance

Install approved immutable GitHub commits; this private package is not published to npm. Keep personal identity, native manifest, `<upstream version>-omp.<n>` version convention, provenance, fourteen skills/five seats and external receiving ownership intact. Do not change user settings, credentials or other plugins during maintenance. Use independent review and validation CI before integration; [release validation](.github/workflows/release.yml) checks the package without publication. Historical reports and [changelog](CHANGELOG.md) entries are evidence, not current runtime guarantees.

## License

MIT, inherited from upstream. Not affiliated with obra / Prime Radiant.

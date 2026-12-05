# omp Tool Mapping

Skills speak in actions ("dispatch a subagent", "create a todo", "read a file"). On omp (Oh My Pi) these resolve to the tools below.

| Action skills request | omp equivalent |
| --- | --- |
| Dispatch a subagent (`Subagent (general-purpose):` template) | The built-in `task` tool |
| Dispatch N subagents in parallel | ONE `task` call with N entries in `tasks[]` |
| Resume or message an idle subagent | `write agent://<id>` |
| Read a long subagent result | `read agent://<id>` (structured fields at `agent://<id>/<field>`) |
| Task tracking ("create a todo", "mark complete") | The built-in `todo` tool |

## Subagents

omp ships a built-in `task` tool. Use it for every Superpowers subagent workflow — never conclude that subagent capability is missing.

Batch shape (the `task.batch` setting, on by default): one call carries `{ context, tasks[] }`, one subagent per item, run concurrently (capped by the `task.maxConcurrency` setting). Every item also needs `solutionSpace`, one line on how open the problem is. Dispatch parallel agents as multiple entries in a single call, never as sequential calls.

Agent types: pick the most specific one per item from the roster in the `task` tool's own description. Commonly available: `scout` (read-only research — use for investigation), `reviewer`, `security-reviewer`, `sonic` (strictly mechanical work), `task` (general-purpose, full capabilities). The exact roster depends on installed and configured agents, so read the tool description rather than assuming.

The tool is lowercase `task`; `Task` does not exist. `task.isolation.enabled` (default off) only lets a dispatch mark items `isolated: true`. With `isolation.backend: auto` and ovnfs on `PATH`, each isolated subagent works in its own ovnfs checkout; without ovnfs, in a native copy-on-write clone. Under the default `task.isolation.merge: patch`, isolated work comes back as an applied, uncommitted patch when the subagent finishes. Under `merge: branch`, omp commits the subagent's work onto your branch when it finishes (same message and author, a new commit id whenever the commit time differs) and deletes the task branch; a conflict leaves `omp/task/<id>` for you to resolve. Never send an isolated subagent a follow-up. Measured on omp 18.11.0, and again on 18.18.3 with ovnfs in both merge modes: its result says it "cannot be resumed or messaged", yet `write agent://<id>` answers `Delivered`, and the work it does then never reaches your branch while the session runs; after the session ended it sat on a leftover `omp/task/<id>` branch that also repeats the already-merged commit. Dispatch a fresh subagent instead. If a follow-up already went out, cherry-pick only its new commits from that branch, never merge the branch. Superpowers SDD does not use isolation.

## Personal SDD and native Ponytail

`receiving-code-review` belongs only to `@omp-utils/code-review`, with no
fallback to the excluded fork skill, official vendor, or upstream aliases.

При работе по Superpowers SDD сохраняй обязательные этапы, артефакты, согласования, тестирование и ревью. Ponytail применяй для выбора простейшей реализации, полностью выполняющей согласованную спецификацию. Упрощение не должно сокращать требования или обходить этапы SDD.

Every initial and follow-up assignment carries this literal paragraph,
explicit Spec/Plan paths, and task-scoped requirements, including resumed
fix/context turns, escalation, merge/wave fixes, final review/fixer and
re-reviews. Main bootstrap alone does not cover workers. Explicitly name
covering commands, timing and report evidence: command, exit status, output,
and applicable RED/GREEN evidence. Reserve full builds and suites for the main session.

Use separate native `@dietrichgebert/ponytail` 5.3.3 pinned to
`7801d061243d7b753bad0e0b3c057cd250b11755`; never copy its ruleset.
Preserve existing effective defaults; absent one, this installation initially
uses `full`. Modes are per-session: `/ponytail off` disables that session,
not new workers reading the shared default. No inheritance mechanism is added,
and the SDD rule never reactivates off-mode. Role-specific structured
review and report/status contracts override Ponytail's generic closing.

Actual unmet accepted requirements or mandatory checks at round three mean
not accepted: stop and preserve evidence, never complete via parking,
scope reduction, a fourth round or extra reviewer. Nonmandatory/contested
findings keep adjudication; risk-based reviews and worktree waves remain.

### Model selection on omp

This installation uses `task.perCallModel=off`: route through named agents
and operator-owned `task.agentModelOverrides`, not ordinary per-call model
overrides. The API may expose a model field in other configurations; do not
claim it never has one. Bundled `task` is not an SDD seat's output contract.

This fork ships SDD-specific agents (they appear in the `task` roster once the plugin is installed):

| Superpowers role | `agent:` | Shipped default · thinking | Tools |
| --- | --- | --- | --- |
| Implementer, fix rounds 1-2 | `sdd-implementer` | claude-sonnet-5-5 · medium | edit/test tools + `eval` for native selective commits; no subagents |
| Task reviewer | `sdd-reviewer` | claude-sonnet-5-5 · high | `read`, `grep`, `glob` — no bash, edit, or file-writing tool |
| Scoped re-review | `sdd-rereviewer` | claude-sonnet-5-5 · low | `read`/`grep`; ≤4 working calls plus the final `yield` |
| Fix round 3 / ruled strongest-tier task | `sdd-escalation-implementer` | claude-opus-5-5 · max | same tools as the implementer |
| Final whole-branch review (subagent-driven-development or executing-plans) | `sdd-final-reviewer` | claude-opus-5-5 · max | read-only + focused bash |

Shipped defaults are Anthropic; the tiers are a thinking ladder (low / medium / high / max). Re-point any seat per host with `task.agentModelOverrides` in `~/.omp/agent/config.yml` (or `/agents`) — it beats the agent file's `model:`, applies on the next dispatch, and a bare model keeps the agent's `thinkingLevel:` while an explicit `:level` replaces it. Turn on `task.showResolvedModelBadge` (default off) to see the model each subagent actually ran.

Never use the bundled `task` agent for an SDD seat: it lacks the seat's tools, output contract and no-subagent rule, and runs whatever `modelRoles.task` names (else the session model). If `task.enableEffort` is on, `effort: "hi"` on a dispatch raises that one subagent's thinking without changing its model — the only accepted values are `"lo"`, `"med"`, `"hi"`. `"hi"` maps to the model's top supported level, capped by `task.maxEffort`.

### Tool boundary

An agent's `tools:` list is not a sandbox for extension and MCP tools. In
omp 19.1.0, tools exposed as commands use `bash` (`<tool> --help`, then
`<tool> <args>`) when `bash` is active and are ordinary callable tools
otherwise. Read documentation topics at `help://<tool>/<topic>`; those
paths are not tool invocations. Reviewer restrictions apply to either
invocation route.

On omp 18.4.10 a Hindsight seat got `recall` only when its `tools:` list
named it. On Hindsight or mnemopi, the 19.2.1 source adds `recall`, `retain`
and `reflect` to a subagent's requested tools only if `restrictToolNames` is
false. A live 19.2.1 Hindsight `sdd-reviewer` had none. Do not assume the
tools are absent; reviewers must not use memory tools that write (`retain`,
`memory_edit`).

For native selective commits on omp 19.1.0, read `help://eval/commit`, then
use `eval` with `commit.draft()` and the draft's `commit` operation. Both
implementer seats include `eval`; commit only the assigned task's changes.
Do not substitute shell git commits. Reviewer seats do not receive `eval`;
their read-only contracts are unchanged.

### Checks

Since omp 19.3.0, workers may run quick checks on the files they change. Name those commands in the dispatch and collect their results. The main controller runs required full builds and suites on the integrated checkout, including for single-task plans.

## Task lists

omp ships a built-in `todo` tool (`init`, `start`, `done`, `rm`, `drop`, `block`, `unblock`, `append`, `view`). Use it for all task tracking. Do not use Superpowers plan files, Markdown checklists, or a repo-local `TODO.md` for this. Older Superpowers docs may refer to `TodoWrite`; treat that as the `todo` tool.

## Vibe mode

`/vibe` makes the session a director of worker sessions. You are the director when your tools include `vibe_spawn` but not `task` (a hidden `<vibe-mode>` block before each prompt also says "Vibe mode ON. You are DIRECTOR"). The director keeps `read`, `todo`, the `vibe_*` tools (`vibe_spawn`, `vibe_send`, `vibe_wait`, `vibe_kill`, `vibe_list`) and any MCP tools. It has no `task`, `bash`, `edit`, `write`, `grep`, `glob` or `ask`. MCP tools stay, but omp's vibe rule still applies (never edit, run, grep or build yourself), so do not run commands through an MCP tool either. Every instruction that needs a missing tool goes to a worker.

| Action skills request | Vibe director's equivalent |
| --- | --- |
| Dispatch a subagent | `vibe_spawn` a worker. `vibe_spawn` takes only `cli`, a name and a prompt. `cli: "fast"` is omp's bundled `sonic` agent on the `modelRoles.smol` model; `cli: "good"` is the bundled `task` agent on the `modelRoles.task` model. It cannot start any other agent type |
| Message or resume it | `vibe_send` to the same worker session |
| Read a long result | The worker writes it to a file; you `read` the file |
| Run a command, edit, commit | A worker does it |
| Verify a claim | A worker you explicitly tell to run the command saves the full output and exit code to a file; you `read` that file |
| Task tracking ("create a todo", "mark complete") | `todo`, which only the director has |

A worker starts in the session directory and does not receive the main bootstrap. Name the skill, checkout path and scoped checks in its brief. With `task.maxRecursionDepth: 1` a worker cannot spawn another agent.

- **SDD and inline plans:** the main session dispatches the named SDD seats directly, including the final reviewer for inline execution. Before spawning plan workers, ask the user to finish active work and exit `/vibe`; exiting cancels active workers. Continue from the approved plan and ledger. Do not change the recursion limit or replace a required reviewer with a `good` worker.
- **Worktrees:** while vibe is on, `/move`, `/wt`, `/new` and fork are refused ("Exit vibe mode first."), and leaving vibe mode kills every worker. Create the worktree and `/move` into it before `/vibe`. Otherwise every brief carries the worktree's absolute path, and you `read` files there by absolute path.
- **The rest:** brainstorming's questions, the plan handoff and finishing a branch's options are conversation, and stay with the director. A worker writes the files and runs git and the tests its brief names.

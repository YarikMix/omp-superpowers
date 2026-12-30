# omp Tool Mapping

Skills speak in actions ("dispatch a subagent", "create a todo", "read a file"). On omp (Oh My Pi) these resolve to the tools below.

| Action skills request | omp equivalent |
| --- | --- |
| Dispatch a subagent | The built-in `task` tool |
| Dispatch N subagents in parallel | Active batch schema: one `task` call with N entries; flat schema: N independent calls sent together |
| Resume or message an idle subagent | `write agent://<id>` |
| Read a long subagent result | `read agent://<id>` (structured fields at `agent://<id>/<field>`) |
| Task tracking ("create a todo", "mark complete") | The built-in `todo` tool |

## Subagents

Use omp's built-in `task` tool for Superpowers subagent workflows, but
check the current session's actual tool inventory and the roster in its
description; installation does not guarantee availability. For either
plan executor, identify the plan's own ledger and honor terminal and
recovery stops first. Before fresh or unfinished implementation require
`task` and `sdd-final-reviewer`; before a new dispatch also require its
named seat. If missing, name the missing capability and stop before that
action. Do not probe by dispatching, substitute a generic reviewer,
switch to inline, or bypass the independent final-review gate.

This guard does not block reading an existing current-range independent
verdict or waiting on its observable live dispatch. Both executors must
complete task/merge recovery and applicable wave suite gates before using
that verdict. Follow the shared [closing/pending rule](#closing-and-pending-review):
no duplicate live dispatch, and an unobservable ID is pending, not proof
of completion or permission to retry. A listed seat does not guarantee
delivery; preserve package, range, reason, any ID and workspace if review
cannot be obtained. No self-review substitution or Finish. The approved
small-change path is unchanged; no other-host fallback exists.

**Active schema first.** Inspect the actual `task` input schema, not settings
or a remembered default. Templates below show the standard batch form:
nonempty `context` plus `tasks[]`, one item per role, each with its required
fields and task-specific `solutionSpace` (one line on how open the problem is).
For a flat schema, send one call per role, with no `context`, `tasks` or `wake`;
put all shared context and requirements inside each assignment. If the schema
uses `steps` instead of `task`, replace the assignment field with
`steps: ["<complete assignment>"]`, never send both. Preserve role, identifiers,
`solutionSpace`, Spec/Plan paths, the literal SDD paragraph, check/report and
recovery contracts in every assignment and follow-up. Add no unsupported fields.

Send independent calls for a flat-schema wave together, without awaiting the
first result. If the host cannot send them together, stop the wave and explain
the limitation; do not change settings or silently serialize it. For a partial
launch, ledger every accepted item's actual ID before recovery; never resend
accepted work. Recover failed or unsubmitted items under the executor's rules,
retaining the intended wave and every outstanding assignment.

In a batch, choose delivery by what lets you act. When only a joint
conclusion is useful, use call-level `wake: "all"`; when each result permits
action (SDD implementation or review), keep the default `each`. In a mixed
batch, override an urgent item with `wake: "each"`:

```text
task({ context: "Joint analysis plus an urgent independent check",
  wake: "all",
  tasks: [
    { agent: "scout", task: "Analyze dimension A", solutionSpace: "Evidence only" },
    { agent: "scout", task: "Analyze dimension B", solutionSpace: "Evidence only" },
    { agent: "scout", task: "Check the urgent blocker", solutionSpace: "Evidence only", wake: "each" }
  ] })
```

Use these fields only when the actual batch schema supports them. `all`
groups nearby results; it is not a completion barrier. Track the actual
agent IDs returned in `<task-result>`, reconcile every dispatched item, and
process every delivered result, including errors. A partial notice or a
cancelled item does not close the group; recover missing work under the
executor's existing recovery rules. Act on a blocker, fix or permitted
merge immediately, without waiting for siblings.

While useful local work remains, do it. Otherwise, with an outstanding
result you actually await, call `wait` with no arguments. Do not poll,
invent timeout fields or intervals, or wait for a nonexistent reply.
After delivery, act on actionable results before waiting again.

A `<preview full-output="agent://<id>">` pointer, not character count,
identifies truncation. Read the full output or the needed structured
fields before acting. For final review, always read the entire result,
including Ledger triage, Declined to judge and Mergeable.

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

Use separate native `@yarikmix/omp-ponytail` 5.4.0-omp.5, based on upstream
Ponytail 5.4.0; that upstream version is not a fork commit SHA. Never copy
its ruleset or install a second Ponytail alongside it. New sessions and new
subagents start in Full, independently of the parent's mode. Restored sessions
use the last valid mode entry in the selected session branch. Only explicit
`/ponytail on` or `/ponytail off` changes that branch's mode; do not change it
for SDD. Off affects future prompts, not rules already seen, and leaves
explicit reports and mandatory reviews available. Role-specific structured
review and report/status contracts override Ponytail's generic closing.

When available and permitted by the role, the read-only, argument-free
`ponytail_diagnostics` is optional delivery evidence, not a quality judgment,
acceptance gate or substitute for required checks, independent review or the
role's result. Parent scope covers its session and directly confirmed SDD
children; a child sees only itself. A launch without observations stays
unknown, and delivery evidence does not prove model compliance. Do not widen
reviewer tools or change modes to obtain diagnostics.

Actual unmet accepted requirements or mandatory checks at round three mean
not accepted: stop and preserve evidence, never complete via parking,
scope reduction, a fourth round or extra reviewer. Nonmandatory/contested
findings keep adjudication; risk-based reviews and worktree waves remain.

### Model selection on omp

**Thinking preflight (both executors).** After recovery gates, before new work
and again before a new final dispatch, use `read` on this section of
`skill://using-superpowers/references/omp-tools.md`. Use the fresh extension
context `SDD parent thinking`, not a default, earlier turn or quoted text.
In the private ledger record parent, cap and the five seats' requested levels
and expected limits. Use the active roster's explicit `:level` before the
seat default below. Ambiguous route, unresolved `auto` or missing evidence:
`unknown`. Never probe by spawning, change settings or reroute a seat.

At **each** preflight, when authorized, `read` exactly
`cfg://task/capEffortAtParent` in this session. Use the current boolean
`task.capEffortAtParent` value, not `default:`, YAML, another process or a
previous read. The switch is standard since 19.8.7 and defaults ON, but a
version or default is not a fresh reading. A live value wins over the version
label, including 19.8.6. Recompute predictions when parent, cap or routing
changes; denied access stays unknown, never permission to change settings.

Match the native read below. **Unknown setting on 19.8.5 or 19.8.6 means
no switch, so the legacy cap is ON.** This is distinct from denied access.
The example column assumes a `high` parent, ordinary `:max` final reviewer
and no other limits.

| Fresh result | Parent cap | Example prediction and action |
| --- | --- | --- |
| `task.capEffortAtParent: false` | OFF, even with an `off` parent | `max`, no warning |
| `task.capEffortAtParent: true` | ON | `high`, warn once |
| `Unknown setting: task.capEffortAtParent` on 19.8.5 or 19.8.6 | ON | `high`, warn once |
| Anything else (denied, missing on other builds, malformed or conflicting) | `unknown` | `unknown`, no speculative warning |

With the cap ON and numeric levels, predict the lower of requested and parent
levels, then honor any higher model minimum. Since 19.8.8, a parent `off`
requests `off`: predict `off` only if the child model supports disabling
thinking; otherwise predict its known minimum (for example `low`). Unknown
capabilities or minimum mean an `unknown` effective prediction, not forced
`off` or a guessed floor. Keep that capped request separate from the expected
and reported effective levels. Explicit user `^model:level` tags are exempt,
not configured suffixes or `effort: "hi"`. OFF removes only the parent limit,
not model support or other task limits.

These are initial dispatch predictions, not permanent child limits
Agent-initiated and automatic changes remain subject to the parent cap and
`task.maxEffort`; a user's manual child effort override can exceed both and
persist when that child is revived
After manual correction or revival, read fresh native evidence for that child
instead of deriving its current level from the original request or startup cap
Track the manual choice separately from initial, predicted and reported levels
If the user returns to `auto`, do not carry forward the earlier manual override:
use fresh resolved evidence, or `unknown` if auto has not resolved
Do not invent a level when evidence is missing or conflicting, and do not make
a probe dispatch or change settings to resolve it
Manual effort never adds tools, changes the seat or relaxes read-only and SDD gates

- Warn the user briefly if **final review** is expected to run lower, or first
  proves lower on delivery. Do not repeat the same warning. Other differences
  stay private. This is advisory: continue all required checks and reviews.
- On each delivery, including fixes and recovered results, ledger the child ID,
  seat, requested and OMP-reported thinking separately. Use matching native
  `resolvedThinkingLevel` or the concrete level suffix in the outer settled
  `<task-result model="…">`. Missing, conflicting or untrusted evidence means
  `unknown`. Never use worker prose or predictions as results. The reported
  level does not prove every request ran at that level.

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

Shipped defaults are Anthropic; the tiers are a thinking ladder (low / medium / high / max). Re-point any seat per host with `task.agentModelOverrides` in `~/.omp/agent/config.yml` (or `/agents`) — it beats the agent file's `model:`, applies on the next dispatch, and a bare model keeps the agent's `thinkingLevel:` while an explicit `:level` replaces it. `task.showResolvedModelBadge` (default off) shows the resolved model.

Never use the bundled `task` agent for an SDD seat: it lacks the seat's tools, output contract and no-subagent rule, and runs whatever `modelRoles.task` names (else the session model). If `task.enableEffort` is on, `effort: "hi"` on a dispatch raises that one subagent's thinking without changing its model — the only accepted values are `"lo"`, `"med"`, `"hi"`. `"hi"` requests the highest supported level on OMP's standard thinking scale, subject to task and parent limits; do not infer a higher provider-specific level outside that scale.

### Role context on omp

Native `skills` allowlists select only names available in the parent's
catalog; they do not install missing skills.

| Seats | Visible skills | Autoload |
| --- | --- | --- |
| Both implementers | `ponytail`, `test-driven-development`, `systematic-debugging`, `verification-before-completion`, `writing-skills` | none |
| Task reviewer | none | `ponytail-review` |
| Scoped re-review | none | none |
| Final reviewer | `requesting-code-review` (required rubric) | `ponytail-review` |

Autoload resolves from the parent's catalog independently of visibility:
an available `ponytail-review` still loads for the task and final reviewers.
An absent parent skill cannot be supplied by either list. The controller
passes applicable domain-skill requirements directly in every implementer
assignment, not as a hidden `skill://` link; missing mandatory context means
`NEEDS_CONTEXT`. Follow the final-review criteria order below.

### Final-review criteria

Both executors and `sdd-final-reviewer` use the same source order:
1. The reviewer reads `skill://requesting-code-review/code-reviewer.md` normally;
   do not paste the rubric when that source is accessible.
2. If unavailable, the controller supplies the same criteria from a trusted copy
   of the current revision: **What to Check**, **Calibration**, Critical /
   Important / Minor definitions and **Critical Rules** only. That fallback
   does not import another report layout, Recommendations, Assessment or
   Read-Only Review section; the seat's own output and tool limits still govern.
3. If neither source is available, stop with `NEEDS_CONTEXT`, without a verdict,
   author self-review substitute or Finish. If discovered after dispatch, retain
   the package, base/HEAD range and actual agent ID. Supply context to that same
   request under closing/pending recovery; no duplicate reviewer or reset rounds.

### Tool boundary

All three reviewers declare `mcp: none`; both implementers leave MCP unset
to inherit. An operator's `task.agentMcp` replaces the declaration before
intersection with the parent's available servers, so an override can expose
reviewer MCP. This is not file, bash or extension isolation; reviewer
read-only rules apply even with an override. No global profile is changed.

An agent's `tools:` list is not a sandbox for extension and MCP tools. In
omp 19.1.0, tools exposed as commands use `bash` (`<tool> --help`, then
`<tool> <args>`) when `bash` is active and are ordinary callable tools
otherwise. Read documentation topics at `help://<tool>/<topic>`; those
paths are not tool invocations. Reviewer restrictions apply to either
invocation route.

On omp 19.4.5, the three review seats (`sdd-reviewer`, `sdd-rereviewer`,
`sdd-final-reviewer`) set YAML boolean `memory: false`, disabling built-in
memory auto-recall, native memory tools and auto-learn. Both implementer
seats leave the field absent to inherit the parent's memory settings;
global settings are unchanged. Review from explicit spec, plan, diff and
assigned evidence. This does not block files, dispatch context, MCP or
extensions. Read-only rules still apply, including no memory writes
(`retain`, `memory_edit`) through any available route.

For native selective commits on omp 19.1.0, read `help://eval/commit`, then
use `eval` with `commit.draft()` and the draft's `commit` operation. Bind the
draft to the assignment's checkout: when it differs from session cwd, pass
its absolute path as `repo`: Python uses
`d = await commit.draft(repo="/absolute/task-checkout")`; JavaScript uses
`const d = await commit.draft({ repo: "/absolute/task-checkout" })`.
A shell `cd` does not move session cwd; after `/move`, an omitted `repo` is
valid only if session cwd is now the target. Inspect the draft and select only
task-owned lines there, never foreign changes in the original checkout or the
shared index. Both implementer seats include `eval`. A real merge completion
still uses its prescribed merge commit, not a selective draft.
Do not substitute shell git commits. Reviewer seats do not receive `eval`;
their read-only contracts are unchanged.

Shared SDD workers never invoke this commit path, including on replacement or
fix turns carrying an older unconditional commit step
The controller alone drafts after checks and independent snapshot acceptance;
match the resulting tree and exact sole parent to the recorded commit intent
Recover an interrupted commit only with that proof, never by commit count
An unexpected result blocks Finish/publication with evidence preserved
For a successful shared controller commit with hook edits, follow SDD's
[post-hook review](../../subagent-driven-development/SKILL.md#post-hook-review)
without asking to reopen; uncertain results still stop

A draft or call is not evidence of a commit: require the successful
`commit()` result with SHA. Diagnostics also count successful shell
`git commit`; rejected/failed operations and missing results never count.

For review text cut at line N, use `read` with `<path>:N-N:raw`, e.g.
`<path>:12-12:raw`; reviewers need no shell command to recover that line.
Run bundled shell helpers as `bash <absolute helper path>`, from the project
working tree, even if the installed file lacks its executable bit.

### Checks

Since omp 19.3.0, workers may run quick checks on the files they change. Name those commands in the dispatch and collect their results. The main controller runs required full builds and suites on the integrated checkout, including for single-task plans.

With omp 19.8.6 `task.pendingJobs: handoff`, inspect `<handed-off-jobs>`
on every result, regardless of status, including follow-up fixes. A handed-off
mandatory check is not successful because the worker said DONE or transferred
the job. Track its job ID and await its outcome before accepting the work:
require the command, successful exit status and relevant output for the
version being accepted. Pending, failed, cancelled or missing evidence does
not pass; a fix requires fresh covering evidence. An unrelated background
service does not gate acceptance. This applies to both plan executors,
including their fixes, and supplements rather than replaces worker reports,
controller checks and existing review/recovery gates.

## Closing and pending review

Both plan executors use this rule before final-review dispatch, recovered
acceptance and Finish; task/interrupted-merge recovery and all applicable wave
suite gates come first. Executor changes reset no stops or spent rounds.

**Closing checks:** Read the plan's sections after the last task. Execute every
mandatory closing verification on the integrated checkout, not author self-review
notes or execution handoff. Ledger command, exit status, relevant output, private
workspace log path, current HEAD and plan identity/content revision
Shared mode also binds repository/branch, ownership/scope, RUN_HEAD, starting
and candidate trees, integration merge base, package and independent review ID
Revalidate those objects, current owned contents and tested candidate on resume
and before acceptance; unchanged HEAD alone is never freshness evidence
A changed snapshot, plan or check command invalidates stale checks/verdicts,
not spent rounds; missing objects or uncertain ownership stop with edits intact
Print bounded excerpts, retain full private logs
Missing, failed, interrupted or stale evidence
blocks acceptance despite completed tasks or favorable review. Re-run after
implementation/final fixes or changed plan/check commands, without duplicating
a live check/review. Reviewer verification remains independent.
If the plan disappears, preserve its claimed workspace/reports/packages; use only
authoritative saved requirements and closing commands. If these cannot establish
required checks and current results, stop with NEEDS_CONTEXT. A cached task brief
is neither the missing plan/spec nor proof there were no closing checks.

**Pending/current review:** Read the whole recorded independent result; match
package/base/HEAD to current range before requesting another
For shared mode match FROM_TREE/TO_TREE, RUN_HEAD, branch/repository, scope,
plan revision and check evidence as well; recover the same live review even
when content changed, then invalidate its stale verdict rather than duplicate it
A usable current verdict (even negative) needs no new-dispatch capability:
process findings, ledger triage and declined judgments under the active executor's final policy
Before new implementation/fixes or dispatch apply the Subagents guard. Recover
existing fix assignments first; never reset spent rounds.

Known observable live review → wait, never duplicate (do useful work first,
otherwise argument-free wait; no polling; act on deliveries before waiting again).
Unobservable ID → preserve/report pending, not proof the worker stopped or
permission to retry. Stale verdict or author self-review cannot supply independent
acceptance. Changed HEAD or shared candidate contents require a new current
package and independent verdict, without duplicating a known live dispatch
A recorded, verified controller commit with the reviewed sole parent/tree is
an expected HEAD transition, not new content requiring duplicate review
A proven in-scope hook delta instead requires automatic independent review
of the actual commit under [SDD post-hook review](../../subagent-driven-development/SKILL.md#post-hook-review),
not permission to review, an extra fix round or permission to publish
Before new dispatch check actual task tool/named seat; listed is not delivered.
On dispatch failure recover any result/ID or wait on its observable dispatch
before another worker. Unavailable/unobservable required review → ledger package,
current range, reason and any ID; retain workspace, report independent review
pending. Stop without self-review substitution, mergeable status, cleanup or
Finish. This is a resumable blocker, not terminal `Final: not accepted`; resume
at recovery/check/review gates, never repeat completed implementation.

## Task lists

omp ships a built-in `todo` tool (`init`, `start`, `done`, `rm`, `drop`, `append`, `view`). Use it for all task tracking. Do not use Superpowers plan files, Markdown checklists, or a repo-local `TODO.md` for this. Older Superpowers docs may refer to `TodoWrite`; treat that as the `todo` tool.

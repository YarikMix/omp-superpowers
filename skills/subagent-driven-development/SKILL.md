---
name: subagent-driven-development
description: Use when executing implementation plans with independent tasks in the current session
---

# Subagent-Driven Development

Execute independent plan tasks with fresh implementers, parallel worktree waves,
risk-based task reviews and one independent whole-branch final review.
For approved inline execution use superpowers:executing-plans; changing executors
never resets ledger stops, spent rounds or independent-review requirements.

## Binding SDD contract

При работе по Superpowers SDD сохраняй обязательные этапы, артефакты, согласования, тестирование и ревью. Ponytail применяй для выбора простейшей реализации, полностью выполняющей согласованную спецификацию. Упрощение не должно сокращать требования или обходить этапы SDD.

Read the applicable sections of the shared OMP reference, not another executor:
- Start/resume: [Subagents](../using-superpowers/references/omp-tools.md#subagents)
  for capability, delivery, waiting and full-result reading;
  [Personal SDD](../using-superpowers/references/omp-tools.md#personal-sdd-and-native-ponytail)
  for every assignment's invariant, explicit Spec/Plan paths and check evidence.
- Before dispatch: [Model selection](../using-superpowers/references/omp-tools.md#model-selection-on-omp),
  [Role context](../using-superpowers/references/omp-tools.md#role-context-on-omp)
  and [Tool boundary](../using-superpowers/references/omp-tools.md#tool-boundary).
  Use only named SDD seats; no ordinary per-call model override or worker subagents.
  Pass applicable domain requirements directly; unavailable mandatory context is NEEDS_CONTEXT.
  Reviewers remain read-only through every tool route; a prohibited call invalidates
  the review: ledger it and re-dispatch that review.
- Every report/fix: [Checks](../using-superpowers/references/omp-tools.md#checks).
- Before final review, recovered verdict or Finish:
  [Closing and pending review](../using-superpowers/references/omp-tools.md#closing-and-pending-review).
  Read that section only, not all of executing-plans.

**Routes:** new run → [Setup](#setup)/preflight → [task loop](#the-task-loop);
resume → [terminal/task/merge recovery](#recovery-before-new-work) → wave suites
→ unfinished task or [Final Review](#final-review).
Fix → [three-round policy](#4-the-fix-loop); integration → [Complete the task](#5-complete-the-task)
(receipt-gated cleanup, integrated wave suite and one fix).
Final → shared closing/pending gates → independent review → one final fix/re-review
→ [Finish](#finish) (retain receipts through finishing; report every ruling).

Continue without check-ins between tasks; narrate at most one short line between
tools. Resolve ambiguity against the spec, then plan, then judgment. Ledger every
decision as `Ruling: <decision> — <why> — <cost if wrong>`; without a reachable
spec, explicitly say so in the Spec slot and ledger that rulings are provisional.
Ask for a human decision only for irreversible/destructive operations, security-
sensitive actions, normally approval-gated side effects outside this worktree
(shared merge/push/publish), or a plan with no nonguesswork path. This skill's
wave merges and owned task-copy creation/removal follow its gates, not that stop.
Also stop for terminal non-acceptance, merge stuck, a wave suite red after its
one fix, missing new-work capability or unavailable/unobservable independent
review. The last two are resumable blockers, never permission to switch executors.

## Setup

Identify this plan's own workspace/ledger before branch changes or the new-work
guard. Resolve `realpath skill://subagent-driven-development/scripts` in the
OMP bash tool once; external programs receive literal skill URLs. Run all helpers
as `bash <absolute scripts dir>/<helper>` from the working tree you're executing
in, not the plugin checkout. `bash scripts/sdd-workspace PLAN_FILE` by its absolute path,
from that working tree, prints this plan's ignored `.superpowers/sdd/` directory.
Its ledger, briefs, reports and packages belong only to this plan.

The ledger's first line is `# SDD ledger — plan: <plan file path>`.
Validate plan/repository identity before using it. A foreign first line or old
flat `.superpowers/sdd/progress.md` belongs to another plan: leave it untouched,
start this plan fresh subject to capability guards. Store `SDD scripts: <dir>`
after the identity; find script lines by prefix, not position, and add only missing
executor lines. Trust ledger plus git history over memory after compaction;
`git clean -fdx` destroys ignored artifacts, so recover from git log if lost.

### Recovery before new work

Validate the recorded checkout mapping and ownership before applying recovery
Keep a valid existing run; do not rerun fresh setup or change ownership on resume
Preserve prior unambiguous exclusive commit-based runs without ledger migration;
uncertain prior ownership requires a stop, not an invented mode
The branch/merge/commit-count actions below apply only to exclusive isolated
runs; shared runs retain their pinned HEAD/starting tree and snapshot evidence
and must not infer progress from an empty BASE..HEAD range or run merge recovery
Missing or contradictory ownership/evidence means preserve edits and stop before
writes or dispatch; executor changes never authorize converting the mode

1. Any `Final: not accepted` or `Task <N>: not accepted` is terminal, even with
   complete tasks or a favorable review: preserve evidence, report unmet accepted
   requirements/checks, stop. Only explicit human reopening, ledgered first,
   permits resuming; executor switches add no rounds. Honor `merge stuck` and
   `Wave <K>: suite fail (after fix: ...)` stops before starting new work too.
2. Exclusive only: find wave merges not yet ledgered: for every surviving task branch lacking a
   `merged` line, require BOTH `git rev-list --count <BASE>..<branch>` ≥1 and
   `git merge-base --is-ancestor <branch> HEAD` in the plan checkout. Then ledger
   `merged`. Zero commits past BASE is unstarted/lost, not a merged task.
3. Exclusive only: recover each task from its last line:

   | Last state | Action |
   |---|---|
   | `complete` | Do not re-dispatch; continue remaining recovery gates. |
   | `merged` | Apply step 5 receipt/cleanup gates, preserve refused/changed/unknown copy and branch, then write `complete`. Recovery grants no ownership. |
   | `dispatched` / `re-dispatched` | Inspect commits since BASE in the recorded task checkout and `agent://<id>` before any dispatch. |
   | `fix round` / `rebased` | Read the recorded agent; wait if running. Reported rebase returns to merge; open fix findings go to the next round, none to completion. Both states spend the same three rounds. |
   | `review per-task — ...` | Without an earlier dispatch it is unstarted; after a dispatch it awaits review. |
   | `merge stuck` / `not accepted` | Stop and preserve evidence, never treat as complete. |

   An existing undispatched task copy must match path, repository and branch;
   preserve unknown/changed copies and branches, stop for an approved workspace.
   Verified reuse gets setup/checks again, never a creation receipt.
4. Exclusive only: in the plan checkout, `git rev-parse -q --verify MERGE_HEAD` printing a commit
   means interrupted merge: `git merge --abort`, then redo step 5's merge.
5. For EVERY wave of two or more, step 5's suite gate precedes the next wave,
   new final review or recovered acceptance. Complete task lines do not prove
   `suite pass`: run missing evidence, apply the one-fix policy on failure,
   recover a live/dispatched fix without duplication, stop after failed fix.
   Sequential/inline work needs no wave record. If a required action cannot run,
   preserve evidence and stop there. After these gates, resume first unfinished
   task or Final Review (including old author self-review without an independent
   verdict). Apply the shared new-work capability guard before implementation/dispatch.
   Before new work run the [thinking preflight](../using-superpowers/references/omp-tools.md#model-selection-on-omp);
   record the reported level on every delivery, including recovered results.

### Shared snapshot record and recovery

For shared mode use this route instead of exclusive commit-count, merge,
rebase and task-copy cleanup steps below
Keep the same task statuses, review routing, three-round budget, terminal stops,
wave suite/one-fix gate, closing checks and independent final review
Every replacement, context answer and task/wave/final fix inherits the recorded
ownership fields, exact scope and pinned start state, never a stale commit step

Before dispatch pin full `RUN_HEAD`, its `RUN_TREE`, verified integration
`MERGE_BASE` and its tree, repository identity, canonical checkout and branch
Earlier verified task-branch commits belong in final review, not in the new
controller commit; unrelated/uncertain history is a workspace mismatch
For every task/fix ledger owner and controller commit owner, allowed paths,
clean/absent intake, `START_TREE`, accepted `TO_TREE`, checks (command, status,
output/log and tested tree), plan identity/content revision, package path and
independent review ID/verdict
Use full exact object IDs, not branch names or abbreviations

Freeze a stopped worker's result using only its approved exact file list:
`bash <absolute scripts dir>/review-package --snapshot PLAN_FILE RUN_HEAD START_TREE -- PATH...`
This prints the full resulting tree, preserving all other START_TREE entries
Then `bash <absolute scripts dir>/review-package --trees PLAN_FILE RUN_HEAD START_TREE TO_TREE`
prints `wrote <unique package>: ...` for the task diff, without invented commits
Run from the recorded checkout, or use the helper's `-C <absolute checkout>`
Include both rename paths, deletions, new files and mode changes explicitly
The helper isolates the index, not authorship: reconcile scope with the brief,
intake, handoff, worker report and selective draft; stop on ambiguous ownership
A path absent both on disk and in START_TREE is invalid, not a deletion
For freshness with deletions, re-snapshot from the recorded tree containing
the deleted entry and compare the resulting owned entries to acceptance
Never feed a missing-on-both path just to demand an identical whole tree

Before same-file handoff freeze and accept the predecessor under its recorded
review route, then record its accepted entries and the successor's start tree
Only the last accepted owner of a path
may supersede it, with explicit serialized handoff
For a fix freeze the new result from the task's recorded START_TREE (or a
verified recorded tree containing a deleted entry), not blindly from a prior
result that already lacks it
Compare only owned entries, retaining predecessor/sibling accepted entries when
composing the fixed result, then use `--trees` from the previous reviewed TO_TREE
to that fixed tree; keep the original task scope, never include siblings
Ledger fix tree identities and review ID instead of commit ranges

On resume first recover the recorded worker/check/review IDs, including live
ones, without duplicate dispatch or resetting spent rounds
Revalidate repository, branch, pinned HEAD, plan revision, object availability,
path ownership and current owned entries, checks and package/review identity
HEAD equality alone never proves acceptance: changed files invalidate prior
checks/verdicts for that content, requiring current checks and review
For a recorded controller commit, apply [commit recovery](#compose-and-commit-shared-work)
before treating its HEAD transition or hook edits as unexpected
Missing objects, overlaps, unexpected writes/HEAD or unverifiable evidence mean
stop and preserve edits, packages and receipts, not merge recovery or cleanup
A complete shared task needs its accepted snapshot, not commits past BASE

### First-run workspace and preflight

Use superpowers:using-git-worktrees as the workspace decision owner
Apply the approved repository → task checkout/branch mapping, one dedicated
copy per affected repository by default, reusing verified matching task copies
Preserve an existing valid run before any new setup; do not create a second
plan worktree just because execution starts
Plan approval is not in-place approval: an exception names that repository and
checkout explicitly and grants no exception for auxiliary repositories
Never switch the main checkout's branch by default, or implement on main/master
or the configured default branch without explicit consent
Record the skill's per-repository identity/base/existing-copy/setup/baseline
record and creation receipt (or reused, not owned) in the ledger
Preserve dirty work, untracked files and shared index; do not relocate foreign
work or treat it as yours, and report baseline failures as baseline
Keep local spec/plan accessible by verified absolute paths, not committed copies
For a session worktree get `/move <path>` before dispatch, or give every worker
absolute file paths plus `cd "<target>" && …` on EVERY shell call (`task` has no cwd)

### Ownership before dispatch

Default to isolated parallel waves: each worker has an exclusive task checkout
A single sequential writer in the dedicated plan checkout remains exclusive
when the previous task is committed and its writer has stopped
A replacement may inherit exclusive ownership only after the prior writer has
stopped and its checkout, baseline, outstanding scope and handoff are verified
Multiple live writers in one checkout OR multiple scopes left uncommitted
together require shared mode selected before the first dispatch for that plan
checkout, including all replacements, escalation and task/wave/final fixes
A task needing an individual commit must be isolated up front
Never silently convert an active run or mix merge-based and uncommitted waves
If topology must change or ownership overlaps/is ambiguous, pause and preserve
edits until the mapping and ownership are resolved

Before writes, ledger and repeat in EVERY initial/follow-up assignment:

- `Ownership: exclusive | shared`, canonical checkout and named owner
  (exclusive sole writer; shared worker plus controller commit owner)
- Exact allowed repository-relative paths and resource boundaries, with disjoint
  concurrent files/ports/DB/cache; serialize dependencies and same-file tasks
- Pinned full HEAD and, for shared, starting tree plus clean/absent owned-path
  intake evidence, including index/working-tree/untracked state
- Verified handoff after freezing the prior result before same-file successors
- Named covering commands, timing and report path
- Exclusive: selective commits via `help://eval/commit` unless explicit no-commit
- Shared: explicit no commit, index writes/staging, branch changes, stash, revert,
  merge, rebase or push; controller reviews the actual proposed content and
  selectively commits after required checks and independent acceptance

Do not accept unrelated existing changes on owned paths or infer authorship
from a path alone; reconcile brief, baseline, worker report and selective draft
Missing or contradictory ownership is NEEDS_CONTEXT before writes, even when
an old brief unconditionally says to commit
Workers never push in either mode

Read the plan once, Global Constraints and named spec; create a todo per task.
Before Task 1 ledger a scan TABLE: one row per shared-file/interface task pair
(produces vs consumes and finding), plus one row per task for its internal
agreement (tests/code/files). Check contradictions with Global Constraints and
mandates the review rubric considers defective. Rule on each conflict against
the spec before execution, beside its row. A clean assertion without rows is not
a scan. From that table ledger both:

- **Review list:** `Task <N>: review per-task — <class>` when explicitly marked
  per-task or high-risk: security/auth, concurrency, persisted format/migration,
  money, destructive operation, or interface consumed by ≥2 later tasks.
  Otherwise `Task <N>: review at final`. Add per-task review mid-run for
  correctness/scope concerns, BLOCKED, or 100+ implementer turns.
- **Waves:** `Wave <K>: tasks <N>, ...`, plan order, maximum three independent
  tasks, all Consumes produced in earlier waves. Shared files (including
  manifests/lockfiles/changelogs/barrels) and runtime resources (port/DB/cache)
  mean separate waves. Tracked uncommitted changes force sequential execution;
  untracked files do not, but can block a merge. Batch small same-shape edits
  into one brief/implementer/review; retain distinct tasks needing judgment/tests.

## Agent Selection

Use the shared named-seat table and routing policy above. Default implementer:
`sdd-implementer`; rounds 1–2 resume it, round 3/BLOCKED takeover uses a fresh
`sdd-escalation-implementer`. A strongest-seat first implementation needs a
ledger ruling and explicit “first implementation, no report/findings; start
from brief”. Never omit seat contracts by using bundled `task`/`reviewer`.
Every task item needs task-specific one-line `solutionSpace`. For listed task
reviews use `effort: "hi"` only if `task.enableEffort` is on (bounded by
`task.maxEffort`); name the risk class. Host model configuration is operator-owned.

## The Task Loop

### 1. Dispatch the implementer

Record full BASE (`git rev-parse HEAD` in plan checkout) before dispatch/copy
creation; all tasks in a wave share it, including local unpushed commits.
For each repository record its own agreed branch/BASE. Before setup/dispatch,
verify every task copy's exact HEAD, repository and branch against BASE;
stale/diverged/uncertain copies hit using-git-worktrees' checkout-base stop,
never automatic repair.

`bash scripts/task-brief PLAN_FILE N` by its absolute path, from the plan
working tree, prints a unique brief. Dispatch with [implementer-prompt.md](implementer-prompt.md):
project fit; brief (“read first — requirements, exact values verbatim”); only
needed earlier interfaces/rulings and ambiguity resolutions; report path
(`task-N-brief.md` → `task-N-report.md`); scoped commands/timing/evidence and
shared assignment contract. Never paste session history, duplicate exact
brief values, or tell workers to read the whole plan. Include pointers to
parked findings in touched areas. Workers do not dispatch helpers or reviewers.

Adapt each prompt template to the active schema under shared Subagents:
batch uses one call with nonempty `context`; flat uses one call per role with
shared requirements in each assignment, no `context`, `tasks` or `wake`.
If `steps` replaces `task`, use one element containing the complete assignment,
not both fields. Send independent flat calls together, without awaiting the
first; if unsupported, stop the wave, explain, and leave settings unchanged.
Batch delivery defaults to actionable `each` where supported. On a partial
launch retain accepted IDs and recover only missing work, never resend accepted
assignments. Ledger actual returned agent ID immediately, not a follow-up job ID:
`Task <N>: dispatched (BASE <base7>, implementer <id>[, worktree <absolute path>])`.
Rounds 1–2/context answers use `write agent://<id>`; both `Delivered` and
`Queued ... (was parked; revived)` are success. Only a write error permits a
fresh implementer: ledger `re-dispatched (implementer <new id>[, worktree ...])`.

**Exclusive isolated waves of ≥2 (default):** one native git worktree/task;
never task isolation
Shared waves use the agreed plan checkout and ownership boundaries above,
without per-worker copy creation, merges or per-worker cleanup
For exclusive waves, from plan
checkout, with frozen BASE, create each via
`omp worktree add -b "sdd/<plan>/task-<N>" ~/.omp/wt/"<repo>-<plan>-task-<N>" "$BASE"`.
`<plan>` is the plan basename without `.md`. Immediately ledger successful
creation: `Task <N>: created worktree (path <canonical absolute path>, repository
<canonical git common dir>, branch <branch>, command/result <successful creation>)`.
Failed/preexisting copies get no receipt; recovery revalidates, never invents it.
Even with ovnfs on PATH use native worktrees in the plan repository. If a task
used ovnfs anyway, `git fetch <its path> sdd/<plan>/task-<N>:sdd/<plan>/task-<N>`
before EVERY review package and merge; never ovnfs apply. Removal uses finishing's
ovnfs ownership, clean-state and session-cwd gates or preserves copy and branch.

Run install/setup in every new copy even after cloning. Recreate cloned
in-project virtualenvs: their absolute paths can run the plan checkout's code.
Use the new venv's interpreter/pip, verify package resolution from outside cwd
(e.g. `/`), require paths inside the task copy. Record post-install
`git -C <worktree> status --porcelain` as baseline, not worker changes.
One-task exclusive waves run in the verified plan checkout
Every initial, replacement, escalation, task/wave/final-fix and context-answer
assignment repeats the ownership fields above without changing the run mode
Until merged, every exclusive implementer/replacement/
escalation/reviewer/re-review dispatch names the absolute task checkout and
shell prefix above; reviewers get `Checkout:`. Workers run covering tests;
controller runs integrated suites. Task branch stands for HEAD in packages.
Helpers always run from plan checkout so artifacts survive task-copy removal.

### 2. Handle the report

Apply shared Checks to every result and fix, including handed-off jobs; DONE
alone never proves a required check. Read truncated results before acting.

| Status | Controller action |
|---|---|
| DONE | Exclusive wave: require commits past BASE, clean versus install baseline and no writes in controller checkout; wrong-checkout writes go back with paths; shared: require ownership report, unchanged pinned HEAD, exact owned paths/starting tree, no commit/index operations and named check evidence before snapshot review, never a commit-range assumption; then follow review list |
| DONE_WITH_CONCERNS | Resolve correctness/scope concerns before review, adding per-task review; observations can be noted. Out-of-Files wave edits destroy independence: merge after siblings and run their covering tests too. |
| NEEDS_CONTEXT | Supply context to recorded agent; only write error permits replacement. |
| BLOCKED | Change context/scope/ruling or seat, never identical blind retry. Context → resume; reasoning → fresh escalation; excessive task → split; wrong plan → ledger ruling. Takeover gets prior report path; absent report means explicit first implementation. |

For `review at final`, run the brief's covering check yourself in task checkout,
log to plan workspace, read tail. No named check → cheapest check that can fail
(build/lint/parse), or per-task review. Pass → step 5. Fail → rounds 1–2 resume,
3 fresh escalation, rerun each round; no re-review. Failure after 3 stops/asks.
For `review per-task`, create package then step 3. Answer worker questions fully.

### 3. Review the task

Shared: freeze and package START_TREE → TO_TREE by the shared route above
Supply ownership/scope, RUN_HEAD, both trees, plan revision, check evidence and
package identity to the same task reviewer; a constant HEAD is not an empty task
Exclusive: use `bash scripts/review-package PLAN_FILE BASE HEAD` by its absolute path,
from plan working tree (task branch for HEAD), never HEAD~1: include all commits.
Without bash, redirect commit log/stat/full `git diff -U10` range to one unique
file. Never dispatch without a diff package. Template:
[task-reviewer-prompt.md](task-reviewer-prompt.md). Supply brief/report/package,
verbatim binding Global Constraints/spec values and relationships, risk class,
and task Checkout. Keep process rules in template; no speculative open-ended
work, duplicate test runs on unchanged code, or instructions prejudging findings.
Require full package reading: explicit `:1-3000`, then `:3001-6000`, etc.; bare
read and open-ended `:1-` stop at 300 lines. Raw line ranges recover cut lines.

Read structured `spec_compliance` AND `task_quality`, `findings[].severity`,
`cannot_verify[]`. Resolve every cannot-verify item yourself before completion;
a confirmed gap enters fix loop. Author self-review never replaces independent
review. Validate schema relations: re-review `finding_verdicts` one per dispatched
finding in order; `all_addressed` has no NOT_ADDRESSED or new Critical/Important.
Task `package_gap` needs both verdicts gap with nothing else filled; re-review
gap needs empty finding_verdicts. Mixed gap/verdict or schema-invalid result:
regenerate/check package, re-dispatch, ledger retry; never accept partial verdict.

### 4. The fix loop

Trigger: spec issues, Critical/Important findings, confirmed cannot-verify gaps.
Minor findings → `Task <N>: minor (deferred): <one-liner>` for final triage, not
fix rounds. Rule on plan-mandated/conflicting findings against the spec before
acting; never dismiss because plan says so. Exact reviewer replacement with a
property provable in ONE command may be applied by controller: run proof,
commit in exclusive mode, ledger `Task <N>: applied <finding> — proof: <command/result>`
instead of re-review
Shared mode freezes the amended owned result and records its tree/proof under
that same narrowly eligible route, without an intermediate commit; revalidate
checks and the accepted union before final review/controller commit
All other fixes use workers, not controller edits

Maximum THREE shared review/merge fix rounds/task. Rounds 1–2 message original
implementer with verbatim open findings; round 3 fresh escalation gets brief,
report and findings: “Prior implementer attempted this task [N] times; you own
it now. Read report for attempts.” Every message carries shared assignment
contract, the mandatory ownership fields and named covering tests/timing/evidence
Shared fixes explicitly prohibit commit/index/branch/stash/revert/merge/rebase/push
operations even when an old commit or merge step survives in the brief
Worker fixes, reruns amended-code
tests, appends command/status/output and applicable RED/GREEN to SAME report,
yields short status. Require this evidence before re-review.

Shared: freeze previous reviewed TO_TREE as FIX_FROM_TREE, snapshot the fixed
scope and package FIX_FROM_TREE → FIX_TO_TREE with `--trees`
Carry the same ownership, RUN_HEAD, plan/check/package identities and review ID
Exclusive: freeze previous reviewed HEAD as full FIX_BASE SHA (never moving branch name).
`bash scripts/review-package PLAN_FILE FIX_BASE HEAD` by its absolute path,
from plan working tree, yields scoped package. Dispatch `sdd-rereviewer` using
[re-review-prompt.md](re-review-prompt.md), findings/brief/report/package/Checkout.
Its four-call working budget plus yield (justified fifth allowed) and schema
remain binding. New fix-diff Critical/Important → open list; out_of_scope →
deferred minors, never expands loop. Validate result as step 3. Run any focused
test its evidence says it would run before accepting all_addressed; failure
reopens that finding in this round. Ledger `Task <N>: fix round <R>/3 (<X>
addressed, <Y> open — <one-liners>; commits <a7>..<b7>)` for exclusive work
Shared records `trees <FIX_FROM_TREE>..<FIX_TO_TREE>` and package/review ID instead

Only at cap adjudicate residuals: actual unmet accepted requirement OR mandatory
check → `Task <N>: not accepted — <requirement/check and evidence>`, stop/preserve;
no completion, merge, dependent task, parking, fourth round or extra reviewer.
Wrong/genuinely contested or real nonmandatory findings may be parked with
`Ruling: <evidence scope is satisfied or finding is nonmandatory> — <cost if wrong>`.
No downstream consumer is not grounds to waive accepted scope. No silent discard.

### 5. Complete the task

Require all accepted requirements/checks and clean review or eligible adjudication;
review-at-final requires controller covering pass
Shared: freeze every task scope, including review-at-final tasks after the
controller covering pass; ledger accepted trees and last accepted path owners, then
`complete (trees <START_TREE>..<TO_TREE>, <review/check evidence>)`
Do not merge/rebase task branches, fabricate commits or delete task copies
After every ≥2-task shared wave, compose and verify the accepted union below,
run the integrated suite once and retain the existing one-fix wave gate
The shared wave fixer inherits explicit ownership/scope/start tree and no-commit
rules; recover its live ID/report before any new fix, then rerun the suite
A suite failure after that one fix stops new waves, review and Finish
Exclusive only: wave tasks merge first in plan
checkout: `git merge --no-ff --no-commit "sdd/<plan>/task-<N>"`, run covering tests
on merged tree into workspace log, then `git commit --no-edit` (merge commit).
A refusal before merge starts costs no task round: preserve foreign files, move
only owned obstructing untracked files (ask for foreign ones), selectively commit
or stash only owned tracked changes, retry; no MERGE_HEAD means nothing to abort.

Conflict/merged-check failure → abort merge, ask worker to rebase onto plan
branch, fix, rerun/report with output path. Review and rebase rounds share cap;
ledger `Task <N>: rebased (<conflict | failing test>)`. Round 3 uses fresh
escalation with plan branch/task checkout/conflict or failure. Still stuck at cap:
`Task <N>: merge stuck (...)`, merge other wave tasks, no new wave, stop/ask.
A code-changing rebase of a per-task-reviewed task gets FULL task review again:
package from `git merge-base <plan-branch> sdd/<plan>/task-<N>` SHA to task branch,
not scoped review; use hi effort only when enabled. Failure owned by an already
merged sibling → abort, fix plan checkout first, then retry this task.

Immediately ledger `Task <N>: merged (<sha7>)`. Apply
[finishing Step 6](../finishing-a-development-branch/SKILL.md#step-6-cleanup-workspace)
using successful creation receipt: revalidate canonical path/repository/branch,
registration, clean state and foreign files. Remove only from verified surviving
absolute checkout, never active session cwd; branch only after successful copy
removal and verified unused elsewhere. Missing/mismatched receipt, refusal,
changes or foreign files → preserve BOTH copy/branch, ledger reason, report at
Finish. Never force/prune; merged file content is not cleanup permission.

After EVERY ≥2-task wave's last merge, full suite once on integrated checkout,
workspace log, `Wave <K>: suite pass` or `suite fail (<tests>)`. Failure → ONE
fresh implementer on plan checkout, no other merges while it works. Create
`wave-<K>-fix-brief.md` (failing tests/log/focused command/merge commits, owning
task brief/report if known); use implementer template, `Work from:` plan checkout,
report `wave-<K>-fix-report.md`, shared assignment contract. Ledger `Wave <K>:
fix dispatched (implementer <id>)`. Recovery first recovers that ID/brief/report:
wait if live, answer missing context, process result. Unobservable assignment
blocks, never duplicate; existing fix report/commit with missing suite → run suite.
Controller reruns full suite, ledger `Wave <K>: fix (<tests>; commits <a7>..<b7>)`
and pass or `suite fail (after fix: <tests>)`; latter stops before any new fix,
review, wave or Finish. Preserve evidence if required action cannot run.

Append `Task <N>: complete (commits <base7>..<head7>, <review clean | K
nonmandatory/contested findings adjudicated; accepted requirements and mandatory
checks satisfied | review at final — tests: command, pass>)`, mark todo complete
with other bookkeeping. Next wave waits for all tasks complete/merged; no open
Critical/Important except eligible parked-with-ruling findings at cap.

### Compose and commit shared work

Compose a candidate tree from RUN_TREE, not MERGE_BASE: in a disposable private
index overlay only each path's last accepted blob/mode or deletion
Before integrating, verify current approved entries still match their last
accepted owner/result and no live writer owns those entries
Verify every overlay against the accepted task/fix snapshot and serialized
handoff; never snapshot the entire working tree or real index as the union
Stop all writers before final verification and recheck every approved current
entry against that candidate, retaining foreign staged/unstaged/untracked work
If foreign content affects required checks, isolate the exact candidate for
those checks rather than claiming a contaminated checkout proves acceptance
Record the candidate tree, full history separately, and integrated checks
A changed candidate invalidates its old checks/verdicts without adding rounds

Final shared package: `bash <absolute scripts dir>/review-package --trees PLAN_FILE RUN_HEAD MERGE_BASE_TREE CANDIDATE_TREE`
This reviews all branch work, including commits before RUN_HEAD, while the new
commit contains only RUN_TREE → CANDIDATE_TREE
Pass actual commit history separately; a tree package contains no commit list
After independent final acceptance and closing checks, revalidate the exact
candidate and current owned entries again, with writers still stopped
Record commit intent BEFORE the operation: repo/branch, RUN_HEAD as sole parent,
CANDIDATE_TREE, accepted scopes, checks, package/review IDs and plan revision
Use `help://eval/commit` with a checkout-bound controller draft, selecting only
accepted authored lines; inspect its full candidate against reviewed content
Require the draft's entire resulting tree to equal CANDIDATE_TREE, not merely
a matching path list; mismatches stop rather than silently dropping scope
Commit once per affected repository, unless explicit no-commit instructions
require retaining accepted pending evidence without Finish/publication
Verify the result has exactly one parent RUN_HEAD and tree CANDIDATE_TREE,
then ledger the resulting full commit ID and evidence mapping
The expected proven HEAD transition does not require duplicate review
If the successful controller commit changed the tree, block Finish/publication
and apply [post-hook review](#post-hook-review) immediately or on resume

After an interrupted commit, recover only a provable matching commit from the
recorded intent: current branch/repo, exact sole parent and exact reviewed tree
If HEAD is still RUN_HEAD, revalidate intent, current content and draft before
retrying; never infer success or retry solely from an absent report
Any other HEAD/tree/parent or uncertain result blocks Finish/publication;
preserve work and evidence, with no automatic overwrite, reset or history repair
Repositories have separate records/commits, not cross-repository atomicity

### Post-hook review

This checks new content, not a second opinion or another fix round
Keep the original intent and all terminal, task and wave stops
Require the controller's successful commit result `ACTUAL_SHA` at current HEAD,
unchanged repository, branch, integration base and plan, sole parent `RUN_HEAD`,
stopped writers and verified ownership of the entire `CANDIDATE_TREE` → `ACTUAL_TREE`
delta, where `ACTUAL_TREE` is that commit's tree
Compare the entire delta against recorded hook edits and approved task scope
If the hook did not log edits, independently reproduce its known safe autofix
on isolated reviewed inputs and compare the resulting tree, without asking
first, modifying the checkout or rerunning hooks with external side effects
Owned paths restored to base may reappear; a path match or installed hook alone
is not proof. Any foreign or uncertain change, missing evidence or unexpected
identity stops here with evidence intact, never automatic history repair

Once proven, **do not ask for permission or reopen the plan**, with or without a Goal
Ledger the commit, trees and provenance; apply [Final Review](#final-review)'s
checks, pending recovery and dispatch rules to this commit instead of recomposing
or committing the old candidate. Rerun mandatory checks on the exact committed
content before dispatch. Supply `sdd-final-reviewer` both packages in one request:

- `bash <absolute review-package> PLAN_FILE MERGE_BASE ACTUAL_SHA` for branch context
- `bash <absolute review-package> --trees PLAN_FILE ACTUAL_SHA CANDIDATE_TREE ACTUAL_TREE`
  for the hook delta; `ACTUAL_SHA` guards current HEAD only, never replace the
  ledger's `RUN_HEAD` or original candidate

Bind checks, packages, dispatch ID and verdict to that result; recover rather
than repeat a live or completed review. A failed check or negative verdict
blocks publication: preserve findings and spent rounds, apply terminal rules at
cap, never seek another opinion, start a new fix cycle, amend or commit again
Only after independent acceptance revalidate all identities and owned contents,
record the verified commit mapping alongside the original intent and continue
normal Finish under existing permissions, without another commit or approval
for the review itself

## Final Review

Reapply Setup's terminal → task/interrupted-merge recovery → applicable wave
suite gates before requesting OR accepting review. Then apply shared
[Closing and pending review](../using-superpowers/references/omp-tools.md#closing-and-pending-review):
current closing evidence, current independent verdict/live dispatch recovery,
no duplicates or fallback. Process even negative recovered verdicts normally;
recover an existing fix before any new dispatch. Missing capability blocks new
fixes/reviews, not passive verdict recovery. Preserve pending evidence, not Finish.

When a new review is needed and available, refresh the thinking preflight
and warn of an expected final downgrade without blocking review
Shared: compose the candidate and use the MERGE_BASE_TREE → CANDIDATE_TREE
package above, with RUN_HEAD, scope/ownership, checks, plan revision and actual
history separately; preserve these identities in pending-review recovery
Exclusive: run `bash scripts/review-package PLAN_FILE MERGE_BASE HEAD` by its absolute path,
from plan checkout; MERGE_BASE is branch start (e.g. git merge-base main HEAD).
Dispatch `sdd-final-reviewer`: subagent-driven run, package/spec/plan; every
per-task-reviewed task/class (review seams), every review-at-final task (review
whole task); verbatim deferred-minor/parked, rebased, wave-fix and controller
`applied ... proof:` ledger lines. Carry shared assignment contract and follow
[Final-review criteria](../using-superpowers/references/omp-tools.md#final-review-criteria):
the seat reads the normal URI; only if unavailable supply the needed criteria
from a trusted current-revision copy, not its output layout. If both sources
are missing, `NEEDS_CONTEXT`, no verdict or Finish. If discovered after launch,
preserve package/range/ID and recover the same request, never duplicate it.
Read ENTIRE result,
including Ledger triage, Declined to judge and Mergeable. Each declined judgment
requires `Final: Ruling: <behavior> — <what users get and why it stands or becomes
finding> — <cost if wrong>`; findings join complete list.

Final findings → ONE omnibus `sdd-implementer` fix, implementer template,
complete findings/dedicated report/shared assignment contract/covering commands.
Then exactly ONE scoped re-review via the same package helper and template:
exclusive frozen FIX_BASE..HEAD, shared previous candidate tree → fixed
candidate tree, preserving ownership and accepted-union checks
Adjudicate residuals with breaker's scope rule:
actual unmet requirement/check → `Final: not accepted`, preserve/stop; only
nonmandatory/contested points may be parked with evidence/rulings. No second
fix wave, extra reviewer, or presenting non-acceptance as ready.
[Post-hook review](#post-hook-review) verifies a different committed tree only
and cannot overturn a rejection of the reviewed candidate

## Finish

Reapply shared closing-check gate after final fixes. Before deleting anything,
collect EVERY ledger `Ruling:` in order under “Rulings I made”, with cost if wrong.
Check `git worktree list` and `git branch --list 'sdd/<plan>/*'`: remove leftovers
only by step 5 gates, otherwise report copy/branch and reason, never force.
Carry deferred findings into PR as sanitized symptom/impact/deferral reason;
review complete PR text for private names/IDs/paths/logs before showing or
requesting separate publication approval, never paste raw private ledger.

Shared: complete the verified controller commit mapping above before Finish
Do not perform exclusive task-branch cleanup; plan-workspace cleanup still
requires all finishing receipts and approval gates below
Clean independent final review and integrated fixes →
superpowers:finishing-a-development-branch WITH workspace/ledger still available.
Before removing their checkout copy ledger/creation receipts to verified surviving
checkout, verify readable/complete, record absolute path for ownership gates.
Git history is not ignored ownership evidence. Only AFTER finishing, receipts
no longer needed and no cleanup block/deferral, delete THIS plan's workspace.
If checkout/branch retained, retain workspace/surviving evidence and report paths;
other plan directories remain untouched.

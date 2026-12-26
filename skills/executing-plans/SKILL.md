---
name: executing-plans
description: Use when your human partner approved inline implementation of a plan
---

# Executing Plans

Execute the plan yourself, task by task, in this session: no implementer
subagent per task, no reviewer per task. One fresh-context review of the
whole branch at the end.

**Why inline:** Subagent-driven development pays for a fresh implementer
on every task and a fresh reviewer on each high-risk one, each re-reading the codebase from zero.
Inline execution pays for one context (yours) plus one reviewer at the end.
What it gives up is a fresh context per task and a second pair of eyes per
task. This skill keeps what those two things bought, by other means: the
brief is the spec, the ledger is your memory, TDD is the per-task gate, and
the final reviewer is the second pair of eyes.

**Core principle:** The plan already did the thinking. Execute it exactly,
prove each step with a test you watched fail and then pass, and leave a
record that survives your own forgetting.

**Narration:** between tool calls, narrate at most one short line — the
ledger and the tool results carry the record.

**Continuous execution:** Do not pause to check in with your human partner
between tasks. They approved inline execution to spend less, not to answer
"should I continue?" after every task. Execute all tasks from the plan
without stopping.

**Rulings, not stalls.** Conflicts, ambiguities, plan defects — decide them.
The spec is the binding authority, the plan is its argument, and your
judgment settles what neither answers. Record every decision in the ledger
as `Ruling: <what you decided> — <why> — <what it costs if wrong>`, and keep
going. Deviating from the plan without a ledgered ruling is a decision made
in secret.

Four things require a human decision during implementation: an irreversible or destructive
operation; a security-sensitive action; a side effect outside this worktree
that norms say you ask about first (a merge, a push to a shared branch, a
publish); and a plan so broken that every path forward is a guess. For
those, stop and ask.

## When to Use

- You have a plan from superpowers:writing-plans and your human partner
  approved inline (Native) execution at the handoff
  Inline implementation is exclusive only; a shared run continues through
  superpowers:subagent-driven-development's shared snapshot route, not an
  automatic Native takeover, even when inline execution was approved
- On omp, first identify this plan's own ledger and apply Setup's terminal
  and recovery checks, before branch changes or the new-work guard. Before
  starting fresh or unfinished implementation (including an author fix),
  require the current `task` tool and its named `sdd-final-reviewer` seat as
  described in [Subagents](../using-superpowers/references/omp-tools.md#subagents).
  Missing capability blocks new work, even with inline approval; it does
  not block reading a prior verdict or waiting on an observable dispatch.
- Tasks are mostly independent — the same precondition as
  superpowers:subagent-driven-development.

A fully specified plan makes inline execution transcription plus testing:
it runs well on a mid-tier session model, and the one place the most
capable model earns its cost is the final review, which this skill
dispatches separately. Tell your human partner so when they choose inline.

Prefer superpowers:subagent-driven-development when the plan marks tasks
`**Review:** per-task`, when your human partner wants a review gate on every task, or when the plan is long enough that
its later tasks would run on a compacted context. Inline execution over a
long plan still works — the ledger is what makes it recoverable — but the
last tasks get the least of you.

## The Process

```dot
digraph process {
    rankdir=TB;

    subgraph cluster_per_task {
        label="Per Task";
        "task-start: brief + BASE; read the brief" [shape=box];
        "Work the steps in order: TDD, run every verification, read every output" [shape=box];
        "Step output matches plan's Expected?" [shape=diamond];
        "Plan wrong? Rule and ledger. Code wrong? systematic-debugging" [shape=box];
        "Apply the recorded ownership commit policy" [shape=box];
        "Completion contract met?" [shape=diamond];
        "task-done: run tests, ledger the result; mark todo complete" [shape=box];
    }

    "Setup: worktree, workspace + ledger, read plan + spec, pre-flight scan" [shape=box];
    "More tasks remain?" [shape=diamond];
    "Final whole-branch review (independent reviewer required on omp)" [shape=box];
    "Re-grade, then: Critical/Important → ONE fix pass, each fix RED→GREEN + green suite; Minor → ledger" [shape=box];
    "Final review clean: keep workspace and receipts through finishing" [shape=box];
    "Use superpowers:finishing-a-development-branch" [shape=box style=filled fillcolor=lightgreen];
    "Receipts no longer needed and cleanup not blocked or deferred?" [shape=diamond];
    "Delete only this plan's workspace" [shape=box];
    "Retain workspace and surviving ownership evidence" [shape=box];

    "Setup: worktree, workspace + ledger, read plan + spec, pre-flight scan" -> "task-start: brief + BASE; read the brief";
    "task-start: brief + BASE; read the brief" -> "Work the steps in order: TDD, run every verification, read every output";
    "Work the steps in order: TDD, run every verification, read every output" -> "Step output matches plan's Expected?";
    "Step output matches plan's Expected?" -> "Plan wrong? Rule and ledger. Code wrong? systematic-debugging" [label="no"];
    "Plan wrong? Rule and ledger. Code wrong? systematic-debugging" -> "Work the steps in order: TDD, run every verification, read every output";
    "Step output matches plan's Expected?" -> "Apply the recorded ownership commit policy" [label="yes, last step"];
    "Apply the recorded ownership commit policy" -> "Completion contract met?";
    "Completion contract met?" -> "Work the steps in order: TDD, run every verification, read every output" [label="no - finish the task"];
    "Completion contract met?" -> "task-done: run tests, ledger the result; mark todo complete" [label="yes"];
    "task-done: run tests, ledger the result; mark todo complete" -> "More tasks remain?";
    "More tasks remain?" -> "task-start: brief + BASE; read the brief" [label="yes"];
    "More tasks remain?" -> "Final whole-branch review (independent reviewer required on omp)" [label="no"];
    "Final whole-branch review (independent reviewer required on omp)" -> "Re-grade, then: Critical/Important → ONE fix pass, each fix RED→GREEN + green suite; Minor → ledger";
    "Re-grade, then: Critical/Important → ONE fix pass, each fix RED→GREEN + green suite; Minor → ledger" -> "Final review clean: keep workspace and receipts through finishing";
    "Final review clean: keep workspace and receipts through finishing" -> "Use superpowers:finishing-a-development-branch";
    "Use superpowers:finishing-a-development-branch" -> "Receipts no longer needed and cleanup not blocked or deferred?";
    "Receipts no longer needed and cleanup not blocked or deferred?" -> "Delete only this plan's workspace" [label="yes"];
    "Receipts no longer needed and cleanup not blocked or deferred?" -> "Retain workspace and surviving ownership evidence" [label="no"];
}
```

## Setup

Identify this plan's ledger and pass its identity/terminal/recovery gates before
new setup, branch changes or writes; preserve a valid existing run
Use superpowers:using-git-worktrees as the workspace selection owner and apply
the agreed repository → task checkout/branch mapping for every affected repository
Default to a dedicated task copy, reusing a verified matching copy without
creating another plan worktree at execution time
In-place approval explicitly names only that repository/checkout; plan approval
or denied isolation is not an exception
Never switch the main checkout's branch by default or implement on main/master
or the configured default branch without explicit consent
Ledger the skill's per-repository identity, full source HEAD (local commits
included), task branch/verified HEAD, existing-copy checks, dirty state,
setup/baseline results and creation receipt (or reused/host-managed, not owned)
Preserve existing staged/unstaged/untracked work and the shared index; report
baseline failures without attributing foreign changes to this task
Keep spec/plan local, reachable by verified absolute paths across checkouts

Record `Ownership: exclusive | shared`, canonical checkout, named owner, allowed
paths/resources and pinned HEAD before each task/fix; shared also needs starting
tree and clean/absent owned-path intake evidence
Ordinary sequential inline execution is exclusive after the previous task is
committed and its writer stopped; inherit a replacement only after verified handoff
Multiple live writers or multiple scopes left uncommitted together require shared
mode selected before writes for the affected plan checkout, including all fixes
That topology is not supported by this inline task loop: stop before new writes
and continue through superpowers:subagent-driven-development's shared snapshot
route with the recorded ownership, approvals, evidence and spent rounds intact
Never silently switch modes, mix merge-based and uncommitted waves or infer
progress in shared mode from commit counts; preserve edits and stop on ambiguous
ownership, changed baseline or missing evidence before new work
In shared mode no worker commits, index writes/staging, branch changes, stash,
revert, merge, rebase or push are allowed, even if a stale plan step says otherwise
Only the controller selectively commits the reviewed actual content after checks
and independent acceptance; exclusive task commits use `help://eval/commit`,
checkout-bound drafts and task-owned selection, unless explicitly told no-commit
Workers never push in either mode
Carry the same fields in every replacement, escalation, context answer and
task/wave/final fix assignment with named covering checks and ownership report

Conversation memory does not survive compaction. An inline executor that
loses its place re-implements tasks whose commits already exist — the same
failure as a controller re-dispatching them, paid for in your own context.
Track progress in a ledger file, not only in todos. Harness todos are a
live view; the ledger is the record.

The workspace and ledger are shared with superpowers:subagent-driven-development
— same directory, same format — so a plan can change executors mid-flight
and the new one resumes from the same ledger.

- Each plan owns a workspace: at skill start, run
  `bash ../subagent-driven-development/scripts/sdd-workspace PLAN_FILE` by its
  absolute path, from the working tree you're executing in — it
  prints the plan's git-ignored directory
  (`<repo-root>/.superpowers/sdd/<plan-basename>/`), home to every
  artifact for THIS plan: ledger, briefs, review packages. Another plan's
  directory is never yours to read or write.
- Check for this plan's ledger at `<workspace>/progress.md`. If its first
  line names your plan file, check for `Final: not accepted` or any
  `Task <N>: not accepted` before any task recovery or dispatch. Either
  entry is terminal even when every other task is `complete`: preserve the
  workspace/evidence, report the unmet requirements/checks, and stop without
  another task, final reviewer or fix cycle. Only your human partner's
  explicit reopening of the run permits resuming; record that approval in
  the ledger first. Switching executors is not reopening the run and does
  not reset spent review/fix rounds.
  Before recovery can start new work, also honor any `merge stuck` or
  `Wave <K>: suite fail (after fix: ...)` stop under SDD's rules.
  A ledger whose first line names a different plan file is another plan's
  progress: leave it untouched; this plan is a fresh run, subject to the
  new-work guard. Never overwrite or import the foreign ledger.
  For your own ledger, first validate its recorded ownership and mapping
  Preserve prior unambiguous exclusive commit-based runs without migration;
  uncertainty is a stop, not permission to invent a new mode
  Commit-count/branch/interrupted-merge recovery applies only to exclusive
  isolated runs; shared recovery preserves pinned HEAD/starting tree and
  snapshot evidence, never merges, aborts, rebases or infers completion from
  an empty commit range
  Missing or contradictory evidence blocks writes/dispatch without resetting
  rounds or redoing valid setup
  If the recorded run is shared, passively recover its recorded worker/check/
  review IDs and results first: read the whole result, wait on a known observable
  live assignment and never duplicate dispatch; an unobservable ID stays pending
  Then stop automatic inline takeover and direct continuation through
  [SDD shared snapshot record and recovery](../subagent-driven-development/SKILL.md#shared-snapshot-record-and-recovery)
  Preserve accepted uncommitted edits, pinned HEAD/starting tree, snapshot/check/
  review identities, ownership, approvals, terminal stops and spent rounds
  Do not enter this skill's task loop, `task-done`, commit-range Final Review or
  Finish for that shared run; do not launch fixes, reviews or new checks here
  The SDD snapshot route owns outstanding checks and continuation, without
  resetting reviews or rounds or inferring acceptance from unchanged HEAD
  For an exclusive run, recover any SDD task/wave under
  [SDD Setup](../subagent-driven-development/SKILL.md#setup) and
  [Complete the task](../subagent-driven-development/SKILL.md#5-complete-the-task),
  including creation-receipt and finishing Step 6 cleanup gates (preserve
  unknown/changed copies and their branches, never force/prune),
  task-review/merge stops, interrupted merges, and the suite
  gate for each applicable wave of two or more. Changing executors does
  not bypass these gates or authorize fixing a wave failure inline.
  Missing suite evidence requires the outstanding run; an ordinary
  failure uses the existing one-fix policy, an in-flight fix is recovered
  rather than duplicated, and `suite fail (after fix: ...)` stops.
  Only a wave with `suite pass` needs no further wave check; purely
  sequential/inline work requires no wave record.
  Tasks with a `Task <N>: complete` line are DONE — do not redo them.
  Trust their commits and the ledger over recollection. After recovery
  and required checks, resume the first unfinished task subject to the
  new-work guard, or Final Review when implementation is complete
  (including an old self-review without an independent omp verdict).
- Create the ledger with its identity as the first line:
  `# SDD ledger — plan: <plan file path>`.
- `git clean -fdx` will destroy the workspace (it's git-ignored scratch);
  if that happens, recover from `git log`.
- **On omp, resolve the scripts directories first.** The relative paths in
  this skill (`bash scripts/task-start`, `bash ../subagent-driven-development/scripts/…`)
  do not resolve from the repo root, so each script runs by its absolute path,
  and `omp read skill://…` lists the files but gives no filesystem path. Once,
  before the first script, run
  `realpath skill://executing-plans/scripts` and
  `realpath skill://subagent-driven-development/scripts` in the `bash` tool
  and add the printed paths to the ledger, after the identity line, as
  `Executing-plans scripts: <dir>` and `SDD scripts: <dir>`. omp's shell
  resolves `skill://` paths itself (its builtins and in-process coreutils,
  `realpath` and `ls` among them), but an external program gets the literal
  URL, and an extension can turn a command into one: RTK rewrites `ls` into
  `rtk ls`. Use the printed paths everywhere else. Ledger lines are found by
  their prefix, never by position. This ledger is shared with
  subagent-driven-development, which writes only `SDD scripts:`: add
  whichever of the two lines it lacks. Then run each script by its
  absolute path, `bash <dir>/<name>`, from the working tree you're executing
  in (the scripts act on its repository, as git does): `task-start` and
  `task-done` from the executing-plans directory, `sdd-workspace` and
  `review-package` from the SDD one. The invocation lines in this skill
  stay as upstream wrote them.

After recovery gates, before new work run the
[thinking preflight](../using-superpowers/references/omp-tools.md#model-selection-on-omp).
Record reported levels on delivery, including recovered results.

Read the plan once, note its context and Global Constraints, and create a
todo per task. If the plan names a Spec, read that too: the spec is the
authority the plan argues from, and conflicts inside the plan resolve
against it. A plan with no reachable spec gets a ledger note saying so —
rulings made without one are provisional.

**REQUIRED SUB-SKILL:** load superpowers:test-driven-development now,
before Task 1. It governs every step of every task below; a plan whose
steps already say "write the failing test first" does not exempt you
from reading it.

Before Task 1, scan the plan for conflicts between tasks. The plan's
Interfaces blocks tell you where to look: for every task that consumes
what an earlier task produces, one ledger row — the two tasks, what one
produces against what the other consumes, and what you found. Tasks that
share nothing get no row; a plan whose tasks share nothing gets the single
line `Pre-flight: no shared interfaces`. Rule on each conflict a row
surfaces with the spec as the binding authority, record the ruling beside
its row, and start Task 1. Each task's own text is checked when you read
its brief, not here.

## The Task Loop

Everything you print, and every tool result, stays resident in your
context for the rest of the session. Redirect long test output to a file
in the workspace and read its tail; read a brief, not the whole plan.

### 1. Take the task

- Run this skill's `bash scripts/task-start PLAN_FILE N` by its absolute path,
  from the working tree you're executing in. It prints the brief
  path and BASE (the commit the task's range is cut from) in one call.
  Read the brief for every task, including ones you remember from setup:
  what you remember is a summary, the brief has the exact values,
  signatures, and test cases.
- Mark the task's todo in_progress.

Every tool call is a turn that re-reads your whole context. Bookkeeping
rides along with work — a ledger append in the same call as the commit,
never in a call of its own.

### 2. Work the steps

The plan's steps are already in RED-GREEN order; follow them in that
order under superpowers:test-driven-development, loaded at setup. A test
step's code is written first and run first. Watching it fail is a step,
not a formality — a test that passes before the implementation exists is
a finding about the test.

Every step that runs a command has an `Expected:` line. Run the command,
read its output, and compare. Three outcomes:

- **Matches.** Next step.
- **The code is wrong.** Use superpowers:systematic-debugging. Find the
  cause; never patch the symptom to make the step's output match.
- **The plan is wrong** — a step contradicts the spec, an interface from an
  earlier task doesn't match what this task consumes, a command that
  cannot work. Rule on the smallest change that satisfies the spec, ledger
  it as `Task <N>: Ruling: <finding> — <what you decided and why>`, and
  continue. The ruling is carried, not remembered: later tasks that touch
  the same interface read it from the ledger.

Apply the recorded exclusive ownership commit policy, not stale unconditional
commit steps: commits are selective unless explicitly forbidden; BASE cuts the
full range, never `HEAD~1`
A shared run never reaches this loop; preserve its uncommitted changes and use
Setup's SDD snapshot continuation rather than `task-done` or commit-range review

### 3. The completion contract

On omp, apply the shared
[Checks](../using-superpowers/references/omp-tools.md#checks) rule to every
`<handed-off-jobs>` result, regardless of status, including final-review and
fix results. Before accepting a task or fix, await any handed-off mandatory
check and require its command, successful status and relevant output for
the version being accepted. DONE, pending, failed, cancelled or missing
evidence is not success; unrelated background services do not gate acceptance.
Keep the controller's own checks and existing recovery/review gates.

Before a task's ledger line, all of the following are true, with evidence
in this session — not inferred from the diff looking right:

- Every test the brief names exists and ran in this task, and you read
  the output.
- The final test run for the task passed — `task-done` is that run, and
  it writes the command and result into the ledger line.
- Every `Expected:` line in the brief was compared against real output.
- Every deviation from the brief has a `Ruling:` line in the ledger.

**REQUIRED SUB-SKILL:** superpowers:verification-before-completion governs
the claim. If any item is missing, the task is not complete: finish it.

### 4. Complete the task

Run this skill's `bash scripts/task-done PLAN_FILE N BASE -- <test command>`
by its absolute path, from the working tree you're executing in, with the test command the brief names for the whole task. It runs the
tests, keeps the full output in the workspace, prints the tail, and — only
if they pass — appends the completion line to the ledger:

`Task <N>: complete (commits <base7>..<head7>, tests: <command> → <result>)`

A failing run records nothing; the task is not complete. When it records,
mark the todo complete and take the next task.

## Final Review

Before requesting a review or accepting an existing verdict, apply Setup's
own-ledger terminal check, task/interrupted-merge recovery and every
applicable wave suite gate, in that order. All tasks complete is not
proof of `suite pass`. A blocked required action stops here with its
evidence, never at Finish. Executor switches reset no stops or fix rounds.

Apply the shared [closing and pending review rule](../using-superpowers/references/omp-tools.md#closing-and-pending-review):
read only that section for current closing evidence and independent-result
recovery, not the other executor. It applies after final fixes and before
Finish too. When a new review is needed and dispatch is available, refresh
the thinking preflight, warn of an expected final downgrade without blocking
review and create the current package.
Run `bash ../subagent-driven-development/scripts/review-package PLAN_FILE MERGE_BASE HEAD`
by its absolute path, from the working tree you're executing in (MERGE_BASE = the commit the branch started from, e.g.
`git merge-base main HEAD`) and review from the file it prints.

Dispatch the named independent `sdd-final-reviewer` — the whole-branch
review is a judgment task — using
superpowers:requesting-code-review's
[code-reviewer.md](../requesting-code-review/code-reviewer.md), with the
package path, the plan and spec paths, the plan's Review Focus section
verbatim if it has one (the input classes and failure modes the plan's
tests do not exercise — the reviewer checks each deliberately), and a
pointer to the ledger's `Ruling:` lines so it can weigh the calls you
made. Use the native named-seat model routing below. This is the one fresh
context the whole run buys. Do not
skip it, and do not replace it with your own read of the diff.

**On omp:** dispatch `sdd-final-reviewer`, the whole-branch reviewer this
plugin ships, not the bundled `reviewer` or `task` agent. For model selection,
see [Model selection on omp](../using-superpowers/references/omp-tools.md#model-selection-on-omp). Give it the
inputs above and say the plan ran inline, with no task reviewed, so it
checks every change rather than only cross-task seams. Name every task the
plan marks `**Review:** per-task`, with its class, so it goes deepest
there. Adapt the dispatch under shared
[Subagents](../using-superpowers/references/omp-tools.md#subagents): batch needs
nonempty `context`; flat has no `context`, `tasks` or `wake` and includes shared
requirements in the assignment. If `steps` replaces `task`, use one complete
assignment element, never both fields. Preserve role, `solutionSpace` and IDs;
recover a partial launch without resending accepted work.
Follow [Final-review criteria](../using-superpowers/references/omp-tools.md#final-review-criteria):
normal URI first, no pasted rubric while accessible; otherwise supply only the
needed criteria from a trusted current-revision copy. The seat's own `<output>`
still governs. With neither source, stop `NEEDS_CONTEXT`, no verdict or Finish;
if discovered after launch preserve package/range/ID and recover that same
request without another reviewer. Its result has findings with
severities, a `### Ledger triage` over the `Ruling:` lines you
passed (a line it marks fix-before-merge is a finding like any other), a
`### Declined to judge` list, and **Mergeable:**, in that order. The task
result signals truncation with `<preview full-output="agent://<id>">`,
not a character threshold. Those sections come last, so always read the
whole final result at `agent://<id>` — the id exactly as the result reports
it — before sorting any finding, even if a summary or structured field
is available.

The reviewer starts in the session's cwd — the `task` tool has no `cwd`
argument. If the plan runs in a worktree made with `omp worktree add` and
your human partner has not run `/move <path>`, it would read and run `git`
in the ORIGINAL checkout. Get `/move` first. If you cannot, put the
worktree's absolute path in the dispatch and tell the reviewer to use
absolute file paths and prefix each shell call with `cd "<absolute worktree path>" && …`.

Sort the findings before you act on any of them. The reviewer's severity
labels are advice; the gate is yours. Its "Declined to judge" list is
yours too: every line there is a ruling you make and ledger, exactly like
a plan conflict — `Final: Ruling: <behavior the reviewer set aside> —
<what a reasonable person using this software gets, and why that stands
or why it is now a finding> — <cost if wrong>`. Re-grade first, by effect: the
spec is a vision document, and a finding's grade is what a reasonable
person using this software gets if it ships, not whether the spec names
the input that triggers it — a reviewer who set a finding at Minor
because the spec was silent has graded the spec, not the effect. Then:

- **Critical and Important** enter the fix pass.
- **Minor** goes to the ledger as `Final: minor (deferred): <one-liner>`
  and to your final message under "Deferred minors". Minors never enter
  the fix pass, and never become rulings — a ruling is a decision about a
  conflict, not a note that you declined a polish suggestion.

Fix the Critical and Important findings yourself — you are the
implementer here — in ONE pass. Each fix is verified by TDD, not by a
second reviewer: write the test that reproduces the finding, watch it
fail, make it pass, then run the whole suite. Record each in the ledger as
`Final: fixed <finding> — <test name> RED→GREEN, suite <N>/<N>`. A fix
without a test that failed first is not verified; a suite that is not
green after the pass means the pass is not over. Do not dispatch a
re-review: it would re-read a diff whose covering tests already answer
"addressed" and whose suite run already answers "broke nothing".

A finding you decide not to fix is a ruling — `Final: Ruling: <finding> —
<why the code stands> — <cost if wrong>` — and reaches your human partner
in the rulings list. There is no second fix pass.

## Finish

Before you delete anything, collect every ledger line containing
`Ruling:` into your final message under "Rulings I made", in the order you
made them, each with what it costs if wrong, and every `minor (deferred)`
line under "Deferred minors". Both lists are exhaustive. Your final
message is the only place the decisions you took on your human partner's
behalf — and the findings you chose not to act on — reach them.

Reapply the closing-check gate after final fixes and before Finish.
Carry genuinely deferred findings into the PR as a sanitized summary,
with the safe symptom, impact and reason for deferral, without internal
repository names, session IDs, transcript or workspace paths, private logs or
raw ledger excerpts. Review the complete PR text for sensitive data before
showing it or requesting separate approval to publish it.

When the final review is clean and its fixes are committed, use
superpowers:finishing-a-development-branch **with this plan's workspace and
ledger still available**. Before removing a checkout that contains them,
copy this plan's ledger and creation receipts to a verified surviving
checkout and verify they remain readable and complete there; record that
absolute path and use it for finishing's ownership gates. Git history
cannot replace ignored, uncommitted ownership proof.

Only after finishing, when its receipts are no longer needed and cleanup
is neither blocked nor deferred, delete this plan's workspace directory.
If finishing preserves a checkout or branch, retain the workspace and
surviving evidence for later cleanup and report their paths. Sibling
directories belong to other plans; leave them alone.

## Common Rationalizations

| Excuse | Reality |
|--------|---------|
| "I remember what Task N says" | You remember a summary. The brief has the exact values. Read it. |
| "The plan's code is right, skip watching the test fail" | A test you never saw fail proves nothing. It is one step. Run it. |
| "I'll run the full suite at the end instead of per step" | Per-step runs are how you learn which step broke it. The end-of-task run is the contract, not a substitute. |
| "The plan is wrong here, I'll just do the right thing" | Do the right thing and ledger the ruling. Unledgered deviation is a decision made in secret. |
| "I'll write the ledger lines after a few tasks" | Compaction does not wait for a convenient moment. One line per task, in the same message as the commit. |
| "Let me check in before the next task" | They approved execution. Do not ask again unless a documented stop applies. |
| "I read my own diff carefully; the final reviewer is redundant" | Same author, same blind spots. The reviewer is the only fresh context this run buys. |
| "Tests should pass, the change was trivial" | "Should" is not evidence. The contract requires the command and its output. |
| "Subagents are slow and expensive, I'll skip the final review too" | Inline already removed the per-task reviewers. One review of the whole branch is the floor, not the ceiling. |
| "The reviewer said Minor, so it's Minor" | The label graded the spec's silence. Grade what the person gets. Re-grade, then gate. |
| "The fix is obvious, no need for a failing test first" | The failing test is the only proof the finding was real and is now gone. Without it you have a diff and a hope. |
| "I'll fix the minors too while I'm in there" | Every minor you fix is a test, a fix, and a suite run your partner did not ask for. Ledger them; your partner decides. |

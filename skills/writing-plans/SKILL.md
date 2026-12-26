---
name: writing-plans
description: Use when you have a spec or requirements for a multi-step task, before touching code
---

# Writing Plans

## Overview

Write implementation plans for an engineer who has not seen this codebase or this spec. Assume they write idiomatic code in the project's language once they know the exact interface and the exact test, and that they will make a reasonable choice wherever the plan leaves one open. What they cannot know is what you decided: which files, which names and signatures, which values from the spec, which tests prove each task. Document those. Give them the whole plan as bite-sized tasks. DRY. YAGNI. TDD. Frequent commits.

**Announce at start:** "I'm using the writing-plans skill to create the implementation plan."

**Context:** superpowers:using-git-worktrees owns selection for every affected
repository, at approval and execution alike
Agree one repository → task checkout/branch mapping before implementation;
reuse a verified matching task copy rather than creating a second plan worktree
Keep design and plan local, not committed, and pass verified absolute paths
when the executor or worker runs in another checkout

**Save plans to:** `docs/plans/YYYY-MM-DD-<feature-name>.md`
- (User preferences for plan location override this default)

## Scope Check

If the spec covers multiple independent subsystems, it should have been broken into sub-project specs during brainstorming. If it wasn't, suggest breaking this into separate plans — one per subsystem. Each plan should produce working, testable software on its own.

## File Structure

Before defining tasks, map out which files will be created or modified and what each one is responsible for. This is where decomposition decisions get locked in.

- Design units with clear boundaries and well-defined interfaces. Each file should have one clear responsibility.
- You reason best about code you can hold in context at once, and your edits are more reliable when files are focused. Prefer smaller, focused files over large ones that do too much.
- Files that change together should live together. Split by responsibility, not by technical layer.
- In existing codebases, follow established patterns. If the codebase uses large files, don't unilaterally restructure - but if a file you're modifying has grown unwieldy, including a split in the plan is reasonable.

This structure informs the task decomposition. Each task should produce self-contained changes that make sense independently.

## Task Right-Sizing

A task is the smallest unit that carries its own test cycle and review scope
(exclusive commit range or shared snapshot, as selected before dispatch)
When drawing task boundaries: fold setup,
configuration, scaffolding, and documentation steps into the task whose
deliverable needs them; split only where one task could be rejected
while its neighbor stands. Each task ends with an
independently testable deliverable.

Tasks that share no file and no interface can run in parallel under
subagent-driven-development. Where a shared file is avoidable, keep it in
one task.

## Review Marks

Every task is reviewed in the whole-branch review at the end of the plan.
A task also gets its own fresh reviewer when a shipped mistake there is
costly or hard to see in a whole-branch diff: security or authentication,
concurrency, a data migration or persisted format, money, a destructive
operation. Mark such a task under its heading, naming the class:

`**Review:** per-task — concurrency`

Leave every other task unmarked.

## Step Granularity

**Each step is one action with a checkable result:**
- "Write the failing test" - step
- "Run it to make sure it fails" - step
- "Implement the minimal code to make the test pass" - step
- "Run the tests and make sure they pass" - step
- "Commit if Ownership: exclusive permits it; otherwise report the frozen scope" - step

## Plan Document Header

**Every plan MUST start with this header:**

```markdown
# [Feature Name] Plan

**Goal:** [One sentence describing what this builds]

**Architecture:** [2-3 sentences about approach]

**Tech Stack:** [Key technologies/libraries]

**Spec:** [path to the spec/design doc this plan implements — the plan
argues from the spec, so the spec travels with it; executors read both]

## Global Constraints

[The spec's project-wide requirements — version floors, dependency limits,
naming and copy rules, platform requirements — one line each, with exact
values copied verbatim from the spec. Every task's requirements implicitly
include this section.]

## Review Focus

[The five input classes or failure modes the spec implies but no task's
tests exercise that are most likely to bite a person using this software
— one line each, naming the input or condition and the behavior a
reasonable person would expect, most likely first. The spec is a vision
document: it says what the software must do, not everything it will
meet, and its silence on an input is not permission for that input to
break the program. Write the list here, once, with the spec in front of
you. Then, for each line, add the test that pins it to the task that
owns the code, in that task's own step style.]

---
```

## Task Structure

````markdown
### Task N: [Component Name]

**Review:** per-task — [class; this line only on a task Review Marks covers]

**Files:**
- Create: `exact/path/to/file.py`
- Modify: `exact/path/to/existing.py`
- Test: `tests/exact/path/to/test.py`

**Interfaces:**
- Consumes: [what this task uses from earlier tasks — exact signatures]
- Produces: [what later tasks rely on — exact function names, parameter
  and return types. A task's implementer sees only their own task; this
  block is how they learn the names and types neighboring tasks use.]

- [ ] **Step 1: Write the failing test**

```python
def test_specific_behavior():
    result = function(input)
    assert result == expected
```

- [ ] **Step 2: Run test to verify it fails**

Run: `pytest tests/path/test.py::test_name -v`
Expected: FAIL with "function not defined"

- [ ] **Step 3: Implement `function(input: InputType) -> ResultType` in `exact/path/to/file.py`**

One line on the approach when the signature and the test leave a choice
(which library call, which data structure); a code block only for an
algorithm they do not determine.

- [ ] **Step 4: Run test to verify it passes**

Run: `pytest tests/path/test.py::test_name -v`
Expected: PASS

- [ ] **Step 5: Complete according to ownership**

The dispatch must supply `Ownership: exclusive | shared`, checkout, owner,
allowed paths and pinned HEAD, plus starting tree for shared work
Missing or contradictory ownership means NEEDS_CONTEXT before writes
In shared mode, run the named checks and report owned paths/changes and
baseline identity; do not commit, stage, switch, stash, revert, merge, rebase or push
The controller obtains review on the actual proposed content and selectively
commits after acceptance; this replaces any stale unconditional commit step
In exclusive mode, unless explicitly told not to commit, follow the selective
commit procedure below; workers never push in either mode

Read `help://eval/commit`. In `eval`, bind the draft to the task's checkout
when it differs from session cwd: Python uses
`d = await commit.draft(repo="<absolute task checkout>")`; JavaScript uses
`const d = await commit.draft({ repo: "<absolute task checkout>" })`.
Omitting `repo` is valid in the target session
cwd, including after `/move`. Shell `cd` does not change session cwd.
Inspect the draft and select only task-owned changes, leaving foreign lines
in the original checkout and the shared index untouched, then
`await d.commit("Add specific feature")`. Do not stage in the shared
index or substitute a shell git commit.
````

## Closing Checks

After the last task, add a plan-level `## Closing Checks` section with
every required integrated verification: exact command, expected output and
checkout/scope. Both execution controllers run these before final review,
record command, exit status, relevant output and current HEAD/plan revision,
and rerun checks invalidated by final fixes or recovery without current
evidence. Failure blocks acceptance; a reviewer still verifies independently.
Use `## Author Notes` for optional plan-author self-review or handoff prose,
not mandatory checks. Neither footer belongs in the last implementer's brief.

## What a Step Contains

A step is done when the implementer can write exactly one reasonable thing
from it. That is the whole requirement: unambiguous, not complete. Each kind
of step carries what makes it unambiguous and nothing more:

- **A test step:** the test's name and its assertions, as code, with the
  spec's exact values in them.
- **A code step:** the exact signature (name, parameters, return type), the
  file it lives in, and the specific values the spec pins. The implementer
  writes the body. A body appears only for an algorithm the signature and
  tests do not determine, or for exact copy the spec fixes.
- **A verification step:** the command to run and the output that means it
  passed.
- **A reference to another task:** that task's Interfaces block says what
  to use; the plan does not repeat that task's code.

A plan is the set of decisions the implementer cannot make alone. A plan
longer than the code it describes has written the code instead. Lines that
decide nothing ("TBD", "handle edge cases", "add appropriate validation",
"write tests for the above", a type or function no task defines) are the
opposite failure, and the self-review catches both.

## Self-Review

After writing the complete plan, look at the spec with fresh eyes and check the plan against it. This is a checklist you run yourself — not a subagent dispatch.

**1. Spec coverage:** Skim each section/requirement in the spec. Can you point to a task that implements it? List any gaps.

**2. Step scan:** Every step must let the implementer write exactly one reasonable thing, and no step may carry more than that: a line that decides nothing is a gap, a function body the signature and tests already determine is a transcript. Fix both.

**3. Type consistency:** Do the types, method signatures, and property names you used in later tasks match what you defined in earlier tasks? A function called `clearLayers()` in Task 3 but `clearFullLayers()` in Task 7 is a bug.

**4. Review Focus:** For each input class or failure mode the spec implies, is there a task whose tests exercise it? The five uncovered ones most likely to bite a person go in the Review Focus section, and each line there gets its test added to the owning task. An empty section means you checked and found none, not that you skipped the check.

**5. Proportion:** Compare the plan's length to the spec's. A plan several times longer than the spec it implements is a transcript of the program, not a plan. If code blocks are most of the document, replace bodies with signatures, test names and assertions, and check that each step is still unambiguous.

**6. Review marks:** Every task touching security, authentication, concurrency, a data migration or persisted format, money, or a destructive operation carries a `**Review:** per-task` mark; no other task does.

If you find issues, fix them inline. No need to re-review — just fix and move on. If you find a spec requirement with no task, add the task.

## Execution Handoff

After saving and self-reviewing the plan, choose the execution method
yourself, unless your human partner already named one:

- **Subagent-driven** (superpowers:subagent-driven-development) - A fresh subagent implements each task, independent tasks run in parallel in their own worktrees, the tasks marked `**Review:** per-task` get a fresh reviewer each, and one whole-branch review at the end covers every task. Fastest for several tasks whose interfaces the plan settles; costs a fresh context per task.
- **Native** (superpowers:executing-plans) - I implement every task myself in this session, the way this harness runs work, then one fresh reviewer on the most capable model checks the whole branch. Cheapest, and fastest for a few small tasks; no independent review until the end. Runs well with a mid-tier session model, since the plan carries the design.

A plan with any `**Review:** per-task` mark runs Subagent-driven unless your
human partner says otherwise: Native has no task reviews. If you still
choose Native, name the marked tasks in the approval and say they get no
review before the final one.

On omp, both methods require `task` and the named `sdd-final-reviewer`.
If either is unavailable, report that execution is blocked; do not offer
Native as a workaround. Approval changes who implements, not who reviews.

Then ask for ONE approval that covers everything they have not approved
yet: the design document when this plan came straight from brainstorming,
the plan, the method, and where the work runs. Do not ask them to pick the
method; name the one you chose and why, and they can swap it in the same
reply
Name the per-repository mapping from superpowers:using-git-worktrees:
a dedicated task worktree by default, or a verified matching existing copy
An in-place exception requires explicit approval naming only that repository
and checkout; plan approval alone is not that exception
Name existing changes, preserve them and the shared index, and report baseline
failures; creation denied means stop, not switch to in-place work
Use the host-managed procedure when applicable, otherwise the skill's OMP/fallback
procedure; arrange `/move` or absolute paths and per-call shell prefixes

**"Design: `<absolute local spec>`. Plan: `<absolute local plan>`, <N> tasks
I'll run it <method>, because <task/interface/risk reason>
Workspaces: <repository → dedicated or verified matching checkout/branch, one per repository>
Calls I made for you: <the decisions marked as your call, one line each>
Approve the design, plan, method and mapping, or tell me what to change"**

Leave out the Design line when there is no new design document, and the
calls line when you made none. When they already named the method, use
theirs and say so instead of the because-sentence. Wait for that one
answer. If they change the design, update both documents before you ask
again; if they change only the method or the workspace, start with theirs.

**Once approved, Subagent-driven:**
- **REQUIRED SUB-SKILL:** Use superpowers:subagent-driven-development

**Once approved, Native:**
- **REQUIRED SUB-SKILL:** Use superpowers:executing-plans

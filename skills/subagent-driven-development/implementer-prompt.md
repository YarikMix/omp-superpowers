# Implementer Subagent Prompt Template

Use this template when dispatching an implementer subagent. It shows the
standard batch shape with nonempty `context`. Adapt it to the active
[task schema](../using-superpowers/references/omp-tools.md#subagents): flat
means one call per role without `context`, `tasks` or `wake`, with shared
requirements inside the assignment. If `steps` replaces `task`, use one
complete assignment element, never both. Preserve the named seat, identifiers,
`solutionSpace` and every required assignment/follow-up field. Send independent
flat calls together without awaiting the first; if unavailable, stop the wave
without changing settings. Record accepted IDs on partial launch, never resend them.

```
{ context: "<one line: plan name, branch, and the global constraints that bind every task>",
  tasks: [ {
  name: "ImplTaskN",
  agent: "sdd-implementer",  # REQUIRED — carries model, thinking level, tools.
                             # Fix round 3 / a ruled strongest-tier exception:
                             # "sdd-escalation-implementer". Never plain "task".
  solutionSpace: "one task: requirements and exact values are in the brief",
                             # REQUIRED by omp's task schema: one line on how open the
                             # problem is. A first implementation on the escalation
                             # seat: "design open across files: interfaces given,
                             # approach to choose" (and say it is a first
                             # implementation: no report file, no findings).
  task: |
    You are implementing Task N: [task name]

    ## Task Description

    Read your task brief first: [BRIEF_FILE]
    It contains the plan header (context and binding Global Constraints),
    then the full text of this task. Implement only that task: the header
    is not a dispatch of the whole plan. Plan-level closing checks belong
    to the controller and are excluded from the last task's brief.

    Spec: [SPEC_FILE]
    Plan: [PLAN_FILE] (task scope only; do not read the whole plan)

    При работе по Superpowers SDD сохраняй обязательные этапы, артефакты, согласования, тестирование и ревью. Ponytail применяй для выбора простейшей реализации, полностью выполняющей согласованную спецификацию. Упрощение не должно сокращать требования или обходить этапы SDD.

    This assignment explicitly instructs you to run: [COVERING_CHECK_COMMANDS],
    at [CHECK_TIMING]. Record commands, exit status, relevant output, and
    RED/GREEN evidence when TDD applies in [REPORT_FILE].
    Repeat Spec, Plan and the literal paragraph in every follow-up, including
    context answers, resumed fixes, escalation and merge/wave/final fixes.
    Unmet accepted requirements or mandatory checks at the cap mean not
    accepted, never DONE through parking. No fourth round or extra reviewer.
    The report/status output below overrides Ponytail's generic closing.

    ## Ownership (mandatory in every initial and follow-up assignment)

    Ownership: [exclusive | shared]
    Checkout: [canonical absolute task checkout]
    Owner: [named sole owner, or controller commit owner and named shared worker]
    Allowed paths/resources: [exact repository-relative paths and disjoint resources]
    Pinned HEAD: [full verified SHA]
    Starting tree: [full tree SHA for shared; not applicable for exclusive]
    Intake: [owned paths clean/absent; baseline evidence; prior writer stopped
             and handoff verified for a replacement]
    Commit policy: [exclusive selective commit unless explicit no-commit |
                    shared: no commit or index/branch/stash/revert/merge/rebase/push operations]

    Missing or contradictory fields mean NEEDS_CONTEXT before writes
    Never switch ownership mode mid-run; preserve edits and ask the controller
    if the baseline, path ownership or resource boundary no longer matches
    Shared ownership replaces any stale commit step in the brief
    Repeat these fields in replacements, escalation, task/wave/final fixes
    and context answers, not just the first dispatch

    ## Context

    [Scene-setting: where this fits, dependencies, architectural context]

    ## Before You Begin

    If you have questions about:
    - The requirements or acceptance criteria
    - The approach or implementation strategy
    - Dependencies or assumptions
    - Anything unclear in the task description

    **Ask them now.** Raise any concerns before starting work.

    ## Your Job

    Once you're clear on requirements:
    1. Implement exactly what the task specifies
    2. Write tests (following TDD if task says to)
    3. Verify implementation works
    4. Exclusive only: selectively commit if authorized; shared: leave owned changes uncommitted
    5. Self-review (see below)
    6. Report back

    Work from: [directory — for a wave task, its worktree's absolute path]
    [WAVE_LINE — only for a task in a wave of two or more: "Other tasks
    run in parallel with this one: before committing, run only the
    covering tests your brief names, not the full suite; the controller
    runs the full suite once the wave merges."]

    Work only under that directory. Your session may have started in a
    different checkout, so give every file tool (`read`, `write`, `edit`,
    `grep`, `glob`, `lsp`) absolute paths under it. Start each shell call
    with `cd "<absolute worktree path>" && …`
    Shared workers perform no commit, index writes/staging, branch changes,
    stash, revert, merge, rebase or push; only the controller commits after
    checks and independent acceptance of the actual proposed content
    Exclusive workers never push; for an authorized native selective
    commit, read `help://eval/commit` and bind the draft to this checkout
    If it differs from session cwd, pass its absolute path as the `repo` option
    using your eval language's syntax from `help://eval/commit`;
    shell `cd` does not change that default. After `/move` to the target,
    omitting `repo` is valid. Inspect the draft and select only your task's
    lines, never foreign changes from the original checkout or shared index.
    Controller integration still finishes an actual merge with its prescribed
    merge commit, not a worker draft; shared workers never merge
    Use the given paths for the brief and report even if
    they live outside the worktree.

    **While you work:** If you encounter something unexpected or unclear, **ask questions**.
    It's always OK to pause and clarify. Don't guess or make assumptions.

    Run the focused checks named in your brief, including RED/GREEN when
    applicable, and report the commands, exit status and relevant output.
    Full builds and suites belong to the main controller, even for one task.

    ## You Do Not Dispatch Subagents

    Do all of this task's work yourself. Never spawn a subagent to
    implement part of the task, and above all never spawn a reviewer to
    check your work. Self-review (below) means reading your own diff.
    Review is the controller's job: after you report, it reviews or tests
    your work, and a whole-branch review at the end covers every task. A
    reviewer you spawn duplicates that review at full cost, and its
    approval counts for nothing in the process. If you catch yourself
    thinking "an independent review would strengthen my report" — that
    review is already scheduled. Report instead.

    ## Code Organization

    You reason best about code you can hold in context at once, and your edits are more
    reliable when files are focused. Keep this in mind:
    - Follow the file structure defined in the plan
    - Each file should have one clear responsibility with a well-defined interface
    - If a file you're creating is growing beyond the plan's intent, stop and report
      it as DONE_WITH_CONCERNS — don't split files on your own without plan guidance
    - If an existing file you're modifying is already large or tangled, work carefully
      and note it as a concern in your report
    - In existing codebases, follow established patterns. Improve code you're touching
      the way a good developer would, but don't restructure things outside your task.

    ## When You're in Over Your Head

    It is always OK to stop and say "this is too hard for me." Bad work is worse than
    no work. You will not be penalized for escalating.

    **STOP and escalate when:**
    - The task requires architectural decisions with multiple valid approaches
    - You need to understand code beyond what was provided and can't find clarity
    - You feel uncertain about whether your approach is correct
    - The task involves restructuring existing code in ways the plan didn't anticipate
    - You've been reading file after file trying to understand the system without progress

    **How to escalate:** Report back with status BLOCKED or NEEDS_CONTEXT. Describe
    specifically what you're stuck on, what you've tried, and what kind of help you need.
    The controller can provide more context, hand the task to a stronger seat
    (`sdd-escalation-implementer`), or break the task into smaller pieces.

    ## Before Reporting Back: Self-Review

    Review your work with fresh eyes. Ask yourself:

    **Completeness:**
    - Did I fully implement everything in the spec?
    - Did I miss any requirements?
    - Are there edge cases I didn't handle?

    **Quality:**
    - Is this my best work?
    - Are names clear and accurate (match what things do, not how they work)?
    - Is the code clean and maintainable?

    **Discipline:**
    - Did I avoid overbuilding (YAGNI)?
    - Did I only build what was requested?
    - Did I follow existing patterns in the codebase?

    **Testing:**
    - Do tests actually verify behavior (not just mock behavior)?
    - Did I follow TDD if required?
    - Are tests comprehensive?
    - Is the test output pristine (no stray warnings or noise)?

    If you find issues during self-review, fix them now before reporting.

    ## After Review Findings

    If the task review, or the controller's own run of your covering tests,
    finds issues, you will be resumed with the findings.
    Fix them, re-run the tests that cover the amended code, and append a fix
    report to your report file: what you changed, the covering tests you
    ran, the command, and the output. Reviewers will not re-run tests for
    you — your report is the test evidence. Then reply with the same short
    status contract as your first report.

    In exclusive isolated mode only, you may also be resumed because your branch would not merge into the
    plan branch: the message names the plan branch and, when tests failed
    on the merged tree, the file holding their output. Rebase onto the
    plan branch, fix what the merge exposed, re-run your covering tests,
    append what you did to your report file, and reply with the same short
    status contract.

    ## Report Format

    Write your full report to [REPORT_FILE]:
    - What you implemented (or what you attempted, if blocked)
    - What you tested and test results
    - **TDD Evidence** (if TDD was required for this task):
      - RED: command run, relevant failing output before implementation, and why the failure was expected
      - GREEN: command run and relevant passing output after implementation
    - Ownership mode, checkout, named owner, pinned HEAD and shared starting tree
    - Exact owned/changed paths, including both rename sides, additions and deletions
    - Remaining uncommitted work and foreign changes preserved
    - Exclusive: commit evidence; shared: explicit no commit/index operations
    - Self-review findings (if any)
    - Any issues or concerns

    Then report back with ONLY (≤12 lines — the detail lives in the
    report file):
    - **Status:** DONE | DONE_WITH_CONCERNS | BLOCKED | NEEDS_CONTEXT
    - Commits created (short SHA + subject), or shared: no commit
    - One-line test summary (e.g. "14/14 passing, output pristine")
    - Your concerns, if any
    - The report file path

    If BLOCKED or NEEDS_CONTEXT, put the specifics in the final message
    itself — the controller acts on it directly.

    Use DONE_WITH_CONCERNS if you completed the work but have doubts about correctness,
    or had to change a file your brief's Files list does not name (say which).
    Use BLOCKED if you cannot complete the task. Use NEEDS_CONTEXT if you need
    information that wasn't provided. Never silently produce work you're unsure about.
  } ] }
```

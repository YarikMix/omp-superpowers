---
name: requesting-code-review
description: Use when completing tasks, implementing major features, or before merging to verify work meets requirements
---

# Requesting Code Review

Dispatch a code reviewer subagent to catch issues before they cascade. The reviewer gets precisely crafted context for evaluation — never your session's history.

**Core principle:** Review early, review often.

In SDD or inline plan execution, the active controller owns review dispatch
and recovery. Use its existing review once per required snapshot; implementers report
back without requesting a duplicate review. Before final review the
controller supplies evidence for the plan's mandatory closing checks
(command, exit status, relevant output, HEAD and plan revision; shared work also
binds repository/branch, ownership/scope, RUN_HEAD and exact reviewed trees), not just
completed tasks. The reviewer independently verifies the change; these
checks do not replace its judgment. Preserve private logs locally and
carry only sanitized genuinely deferred findings into a PR.

## When to Request Review

**Mandatory:**
- After each task on subagent-driven development's review list, and once on the whole branch at the end
- After completing major feature
- Before merge to main

**Optional but valuable:**
- When stuck (fresh perspective)
- Before refactoring (baseline check)
- After fixing complex bug

## How to Request

**1. Select evidence from recorded ownership:**

Exclusive work keeps the commit-range path below
Shared SDD uses the controller's frozen tree package, not an empty BASE..HEAD:
`bash <absolute review-package> --snapshot PLAN_FILE RUN_HEAD START_TREE -- PATH...`
prints the full scoped result tree, then
`bash <absolute review-package> --trees PLAN_FILE RUN_HEAD FROM_TREE TO_TREE`
prints `wrote <unique package>: ...`
Use full exact IDs and the approved exact file list, never the entire dirty tree
Task review starts at its starting tree; fix review starts at the previously
reviewed tree; final review starts at the verified integration merge-base tree
Final candidate starts at RUN_HEAD's tree, retaining earlier branch commits in
final review without replaying them in the controller's one new commit
Carry owner/scope, repository/branch, RUN_HEAD, plan revision, checks and package/
review identity; revalidate contents on resume and before accepting a verdict
HEAD equality alone cannot validate changed uncommitted content
Missing objects/ownership or unexpected changes stop with evidence preserved
For a proven hook change to a shared controller commit, follow
[SDD post-hook review](../subagent-driven-development/SKILL.md#post-hook-review):
the controller automatically requests one verdict on the actual commit with
both the branch package and the hook delta, not a repeat on the old candidate
The controller retains the active executor's commit-intent and recovery gates;
workers never commit shared edits, and no extra review is dispatched here

**Exclusive git SHAs:**
```bash
BASE_SHA=$(git rev-parse HEAD~1)  # or: git merge-base origin/main HEAD
HEAD_SHA=$(git rev-parse HEAD)
```

**2. Dispatch code reviewer subagent:**

Use OMP's `task` tool and the template at [code-reviewer.md](code-reviewer.md).
For SDD, use `sdd-reviewer`, `sdd-rereviewer`, or `sdd-final-reviewer` as
the active executor requires; never substitute a bundled generic seat.
Check the actual tool inventory and named-seat roster before dispatch.
If unavailable, preserve the package, range and pending evidence and stop;
author self-review never replaces an independent verdict. Recover existing
verdicts under the executor's ledger/recovery rules before any new dispatch.

**Placeholders:**
- `{DESCRIPTION}` - Brief summary of what you built
- `{PLAN_OR_REQUIREMENTS}` - What it should do
- `{BASE_SHA}` - Starting commit
- `{HEAD_SHA}` - Ending commit
- Shared templates instead carry evidence kind, RUN_HEAD, FROM_TREE/TO_TREE,
  owner/exact scope, repository/branch, plan revision, current checks and package ID

**3. Act on feedback:**
- Fix Critical issues immediately
- Fix Important issues before proceeding
- Note Minor issues for later
- Push back if reviewer is wrong (with reasoning)

## Example

```
[Just completed Task 2: Add verification function]

You: Let me request code review before proceeding.

BASE_SHA=$(git log --oneline | grep "Task 1" | head -1 | cut -d' ' -f1)
HEAD_SHA=$(git rev-parse HEAD)

[Dispatch code reviewer subagent]
  DESCRIPTION: Added verifyIndex() and repairIndex() with 4 issue types
  PLAN_OR_REQUIREMENTS: Task 2 from docs/plans/deployment-plan.md
  BASE_SHA: a7981ec
  HEAD_SHA: 3df7661

[Subagent returns]:
  Strengths: Clean architecture, real tests
  Issues:
    Important: Missing progress indicators
    Minor: Magic number (100) for reporting interval
  Assessment: Ready to proceed

You: [Fix progress indicators]
[Continue to Task 3]
```

## Common Rationalizations

| Excuse | Reality |
|--------|---------|
| "I'll just review the diff myself instead of dispatching a reviewer" | You're the coordinator — reviewing the diff inline burns the context window you need to keep driving the work. Dispatch a reviewer subagent: the diff and the evaluation live in its context, and only the findings come back to you. |
| "The reviewer needs my whole session history to understand the change" | Hand it precisely crafted context, never your session's history. That keeps the reviewer on the work product, not your thought process. |

## Red Flags

**Never:**
- Skip review because "it's simple"
- Ignore Critical issues
- Proceed with unfixed Important issues
- Argue with valid technical feedback

**If reviewer wrong:**
- Push back with technical reasoning
- Show code/tests that prove it works
- Request clarification

See template at: [code-reviewer.md](code-reviewer.md)

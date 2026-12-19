---
name: finishing-a-development-branch
description: Use when implementation is complete, all tests pass, and you need to decide how to integrate the work
---

# Finishing a Development Branch

## Overview

**Core principle:** Verify tests → Detect environment → Present options → Execute choice → Clean up.

**Announce at start:** "I'm using the finishing-a-development-branch skill to complete this work."

## Step 1: Verify Tests

Run the project's full test suite (`npm test` / `cargo test` / `pytest` / `go test ./...`).

**If tests fail**, report the failures and stop — the menu comes after a green suite:

```
Tests failing (<N> failures). Must fix before completing:

[Show failures]
```

**If tests pass:** continue to Step 2.

## Step 2: Detect Environment

```bash
GIT_DIR=$(cd "$(git rev-parse --git-dir)" 2>/dev/null && pwd -P)
GIT_COMMON=$(cd "$(git rev-parse --git-common-dir)" 2>/dev/null && pwd -P)
# Путь для отчёта; перед удалением проверяем заново по квитанции создания.
WORKTREE_PATH=$(git rev-parse --show-toplevel)
```

This determines which menu to show and how cleanup works:

| State | Menu | Cleanup |
|-------|------|---------|
| `GIT_DIR == GIT_COMMON` (normal repo) | Standard 3 options | No worktree to clean up |
| `GIT_DIR != GIT_COMMON`, named branch | Standard 3 options | Provenance-based (see Step 6) |
| `GIT_DIR != GIT_COMMON`, detached HEAD | Reduced 2 options (no merge) | Externally managed — leave in place |

**On omp, check for an ovnfs checkout too:** `git config --get ovnfs.checkout`
prints the checkout's name inside one and nothing elsewhere. An ovnfs
checkout is a copy-on-write copy of your human partner's folder with its
own private git directory. The table calls it a normal repo
(`GIT_DIR == GIT_COMMON`), but nothing committed in it is in their
repository until it is applied, and the `MAIN_ROOT` lines below fail there
(`fatal: not a git repository`). Present the standard 3 options and carry
out the choice as *In an ovnfs checkout* (end of Step 5) says.

## Step 3: Determine Base Branch

The base branch is whatever this work forked from — usually named in the
plan, the conversation, or the branch's upstream. If it is not already
known, ask: "This branch split from <your best guess> - is that correct?"
Confirm before merging: merging into the wrong base is expensive to undo.

## Step 4: Present Options

**Normal repo and named-branch worktree — present exactly these 3 options:**

```
Implementation complete. What would you like to do?

1. Merge back to <base-branch> locally
2. Push and create a Pull Request
3. Keep the branch as-is (I'll handle it later)

Which option?
```

**Detached HEAD — present exactly these 2 options:**

```
Implementation complete. You're on a detached HEAD (externally managed workspace).

1. Push as new branch and create a Pull Request
2. Keep as-is (I'll handle it later)

Which option?
```

Present the menu exactly as written — concise, with every option coming
from the list above. Discarding the work happens only in response to your
human partner explicitly asking for it (see "If your human partner asks to
discard the work" below). Wait for their answer; the integration decision
is theirs.

## Step 5: Execute Choice

### Option 1: Merge Locally

```bash
# Подставить заново проверенный абсолютный путь основной копии в каждом вызове.
cd "<verified absolute main checkout>" &&
git checkout <base-branch> &&
git pull &&
git merge <feature-branch> &&

# Verify tests on merged result
<test command>
```

If tests fail on the merged result: stop, leave the worktree and branch in
place, and investigate — nothing has been pushed, so the merge is local
and recoverable.

Once the merged result is green: apply Step 6. Delete a worktree's branch
only after successful removal; if the copy is preserved, preserve its branch.
For an in-place branch, verify it is not checked out in any worktree first:

```bash
cd "<verified absolute main checkout>" &&
git branch -d <feature-branch>
```

### Option 2: Push and Create PR

```bash
git push -u origin <feature-branch>
# From a detached HEAD, name the new branch on the remote:
# git push origin HEAD:refs/heads/<new-branch>
```

Before showing or publishing the PR draft, check the title and entire body
for sensitive data. Include genuinely deferred findings only as safe symptom,
impact and reason summaries; omit internal repository names, session IDs,
transcript/workspace paths, private logs and raw ledger excerpts. Keep local
evidence local. Approval to integrate does not approve disclosing private
evidence; obtain separate approval for the exact public text and destination.

Then create the pull/merge request against <base-branch> with the forge's
tooling — its CLI if one is available, or the creation URL most forges
print when you push — following the repo's PR template and conventions if
present, and report the URL to your human partner.

Keep the worktree — your human partner iterates on PR feedback there.

### Option 3: Keep As-Is

Report: "Keeping branch <name>. Worktree preserved at <path>."

### If your human partner asks to discard the work

This path exists only as a response to an explicit request to throw the
work away. Confirm first:

```
This will permanently delete:
- Branch <name> at tip <full-tip-SHA>
- All commits: <commit-list at that tip>
- Worktree at <path>

Type 'discard' to confirm.
```

Record the full tip SHA shown with the commit list as the approved tip; the
exact `discard` response approves only that tip and scope. When it arrives,
apply Step 6 from a verified surviving checkout; resolve all values again
in that shell call. Immediately before checkout removal, compare the current
feature tip with the approved SHA. Immediately before branch deletion,
compare it again. A mismatch at either gate stops cleanup: preserve the
remaining checkout, branch and ownership evidence, show the new tip and
commit list, and request fresh exact `discard` confirmation. A clean status
or an unchanged branch name does not renew approval.

For ovnfs, use only the private-checkout order below, not the branch
commands here. Otherwise apply Step 6; a preserved worktree keeps its
branch even after `discard` confirmation. Delete a removed worktree's
branch only after successful removal, a fresh check that no other
worktree uses it, and the approved-tip comparison immediately before
deletion. Never bypass Git's checked-out-branch safeguards. In a non-ovnfs
normal repo (`GIT_DIR == GIT_COMMON`, for example a branch made in this
checkout), switch away first, then freshly verify branch nonuse and tip:

```bash
cd "<verified absolute in-place checkout>" &&
git switch <base-branch> &&
git worktree list --porcelain &&
# Продолжать только после проверки, что ветка нигде не используется.
test "$(git rev-parse --verify 'refs/heads/<feature-branch>')" = "<approved full-tip-SHA>" &&
git branch -D <feature-branch>
```

### In an ovnfs checkout

`<checkout>` is the name Step 2 printed. Your human partner's repository is
the folder `ovnfs ls` lists as that checkout's SOURCE. Run these from the
checkout, still on `<feature-branch>`: ovnfs applies the checkout's HEAD.

**Option 1:**

```bash
ovnfs apply <checkout> --branch <feature-branch>
```

That makes the checkout's commits `<feature-branch>` in the folder's
repository and changes no file there. Prefix each shell call below with
`cd "<source folder>" && …`: if `git branch --show-current` prints
`<base-branch>` and `git status --porcelain` prints nothing, run `git pull`,
`git merge <feature-branch>` and the tests there, and once they pass,
`git branch -d <feature-branch>`. Otherwise stop and tell your human partner
that `<feature-branch>` is now in their repository and why you did not
merge it. `ovnfs apply <checkout> --branch <base-branch>` while the folder
has `<base-branch>` checked out moves that branch and its index but leaves
the folder's files as they were, so the merge shows there as uncommitted
changes that undo it. Plain `ovnfs apply <checkout>`, without `--branch`,
brings the changes back as uncommitted edits, without the commits.

**Option 2:** as above; the push goes from the checkout.

**Option 3:** report "Keeping branch <name> in ovnfs checkout <checkout>
(<path>). `ovnfs apply <checkout> --branch <name>` puts it in your
repository."

**Discard and checkout removal:** the feature branch lives in the private
repository. Leave it checked out and untouched until the verified disposable
checkout itself is removed; never switch branches or pre-delete private refs.

After Option 1 or exact `discard` confirmation, first recheck this task's
successful `ovnfs new` receipt against the canonical path, source repository
and current feature branch. For discard, compare the private feature tip
with the approved full SHA immediately before removal; a changed tip
requires fresh exact confirmation of the new tip and commit list, not removal.
Verify the session cwd is outside the checkout and its descendants; shell
`cd` is not `/move`. Inspect fresh tracked,
untracked and ignored-file status: remaining changes or foreign/uncertain
files block removal. Inventory private refs (other branches, tags and stash)
and private-only commits/work. Clean status alone
does not prove that private history is disposable: every private-only item
must already be preserved in the source repository or belong to the exact
confirmed discard scope. Unknown origin, extra private work, changed
identity, missing receipt or active cwd means preserve the entire checkout
and all its private branches/refs, and report why. Approval alone is not
ownership or permission to discard unrelated work.

Only after all gates pass, start the removal call from the freshly verified
absolute source folder, with values checked in that call:
```bash
cd "<verified absolute source folder>" &&
ovnfs rm "<verified task-created checkout>"
```
Removal of that disposable checkout also removes its private repository;
there is no separate private branch deletion before or after it. If removal
fails, preserve the checkout and private branch as-is and report the error;
never force cleanup. Do not advise deleting an unverified checkout, and do
not delete source-repository branches as part of this discard path.

## Step 6: Cleanup Workspace

**Runs for Option 1 and confirmed discards.** For ovnfs, use the private
repository gates and removal order above instead of git worktree/branch
commands. Options 2 and 3 always preserve the worktree. `discard` confirms
losing the listed commits, not permission to destroy unknown files or
another workspace.

Ownership requires the successful creation receipt from
[using-git-worktrees](../using-git-worktrees/SKILL.md#creation-receipt):
canonical path, repository and branch created during this task (SDD: in
this plan's own ledger). Location alone proves nothing. Found, user `/wt`,
external and uncertain copies stay, along with their branches.

Keep the receipt readable throughout finishing. Before removing a checkout
that holds the ledger, copy this plan's ledger and receipts to a verified
surviving checkout, record that absolute evidence path, and verify the copy
is readable and complete there. Use that surviving copy for the removal
gates. If transfer fails, preserve the checkout. Retain this evidence when
cleanup is blocked or deferred, including after removal if branch deletion
is blocked; git history does not recover an ignored, uncommitted ledger.
Apply this rule to ovnfs checkout removal too.

Immediately before removal, re-read the receipt and recheck the canonical
path, git common directory, named branch and `git worktree list --porcelain`
registration. Verify `git -C "<absolute path>" status --porcelain -uall`
is empty; inspect `git -C "<absolute path>" status --porcelain --ignored -uall`
for foreign files hidden by ignore rules. Preserve any foreign or uncertain
artifact; known task-created disposable build output alone is not foreign.
A branch in use elsewhere, changed identity, dirty/unknown state or missing
receipt means preserve both copy and branch; report the reason. For discard,
also compare the current feature tip with the confirmed full SHA immediately
before removal; a mismatch preserves both and requires renewed exact
`discard` approval listing the new tip and commits.

Never delete the session's active cwd or any ancestor of it. A shell `cd`
does not move the session. If the session is inside the target, get `/move`
to a surviving checkout first, or leave it. Start **every** cleanup shell
call with `cd "<verified absolute surviving checkout>" && …`, supplying
absolute paths and freshly checked values in that same call; never depend
on previous shell variables or directory changes.

Only after all gates pass:
```bash
cd "<verified absolute surviving checkout>" &&
git worktree remove "<verified absolute task-created path>" &&
git branch -d "<verified merged task branch>"
```
For confirmed discard, after successful removal freshly verify that no
worktree uses the branch, then compare its current tip with the approved
full SHA immediately before `git branch -D`:
```bash
cd "<verified absolute surviving checkout>" &&
git worktree list --porcelain &&
# Продолжать только после проверки, что ветка нигде не используется.
test "$(git rev-parse --verify 'refs/heads/<feature-branch>')" = "<approved full-tip-SHA>" &&
git branch -D <feature-branch>
```
If either check fails, retain the branch and surviving evidence; a changed
tip requires a new commit list and fresh exact `discard` approval. Never
use ref deletion or force options to bypass checked-out-branch safeguards.
In-place normal-repo discard switches to the verified base first; it never
removes the checkout.

**Removal refused:** stop cleanup, preserve worktree and branch, and report
`status --porcelain -uall` plus the error. Never force, prune, erase files,
or reinterpret "everything is in the merge" as permission. Resolving the
files requires a separate explicit decision; rerun every gate afterward.
Do not broaden cleanup to other worktrees.

## Quick Reference

| Option | Merge | Push | Keep Worktree | Cleanup Branch |
|--------|-------|------|---------------|----------------|
| 1. Merge locally | yes | - | - | yes |
| 2. Create PR | - | yes | yes | - |
| 3. Keep as-is | - | - | yes | - |
| Discard (explicit request only) | - | - | - | yes (force) |

## Common Rationalizations

| Excuse | Reality |
|--------|---------|
| "Tests passed earlier this session" | Run the suite on the tree you are about to integrate. A green run only proves the tree it ran on. |
| "They obviously want it merged" | Integration is your human partner's decision. Present the menu and wait. |
| "They seem done with this feature — I'll offer to discard it" | The menu is complete as written. Discard happens only when your human partner asks for it in so many words. |
| "'Yeah, get rid of it' counts as confirmation" | Only the typed word `discard` authorizes deletion. |
| "The PR is up, so the worktree is clutter now" | PR feedback gets fixed in that worktree. It stays until the work lands. |
| "This other worktree looks stale — I'll clean it too" | Only a verified successful creation receipt proves ownership; directory names never do. |
| "Everything listed was merged, so force is safe" | A refusal stops cleanup. Preserve copy and branch; never force or prune. |
| "The merged-result failure is probably flaky" | A failing merged result stops everything. Branch and worktree stay put while you investigate. |
| "The base branch is obviously main" | Confirm the fork point or ask. Merging into the wrong base is expensive to undo. |
| "The push was rejected — force-push will fix it" | A rejected push means the remote moved. Investigate; force-push only on your human partner's explicit request. |

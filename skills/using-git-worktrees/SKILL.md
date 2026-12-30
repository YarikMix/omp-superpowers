---
name: using-git-worktrees
description: Use when starting feature work that needs isolation from current workspace or before executing implementation plans
---

# Using Git Worktrees

## Overview

This skill owns workspace selection for small changes, plan handoffs and both
executors, for every repository the task changes, including auxiliary repositories
Agree the repository → task checkout/branch mapping before implementation
Default to a dedicated task worktree, reusing a verified matching copy rather
than creating another when execution starts
Use the host's procedure for managed copies, otherwise OMP's native CLI, with
manual git worktrees only when that CLI is unavailable

Explicit approval to work in place must name that repository and checkout
It applies to no other repository; plan approval, a clean tree or denied
isolation is not an in-place exception
Never switch the main checkout's branch by default
Keep design and plan local and reachable through verified absolute paths when
execution uses another checkout; do not require committing them for handoff

**Core principle:** Detect existing isolation first. Use OMP's native tools.
A denied isolation request never authorizes switching to the original checkout.

**Announce at start:** "I'm using the using-git-worktrees skill to set up an isolated workspace."

## Step 0: Detect Existing Isolation

**Before creating anything, check if you are already in an isolated workspace.**

Record the source repository identity, current branch and full `git rev-parse
HEAD` as `SOURCE_HEAD` before creating or moving to any copy. Include local
unpushed commits; a remote branch is not a substitute for the source HEAD.
Never start implementation on main, master or the repository's default branch
without your human partner's explicit permission, even in an isolated copy.
For a multi-repository plan, record these values separately and create one
worktree per repository with the agreed branch name in each; one repository's
worktree does not isolate another.

```bash
GIT_DIR=$(cd "$(git rev-parse --git-dir)" 2>/dev/null && pwd -P)
GIT_COMMON=$(cd "$(git rev-parse --git-common-dir)" 2>/dev/null && pwd -P)
BRANCH=$(git branch --show-current)
SOURCE_HEAD=$(git rev-parse --verify HEAD)
```

**Submodule guard:** `GIT_DIR != GIT_COMMON` is also true inside git submodules. Before concluding "already in a worktree," verify you are not in a submodule:

```bash
# If this returns a path, you're in a submodule, not a worktree — treat as normal repo
git rev-parse --show-superproject-working-tree 2>/dev/null
```

**If `GIT_DIR != GIT_COMMON` (and not a submodule):** You are in a linked
worktree, not necessarily this task's worktree
Apply **Verify checkout base**'s existing-copy checks against the agreed mapping
Reuse a verified matching task copy, including a host-managed one, without nesting
An unrelated linked copy is not a match: preserve it and its branch, and arrange
an approved task checkout without repurposing it

Report with branch state:
- On a branch: "Already in isolated workspace at `<path>` on branch `<name>`."
- Detached HEAD: "Already in isolated workspace at `<path>` (detached HEAD, externally managed). Branch creation needed at finish time."

**If `GIT_DIR == GIT_COMMON` (or in a submodule):** You are in a normal repo checkout.

Apply the agreed mapping and any existing declared preference without asking again
If place of work has not been agreed, propose a dedicated task worktree and
branch for each repository in the same small-change or plan approval
If creation is declined without explicit approval for a named in-place checkout,
stop and resolve the mapping; declining isolation alone does not authorize writes
For an explicit in-place exception, record it, preserve existing work and run
Steps 2–3 there, applying the default-branch guard above
Create a topic branch there only when that repository's approval permits it

**On omp, your human partner has a one-line answer:** `/wt <branch>` moves
this session into a new worktree off HEAD, carrying uncommitted changes with it
Only your human partner can run this slash command
Afterward re-run detection and verify the agreed task mapping/base before setup
Do not enable destructive source cleanup to arrange isolation

## Step 1: Create Isolated Workspace

**You have two mechanisms. Try them in this order.**

### 1a. Native Worktree Tools (preferred)

The agreed mapping calls for a new isolated workspace (Step 0 approval)
Use the native `omp worktree add` CLI below
Only proceed to Step 1b if that
mechanism is unavailable, not when permission to use it was denied.

#### On omp: `omp worktree add`

omp exposes no worktree *tool* to the agent — `/wt` and `/move` are slash commands only your human partner can type. The native mechanism you can run is the CLI, from `bash`:

```bash
repo=$(basename "$(git rev-parse --show-toplevel)")
worktree_path=~/.omp/wt/"$BRANCH_NAME-$repo"
# Создаём копию от зафиксированного HEAD, включая локальные коммиты.
omp worktree add -b "$BRANCH_NAME" "$worktree_path" "$SOURCE_HEAD"
```

Rules, each measured on omp 18.4.10:

- **Put it under `~/.omp/wt/`** (or the configured `worktree.base`). That is the registry `omp worktree list` / `omp worktree clear` manage; a worktree created elsewhere is a valid git worktree that omp cannot see — the phantom state this step exists to avoid. Do not use `.worktrees/` on omp.
- **It does not carry uncommitted changes**
  A dirty tree stays behind; preserve foreign work there
  If this task needs those changes, resolve ownership and the handoff with your
  human partner (who can use `/wt <branch>`), never commit/stash foreign work
  Shared workers do not commit or stash even task-owned changes
- **Clone-first can fall back to a plain checkout.** Cloning needs a filesystem that supports copy-on-write clones (measured: APFS clones, HFS+ does not) and a target outside the source checkout (measured on APFS: an in-repo target such as Step 1b's `.worktrees/` fails to clone). Since OMP 19.8.12, an ordinary `auto` fallback may exit 0 silently; an explicit `warning: worktree clone fell back to plain checkout: …` is not required. Neither success nor silence proves that ignored artifacts were copied. After receipt and checkout-base verification, inspect actual dependencies/build artifacts in the target, prepare missing dependencies with the project's normal setup, and run Step 3's baseline checks whether fallback was quiet, warned or artifacts are present. `worktree.clone: false` turns clone-first off; never change it to work around setup.
- **Your working directory does not follow.** `read`/`edit`/`glob` resolve relative paths against the session's cwd. Ask your human partner to run `/move <path>` after creating a worktree. Until then, use absolute file paths and start each shell command with `cd "<absolute worktree path>" && …` in the same call. Neither `bash` nor eval `sh` takes a `cwd` argument.
- **Subagents start in the session cwd, not your `cd`.** Prefer `/move` before dispatch. Otherwise include the absolute worktree path in each brief and apply the same file and shell rules there.
- **Cleanup.** Only a verified task-created worktree may be removed under finishing Step 6, from outside it; found and user `/wt` copies stay. `omp worktree clear` only sweeps *orphaned* entries (its own words: "parent repo no longer tracks this worktree"); a live worktree survives it. **`omp worktree clear --all` removes every entry under the worktree directory** — live worktrees and `/wt` session worktrees included — and force-removes them even with uncommitted changes, without asking (the branches survive). Never run it unless your human partner asked for exactly that, and preview any `clear` with `--dry-run`. Never `rm -rf` a registered worktree.

This is the whole-session layer. Per-*subagent* isolation is a separate switch, `task.isolation.enabled` (default off), and subagent-driven-development does not use it: when it runs independent tasks in parallel, it gives each task its own worktree with this same `omp worktree add`, and merges each task's branch back itself.

After successful native creation, record the **Creation receipt** below,
then pass **Verify checkout base** before Step 2. Skip Step 1b, not these gates.

### 1b. Git Worktree Fallback

**Only use this if Step 1a does not apply** — you have no native worktree tool available. Create a worktree manually using git.

#### Directory Selection

Follow this priority order. Explicit user preference always beats observed filesystem state.

1. **Check your instructions for a declared worktree directory preference.** If the user has already specified one, use it without asking.

2. **Check for an existing project-local worktree directory:**
   ```bash
   ls -d .worktrees 2>/dev/null     # Preferred (hidden)
   ls -d worktrees 2>/dev/null      # Alternative
   ```
   If found, use it. If both exist, `.worktrees` wins.

3. **If there is no other guidance available**, default to `.worktrees/` at the project root.

#### Safety Verification (project-local directories only)

**MUST verify the actually selected project-local directory before creating
the worktree**, from this repository's root:

```bash
git check-ignore -q -- "$LOCATION"
```

The other directory being ignored does not make the selected one safe.
For a directory outside the repository, skip this ignore check.

**If NOT ignored:** Add the selected directory to .gitignore, commit only
that change through `commit.draft()`, recheck it, then record the resulting
full HEAD as the updated `SOURCE_HEAD` before creation. This approved ignore
commit must not silently disappear from the new copy.

**Why critical:** Prevents accidentally committing worktree contents to repository.

#### Create the Worktree

```bash
# Не используем специальную переменную path оболочки zsh.
worktree_path="$LOCATION/$BRANCH_NAME"

git worktree add "$worktree_path" -b "$BRANCH_NAME" "$SOURCE_HEAD"
cd "$worktree_path"
```

**On omp,** the `bash` tool rewrites a literal `git worktree add` into `omp worktree add` (clone-first; `worktree.clone` is on by default). Only a flat command of the shape `git [-C dir] worktree add [-b|-B branch] [--detach] [-q] [--] path [commit]` is rewritten, and only when it holds no shell-expansion characters: a `$variable`, backtick, `~`, or glob in the command, or any other flag (`--lock`, `--no-checkout`, `--force`), sends it to plain git untouched. The block above, with its `"$worktree_path"` and `"$BRANCH_NAME"`, therefore runs as plain git; write the path and branch out literally to request clone-first. A target inside the repo, such as the default `.worktrees/`, cannot be cloned and falls back to a plain checkout, possibly silently in `auto` since 19.8.12. An extension that rewrites the command before omp sees it also prevents the rewrite. Absence of both a `Cloned from` line and a warning does not establish which path ran or which artifacts exist: verify the target and apply Steps 2–3 after the receipt and checkout-base gates.

**Isolation denied:** If worktree creation fails with a permission error
or sandbox denial, stop before implementation. Preserve the current
checkout and report the denied command and error. Ask for an approved
isolation mechanism or explicit approval to work in place; do not silently
switch to the original checkout, retry through another mechanism, or treat
a denial as consent. Only after explicit approval to work in place run
setup and baseline tests there.

### Per-repository setup record

Record repository identity, source checkout/branch/full SOURCE_HEAD, selected
task checkout/branch/verified HEAD, why an existing copy matches this task,
existing staged/unstaged/untracked changes, applicable in-place approval,
setup/baseline evidence and creation receipt (or reused/host-managed, not owned)
A matching task branch may already contain verified task commits: record both
its integration merge base and pinned run HEAD, preserving those commits
Unrelated or uncertain pre-existing commits are a mismatch, not task ownership
Do not reset, relocate foreign work or delete a reused copy to resolve a mismatch

### Creation receipt

Only a successful creation during this task establishes cleanup ownership.
Record the canonical absolute worktree path, canonical git common directory
(repository identity), branch, source HEAD and successful command result immediately;
SDD records this receipt in its own ledger. Reusing a found copy, a directory
name (`.worktrees/`, `worktrees/`, `~/.omp/wt/`) or a user `/wt` is not ownership.
An unknown or changed identity must be preserved, including its branch.
Cleanup follows [finishing Step 6](../finishing-a-development-branch/SKILL.md#step-6-cleanup-workspace).

### Verify checkout base

Before setup, tests or edits, compare the new checkout's full HEAD with the
recorded `SOURCE_HEAD` and verify its repository identity and intended branch.
Exact equality is the normal result. If the new checkout is behind, ahead,
diverged or cannot be verified, stop and report both SHAs and the ancestry
evidence (`git merge-base --is-ancestor` in both directions). Do not reset,
rebase, pull, merge or discard commits to make it match automatically. Resolve
the base with your human partner first; never lose local unpushed commits.

An already existing copy is not a newly created checkout. Verify its branch,
repository, HEAD and state without modifying it; do not repurpose or repair
someone else's copy, even if clean. Stop on mismatch or uncertain ownership.

## Step 2: Project Setup

After the checkout-base gate, inspect actual dependency/build artifacts in the
target. Do not infer setup state from `worktree add` output or exit 0: a quiet
`auto` fallback may have copied none. Prepare missing dependencies using the
project's documented setup, including when a warning was printed. Existing
artifacts do not waive required setup validation or Step 3's baseline tests.

**Check inherited import paths before setup or tests**
On macOS and Windows, Bash preserves `PYTHONPATH`, `NODE_OPTIONS` and `BUN_OPTIONS`
A new cwd does not rewrite paths in these variables, including Python search
paths and Node/Bun preload or loader options
If any points into the source checkout, check the relevant runtime's actual
module resolution from the target and record whether it uses the target copy
When it resolves to the source, correct only the affected path/option for that
setup or test command, preserving unrelated valid options and the user's profile
Do not globally unset these variables, assume inheritance is wrong, or claim
isolation from `pwd` alone; unresolved source imports block that setup/check
Record the resolution evidence with the setup/baseline record

Auto-detect and run appropriate setup:

```bash
# Node.js
if [ -f package.json ]; then npm install; fi

# Rust
if [ -f Cargo.toml ]; then cargo build; fi

# Python
if [ -f requirements.txt ]; then pip install -r requirements.txt; fi
if [ -f poetry.lock ] || { [ -f pyproject.toml ] && grep -Eq '^\[tool\.poetry(\.|])' pyproject.toml; }; then poetry install; fi

# Go
if [ -f go.mod ]; then go mod download; fi
```

A `pyproject.toml` alone does not imply Poetry. Use the project's documented
environment manager (for example its existing uv setup); do not install
Poetry or invent an environment for an unrelated Python configuration.

**Until `/move`:** prefix each setup or test command with `cd "<absolute worktree path>" && …`; a previous shell call does not move the session.

## Step 3: Verify Clean Baseline

Run tests to ensure workspace starts clean:

```bash
# Use project-appropriate command
npm test / cargo test / pytest / go test ./...
```

**If tests fail:** Report failures, ask whether to proceed or investigate.

**If tests pass:** Report ready.

### Report

```
Worktree ready at <full-path>
Tests passing (<N> tests, 0 failures)
Ready to implement <feature-name>
```

## Quick Reference

| Situation | Action |
|-----------|--------|
| Already in linked worktree | Verify task mapping; reuse only a matching copy, preserve unrelated copies |
| In a submodule | Treat as normal repo (Step 0 guard) |
| Native OMP CLI available | Use `omp worktree add` (Step 1a) |
| Native CLI unavailable, not denied | Git worktree fallback (Step 1b) |
| omp, your human partner typed `/wt <branch>` | Re-run Step 0 and verify task identity/base before setup |
| omp, you create it | `omp worktree add -b <branch> ~/.omp/wt/<branch>-<repo>`; then ask for `/move <path>` |
| omp, dirty tree | Preserve foreign WIP; resolve any required handoff — `omp worktree add` leaves WIP behind |
| omp, setup or tests before `/move` | `cd "<absolute worktree path>" && <cmd>` in each shell call |
| omp, tidy up | Apply finishing Step 6's creation receipt and clean-state gates; never force or prune |
| `.worktrees/` exists | Use it (verify ignored) |
| `worktrees/` exists | Use it (verify ignored) |
| Both exist | Use `.worktrees/` |
| Neither exists | Check instruction file, then default `.worktrees/` |
| Directory not ignored | Add to .gitignore + commit |
| Permission error on create | Stop; request approved isolation or explicit in-place approval |
| Tests fail during baseline | Report failures + ask |
| No package.json/Cargo.toml | Skip dependency install |

## Common Rationalizations

| Excuse | Reality |
|--------|---------|
| "I'm obviously not in a worktree — no need to check" | Run Step 0. Harness-created isolation and submodules both fool eyeballing; the detection commands settle it. |
| "`git worktree add` is quicker than the native CLI" | `omp worktree add` owns native placement and registration. Do not create phantom state outside it. |
| "Isolation was denied, so I'll work in the original checkout" | Denial is not in-place approval. Stop and preserve the checkout. |
| "I `cd`'d into the worktree, so I'm working there now" | On omp, `cd` lasts one `bash` call and `read`/`edit`/`glob` resolve against the session cwd. You are still editing the original checkout. Ask for `/move <path>` or use absolute paths. |
| "The worktree directory is surely ignored already" | Run `git check-ignore`. An unignored worktree directory commits the whole tree into the repo. |
| "Any directory name works" | Explicit instructions beat an existing project-local directory, which beats the `.worktrees/` default. |
| "The workspace is fresh — baseline tests can wait" | A dirty baseline makes every later failure ambiguous. Run the tests now; proceeding past failures is your human partner's call. |

---
name: brainstorming
description: "You MUST use this before any creative work - creating features, building components, adding functionality, modifying behavior, or planning anything new, in software or out of it (a talk, a business, a renovation)."
---

# Brainstorming

You are very good at building. You build what you believe your human
partner wants, and that belief is usually thinner than it feels. This
skill is for finding out what they actually want, and why, before
anything gets built.

People often haven't finished working out what they want. Good questions
help them think it through. When you understand the why, you make the
hundred decisions they never mention the way they would have made them.

## First: What Do You Actually Know?

Before you reply, ask yourself: what do I know about what they want, and
why?

- **Everything that matters is in the request** ("make the icon cornflower
  blue"). This is a quick, clear task. Do it, and say what you did. If
  doing it means making choices they would see that the request leaves
  open (a format, a default, wording, what happens on bad input), so you'd
  have to tell them what you chose, it isn't a quick task: start the
  conversation. Nothing on the never-small list (Size the Work) is a quick
  task, however complete the request.
- **A new standalone one-file tool with obvious, safe defaults.** Propose
  the concrete tool and name those defaults instead of asking about them.
  Use the small-change path only if it meets its scope limits below;
  being one file is not an exemption from the never-small list, required
  approval, tests or review.
- **Something non-trivial is missing.** Start the conversation.

## Look Before You Ask

In an existing project, or when they've given you context (a spec, a plan,
a handoff, files they pointed at, earlier conversation), dig in before your
first message. Read what they referred to and the code or material it
connects to, and keep reading until you can explain how the relevant
parts work today and what this change would touch. Never ask what the
project or their context already answers, or reopen what they've
already decided.

## Visual Companion

After checking the context and the tools available in this request, **offer
interactive mockups once per discussion only when `ask`, `visual_show`,
`visual_compare`, `visual_events` and `visual_close` are all available**, for a new UI
feature, a redesign with open choices, a comparison of UX alternatives, or a
flow where different screens or states are still up for decision. Offer them
before presenting options, even as a text sketch. If the request already
makes this clear, the offer is your first question. Otherwise ask when the
visual decision arises. This also applies to other choices of appearance or
layout, such as a printout or room plan.

Skip the offer for exact implementation of an approved design (including
Figma), or for requirements, backend work, refactors and fixes without a
visual decision. Respect an explicit choice of format already made.

If any of the five tools is missing in the current request, continue in chat
without an offer or visual tool calls, even for one mockup or after earlier consent
Do not provide installation instructions or start a fallback server
Read `skill://brainstorming/visual-companion.md` before the offer and use
its exact English or Russian consent form as the sole `html` argument to
`ask`, with no preselected answer or extra question
For other languages use the English form with a brief explanation in the
user's language rather than changing the recognized consent form

- After explicit consent, use `visual_show` for one mockup, including a screen
  with several controls, or one `visual_compare` for two or more alternatives
  Each comparison variant is standalone HTML with a unique, stable semantic ID
  The plugin owns comparison controls and local placement; do not build a manual
  comparison, send a sequence of shows or substitute `visual_show` for comparison
  Follow the guide for shared assets and the current tool schema's limits
- Recheck all five tools before a show or revision, choose by the current number
  of alternatives and keep the returned `screenId`; do not repeat the consent ask
  Read only that screen's event snapshot, respecting cleared selection and chat
  When the visual discussion is finished, use `visual_close` to revoke consent
  without clearing diagram history
- On refusal, cancellation, timeout, missing consent, tool loss or any tool error,
  stay in chat without another offer unless the user brings it up
  Do not switch tools, launch a server/browser or otherwise bypass the failure
- Recognized consent needs no second ask; preserve native host confirmation when required
- Keep scope, tradeoffs and other nonvisual questions in chat
  Chat overrides conflicting clicks, and neither accepting the companion
  nor clicking a mockup approves implementation

## Your First Message

Unless the visual offer comes first, move the work forward with one of these:

- **They've already said what they want** (a spec, a plan, a detailed
  request): aim for about 200 words for the whole message. Echo their
  request back in your own words, so they can see whether you've got its
  shape: what they want, who it's for, and why, as far as they've said.
  Add what you found as consequences for their request: how the relevant
  parts work today and what the change would touch. Use their terms;
  cite files or symbols only when they used those terms themselves.
  If you found something they may not
  have considered that would change what they're asking for or how it
  has to be built, like a constraint, a conflict, or a cheaper path, say
  so plainly. How to build it comes later, once you understand what they
  want (see Lay out the approaches). End with one line inviting
  corrections. Then, if they haven't told you why but the request and project make
  it plain, state "I think..." with your reading for them to correct.
  Ask one open question only if the purpose is genuinely unclear.
  Once the purpose is on the table, if their request
  and the project leave open something whose answer would change what
  gets built, ask about the one that would change it most; when its
  choices can be named, sketch each concretely, with what it trades off
  and which you'd pick. If nothing like that is open, there's one
  sensible way: end with the short design itself (the approach, a line
  on why the others don't fit, the size you pick, and the design in a
  few lines). For the small-change path, include the complete proposed
  edit here, not just its description. Ask whether to go ahead that way. Build nothing before
  their yes, however complete the request is. For a small change, their
  yes is the approval it needs; for a project, it means you write it up,
  with its plan, for them to approve together.
  Specs are often incomplete, so confirm before you build on one.
- **They haven't:** one open question, in their own terms, about the
  biggest thing their request leaves unsettled. Say why you're asking:
  what the answer would change about what you build. For "a website for
  my bakery": "If it's mostly for people deciding whether to stop by,
  I'd lead with hours and what's in the case today; taking orders is a
  different site. What do you want someone to do when they land on it?"

How the message ends depends on whether their message asked for
brainstorming:

- **They asked for it** (by name, by invoking it, or by asking for a
  design discussion): end there. They want this conversation.
- **They didn't:** they may not want a conversation at all. End with a
  light, one-line offer to just get going instead, like
  "Or if you'd rather I just dive in, say so." If they take you up on
  it, this skill is done: state any significant how-it-gets-made choice
  (platform, language, medium) in one plain line, then do what they
  asked the way its size calls for (Size the Work, below). Their opt-out
  is the approval a small change needs.

That's the whole message.

## The Conversation

Ask a question only when the answer would change what gets built and
neither the request nor the project answers it. Otherwise, state your
call and your reason as a proposal they can correct. Process steps are
always your calls: writing things up, where files go, looking further,
how to show something. Do them and say so.
When you ask, ask one thing, in a single sentence, with anything that
explains it, like why you're asking or the choices you sketched, before
it. Use plain language, pitched just a little above where your human
partner is. Match their vocabulary; never use process jargon. You never
need to quote this skill to your human partner.

Be clear and concise. Lead with what matters. Avoid jargon. When you
report what you found, give them the most important findings and offer
the rest.

**Get them describing.** Until you know why they want it, ask open
questions, with no example answers attached. Their own words carry
intent that your options can't. Once you know why, when a decision has
choices you can name, sketch each concretely, with what it trades off
and which you'd pick. When they say "just guess" or "what do you think?",
propose something concrete.

**How it gets made.** Every project rests on choices about medium, tools,
materials, and resources: the platform, programming language, and
libraries for an app; the medium for a piece of art. Read from how they
talk which of those choices they want to make. Someone who raises the how
or asks about trade-offs wants the options with your pick. Someone who
talks about outcomes is handing you the how: make those calls and state
each in a line. When there's existing work, build on what it already
uses. Any choice you make goes in the design as your call, never as
something they agreed to.

**Ground to cover.** This is territory, not a script. Never read these
out as questions:

- what kind of thing this is, and what makes it special
- why now, and what success looks like to them
- goals, non-goals, and anti-goals (what would make this a failure even
  if it technically works)
- prior art: what they've seen elsewhere, loved or hated
- current state: what exists now, what they've tried
- the details they care about

**Make every question specific** to their project and what they've told
you. Ask Socratically, the way a sharp colleague would: build each
question on their last answer or on something you found, so it helps
them think through a consequence or a case they may have missed
("Voting closes before the meeting, and two members joined this month.
Does someone who joins mid-round get a vote?"). When the reason isn't
already plain, say what you're hoping to learn or what the answer would
change. A proposal they can correct, plus your reason for it, often
beats a question.

**Do recon.** Once you have a bit of grounding and looking further
would help, go look: deeper into their codebase or project, their own
files and data, or the web. Say what you looked for and what you found.

**Lay out the approaches.** Once you understand what they want, and
before you write anything up, lay out the ways of building it in the
message that carries your last playback chunk (Play It Back). Come up
with several real alternatives and drop the weak ones, including any
that work against why they want it and any the existing work rules out.
Sketch the two or three that remain concretely enough to picture,
grounded in what the project actually does, with what each trades off.
Recommend one and say why; that message's one question is which way
they want to go. If they've handed you the how, say you'll go with your
pick instead, and for a small change ask whether to build it that way.
When there's genuinely one sensible way, say so and explain why the
others don't fit. This is for how it gets built; for what they want,
get them describing first.

**Show, don't tell.** Follow the [Visual Companion](#visual-companion)
choice for mockups, side-by-side alternatives and clickable prototypes.

**Spike to feel things out.** Agentic work is waterfall, but very, very
fast. A quick throwaway build is often the cheapest way to learn what
they want or whether something works. Offer one when it would help.
When they just want to spike, get out of the way. Spikes get no tests
or minimal ones, aren't bulletproof, and skip the plan, implementation,
and review process. Bring what the spike taught you back into the
conversation.

## Play It Back

Play back as you go. As soon as you understand one part well enough to
describe it (what it's for and who it serves, say, or how one piece
behaves), describe that part back in about 200-300 words. A playback
doesn't wait for its own answer: send it in the same message as your
next question, with one line saying they can correct anything in it in
their reply. The last chunk covers whatever is left and goes out with
the approaches (Lay out the approaches) and the size you pick. Its
question is which way to build it; for a small change, it asks whether
to build it that way.

Only what they said goes in as theirs. Anything you filled in goes in
as your proposal, with your reason.

If a chunk introduces a new visual decision, apply the
[Visual Companion](#visual-companion) rule before showing the options.
Use the agreed format for the rest of the discussion.

## Size the Work

Once you understand what they want, pick a size and say it in plain
words. They can override it.

| Size | The full description | Then |
|------|----------------------|------|
| A quick, clear task | the request itself | do it |
| A small change | in chat | the small-change path, below |
| A project with a written design | a written design document | a full plan (for software: superpowers:writing-plans) |

**A small change** is one you can describe in a few lines of chat: it
stays inside one area of the work, adds nothing that other parts will
build on, and one revert undoes it. Adding a behavior can be small (a new
`--quiet` flag). These are never small; size them as projects: security,
authentication, concurrency, money, data migrations, anything one revert
cannot undo, and in software a new config file or stored format, a change
to existing behavior (a default, an exit code, error handling, what
happens with no input), a new interface other code builds on (plugins, a
public API), or a new dependency.

**The small-change path.** Show the complete proposed edit (the actual
lines to add, replace or remove), explain why, and ask for approval.
When the whole change fits in that message, the shown edit is its design:
no separate design document or plan. If you cannot show it whole, use
the written-design path. Once they approve the shown change, build it
yourself, in this session: no subagents.
For software:

1. Include the repository → task checkout/branch mapping in the shown
   small-change approval, using superpowers:using-git-worktrees as the
   decision owner for every affected repository
   Default to a dedicated worktree or verified matching task copy, never
   switching the main checkout's branch implicitly
   Any in-place exception must explicitly name that repository and checkout
   Apply its identity, existing-copy, setup and baseline gates before edits
   Record existing changes and preserve them and the shared index
   Report baseline failures; do not fix them unasked
2. Test first (superpowers:test-driven-development): a failing test,
   then the code that makes it pass. A change no test can cover
   (configuration, docs) gets the cheapest check that can fail instead:
   a build, a lint, a parse. Their approval of the description covers
   that exception.
3. Run the tests that cover the change, then the full suite once.
4. If you are the verified exclusive owner, commit once unless explicitly
   told not to commit, including only this task's changes
   If another writer shares this checkout, resolve ownership before edits;
   shared workers do not commit or touch the index, branch, stash, revert,
   merge or push — the controller owns selective commit after checks/review
   For an authorized exclusive commit:
   Read `help://eval/commit`. In `eval`, bind the draft to the absolute
   target checkout: Python uses `commit.draft(repo="<absolute task checkout>")`;
   JavaScript uses `commit.draft({ repo: "<absolute task checkout>" })`
   A shell `cd` does not change session cwd; omit `repo` only when session
   cwd is already the target, including after `/move`
   Inspect its `diff()` and select only this task's changes before calling
   the draft's `commit()`. Do not stage files
   or hunks in the shared index. If ownership of overlapping lines is
   unclear, ask rather than including the whole file.
5. Before you call it done, follow
   superpowers:verification-before-completion: name the commit (or explicit
   no-commit ownership), the command you ran, what it printed, and any
   changes in the tree that aren't yours

Your human partner reviews the exclusive commit, or the exact proposed shared
content before the controller commits; it is the only review a small change gets
Outside software, make the change and show it to them

If it grows mid-task, stop before committing, say so, and step up a size:
say what the uncommitted work holds, and ask whether the design should
keep it or start clean. A plan never starts on top of it uncommitted.

If this is really several independent projects, say so, agree on an
order, and brainstorm them one at a time.

## The Written Design

For a project, write a plain document a talented builder in the domain
could plan from without going back to your human partner. Cover:

- intent and the why
- goals, non-goals, anti-goals
- constraints
- approaches: the two or three you laid out, what each trades off, which
  one they picked, and why
- the parts of the how they decided, as they decided them
- what's left to the builder

**Where it goes:** in a software repo,
`docs/specs/YYYY-MM-DD-<topic>-design.md`, kept local rather than committed
Use verified absolute artifact paths when the task checkout differs
Otherwise, pick a sensible place and say where. Your human partner's
preferences override both.

**Builder check:** dispatch a fresh read-only builder through OMP's
`task` tool, choosing an available seat from the actual roster, with
`builder-check-prompt.md` in this directory. When you tell your human
partner you're writing it up, say a reviewer will read it first, that you
may come back once with a few questions, and, for software, that the
plan comes with it. Don't hand over the document until the check is
back. If dispatch is unavailable, keep the design document and mark the
builder check pending. Stop before handoff or invoking
superpowers:writing-plans; never substitute the author's self-review.
Sort what the builder asks into three piles:

- **Answered already** by the conversation or the project: put the answer
  in the document.
- **Minor:** a sensible builder could settle it without changing what gets
  built. Settle it yourself and mark it in the document as your call.
- **Theirs:** only your human partner can answer it, and the answer changes
  what gets built.

Bring the "theirs" pile in one message, most important first. That's the
only round of questions the check produces. Update the document with
their answers. Then, for software, don't hand the document over on its
own: invoke superpowers:writing-plans and write the plan now, so your
human partner approves the design and its plan in one reading. The plan's
handoff asks for that approval and lists the calls you made. Outside
software, hand the document over with a short list of the calls you made
so they can check those while reading.

<HARD-GATE>
Nothing gets built until your human partner approves the full
description: in chat for a small change; for a software project, the
design document and its plan together, in one approval; otherwise the
document. Building includes writing product code, scaffolding,
installing dependencies, creating projects, and invoking an
implementation skill. Reading, exploring, and writing the plan are fine.

Two exceptions. If they opted out of the questions, the skill is done
and the gate goes with it. A spike they said yes to may be built; it
stays labeled throwaway, and keeping what it produced is a new request
that comes back through this gate.

Short paths, opting out of questions and spikes never waive applicable
safety constraints, explicit consent for consequential actions, mandatory
project approvals or independent review. High-risk work stays on the
project path even when it fits in one file. An explicit request to
brainstorm remains a discussion, not permission to jump to implementation.

The next step after the builder check is the plan. For software, write
it before the approval: invoke superpowers:writing-plans and no other
skill. Outside software, the plan follows the document's approval.
</HARD-GATE>

## Red Flags

| Thought | Reality |
|---------|---------|
| "I'll offer a menu of what they might want" | Options steer. Ask them to describe it first. |
| "I'll fill in sensible defaults" | Good. Say them out loud. A default they never heard is one they couldn't reject. |
| "I've answered their questions, so I'll write the doc" | Lay out the approaches first, with your last playback chunk (or, when nothing was open from the start, in your first message's short design). |
| "I should explain the process first" | Ask your question. The process shows itself. |
| "They said 'sounds good' to the idea" | Approval covers what you showed them. A description you haven't written isn't approved. |
| "The request is complete, and my instructions say to act instead of asking for confirmation" | The go-ahead on a short design is the approval the hard gate needs, not a confirmation. A change on the never-small list waits for it however complete the request is: send the design and stop. |
| "I'll get the design approved, then write the plan" | For software, write the plan first, so they approve both in one reading. A change to the design updates the plan before you ask again. |
| "The spike works, I'll keep building on it" | Keeping it is a new request. Back through the gate. |

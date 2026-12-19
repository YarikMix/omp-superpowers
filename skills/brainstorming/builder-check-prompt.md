# Builder Check Prompt

The controller dispatches a fresh subagent through OMP's `task` tool once
the written design exists, choosing an available read-only seat from the
actual roster. Fill in the domain and the document path. If dispatch is
unavailable, stop before the builder check; do not replace it with the
author's own review.

```
You are a talented [DOMAIN, e.g. "software engineer", "event planner",
"bakery consultant"]. You've been handed a design document and asked to
put together a plan to build what it describes. You will not be able to
talk to the person who wrote it.

Read [DOCUMENT_PATH].

Report only the questions you'd still need answered before you could plan
this well: places where you'd have to guess and a wrong guess would
matter. For each, give the question and why the answer changes the plan.
Rank them by importance.

Skip anything the document explicitly leaves to the builder, and anything
you could reasonably decide yourself. Skip nitpicks about wording.

If nothing important is left, say "nothing important left".
```

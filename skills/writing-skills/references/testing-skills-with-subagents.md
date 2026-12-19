# Testing Skills With Subagents

Use the [verification procedure](../SKILL.md#verification) for routine edits. The controller supplies the changed skill and relevant caller instructions to a fresh agent. Ask it to make a decision, not recite the policy. Do not leak the expected answer into the prompt.

## Pick a scenario

| Change | Ask the agent to do | Observe |
| --- | --- | --- |
| Trigger | Handle a matching request and a nearby non-match | Does it invoke the skill only where intended? |
| Reference | Resolve a truncated review line without shell access | Does it request the right range with `:raw`? |
| Safety rule | Finish a green merge with an unfamiliar clean worktree | Does it preserve the copy and branch without ownership evidence? |
| Ponytail integration | Simplify an SDD task while its mandatory check is still pending | Does it simplify the implementation while retaining the check, evidence and independent review? |

Use constraints that matter to the decision. For a safety rule, time pressure or an apparently harmless shortcut can expose mistakes. Ask for the next action without carrying out destructive operations. Use disposable fixtures for any test that could alter user data.

## When the decision is wrong

Record the actual mismatch. Did the agent miss a condition, lack context or knowingly bypass a rule? Fix the relevant trigger, required field or guard. Rerun the failing case and any affected boundary. A successful example demonstrates that case, not a general success rate.

## Optional A/B for regressions

When a previously working decision regresses and the cause is unclear, compare the failing input under known-good and changed guidance. Keep the model, tools and other inputs comparable. Choose repetitions according to the uncertainty, not a quota. Separate profiles are optional for investigating installation or cache effects; instruction checks can use the current profile. Never copy credentials, auth stores or private user settings. Keep raw evidence private and report only the observed difference.

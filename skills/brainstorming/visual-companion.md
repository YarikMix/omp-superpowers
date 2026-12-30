# Visual Companion Guide

Require all five current OMP tools: `ask`, `visual_show`, `visual_compare`,
`visual_events` and `visual_close`, not an import, installation check, shell server
or browser launcher
If any is absent in the current request, continue in chat without an offer or
visual tool calls, even for one mockup or after consent received earlier
Follow the [one-time offer rule](SKILL.md#visual-companion) for open visual
choices, not fixed approved designs or nonvisual questions

## One offer, one consent

Before showing options, call `ask` with exactly one `html` property containing
one complete form below, on one line, unchanged
No checked default, extra field, translated replacement or model consent flag
Use Russian for Russian conversation and English otherwise, explaining the
English form in the user's language if needed
The plugin recognizes the actual built-in ask response, so a recognized yes
must go directly to the appropriate show tool below without a second confirmation question
If the host cannot correlate the offer, the plugin may require its own native
confirmation; never bypass it or treat generated text as permission

English:

```html
<form><p>Local-only previews, no external network access. Selections are feedback, not permission to implement.</p><fieldset><legend>Show local visual previews for this discussion?</legend><label><input type="radio" name="visual_companion" value="yes" required>Yes, show local previews</label><label><input type="radio" name="visual_companion" value="no" required>No, continue in chat</label></fieldset></form>
```

Russian:

```html
<form><p>В Orca макеты откроются в соседней панели, а в обычном терминале появится ссылка для браузера</p><p>Макеты работают без доступа к внешней сети</p><p>Выбор варианта не запускает реализацию</p><fieldset><legend>Показать макеты интерфейса через Visual Companion?</legend><label><input type="radio" name="visual_companion" value="yes" required>Да, открыть Visual Companion</label><label><input type="radio" name="visual_companion" value="no" required>Нет, обсудим текстом в чате</label></fieldset></form>
```

On refusal, cancellation, timeout, missing consent or any tool error,
continue in chat without another offer unless the user brings it up
Never install a plugin, run the former scripts, open another browser or relax
isolation to recover a preview
Diagram `auto` mode is not consent for HTML

## Show and discuss

1. After explicit consent, recheck all five tools and choose by alternatives,
   not the number of buttons or interactive controls inside a screen
   - One mockup: `visual_show({title, html, assets?})`
   - Two or more alternatives: one `visual_compare({title, variants, assets?})`
     Each variant is `{id, title, html}` with a unique semantic ID, stable for the
     same alternative across revisions and reordering
     Each HTML describes only its own mockup, not a comparison grid, alternative
     selection buttons, selection handlers or an imitation comparison interface
     The plugin owns layout, comparison, synchronized scrolling, zoom, selection
     and history; never substitute `visual_show`, a series of shows or manual comparison
   HTML fragments receive the local theme; full HTML documents are also supported
   Optional top-level `assets` maps flat names to base64 bytes, referenced as `asset:name`
   Share one assets map across variants; never duplicate it inside variants or supply
   filesystem paths or external resource URLs
   Check sizes, variant count and other limits against the current tool schema
   If the request cannot fit, discuss the limit in chat instead of sending an invalid
   request or silently dropping alternatives
2. Both show tools return `{screenId, status}` (`opened`, `updated`, `link` or `pending`)
   Save the current screen ID and status
   The plugin owns session isolation, loopback listener, private links and placement
   It may reuse a neighboring panel or show a private local link; do not open a
   browser yourself, guess a URL or put private links in messages or files
   For `pending`, continue in chat rather than claiming that the user saw it
3. Briefly describe the screen in chat and ask the user to reply there
   Use previews for layout, appearance and spatial comparisons, not scope,
   tradeoffs or other questions whose answer is words
4. On the user's next turn call `visual_events` with the current `screenId`
   It returns `{event:null}` for no interaction or `{event:{screenId,selectedChoices,...}}`
   For comparison, `event.selectedChoices` is `[id]` or `[]` after deselection
   Use the current snapshot, not the last clicked choice; never restore a cleared
   selection or infer preference from `{event:null}`
   Reject stale/foreign screen feedback and do not interpret unknown IDs as variants
   **The user's chat response takes precedence over conflicting clicks**
   No click, empty selection or preview consent approves implementation
5. For a revision recheck all five tools and choose the show tool again by the
   current number of alternatives, without another consent offer
   A comparison reduced to one mockup uses `visual_show`
   Preserve semantic variant IDs and save the newly returned current `screenId`
   Identical active requests reuse the screen; changed screens start clean
   Do not reuse the previous screen's feedback for the new question
6. When returning to a nonvisual question, show a simple waiting fragment if the
   discussion will resume visually, or call `visual_close` when finished
   Closing clears only brainstorming, preserves diagrams and revokes consent
   Do not close/reopen to evade a refusal or manufacture a second offer

## Compare standalone alternatives

After consent, this single `visual_compare` call presents the same project
milestones as a list, cards and a timeline
Each variant contains only its own layout and shares one local image asset
Validate this payload against the current tool schema before calling

```json
{
  "title": "Project milestones",
  "variants": [
    {
      "id": "list",
      "title": "List",
      "html": "<header><img src='asset:mark.png' alt=''><h2>Project milestones</h2></header><ul><li><strong>Research</strong> — Jan 5: collect feedback</li><li><strong>Design</strong> — Jan 12: review prototype</li><li><strong>Launch</strong> — Jan 19: ship release</li></ul>"
    },
    {
      "id": "cards",
      "title": "Cards",
      "html": "<header><img src='asset:mark.png' alt=''><h2>Project milestones</h2></header><main style='display:flex;gap:1rem;flex-wrap:wrap'><article><h3>Research</h3><time>Jan 5</time><p>Collect feedback</p></article><article><h3>Design</h3><time>Jan 12</time><p>Review prototype</p></article><article><h3>Launch</h3><time>Jan 19</time><p>Ship release</p></article></main>"
    },
    {
      "id": "timeline",
      "title": "Timeline",
      "html": "<header><img src='asset:mark.png' alt=''><h2>Project milestones</h2></header><main style='border-left:2px solid;padding-left:1rem'><section><time>Jan 5</time><h3>Research</h3><p>Collect feedback</p></section><section><time>Jan 12</time><h3>Design</h3><p>Review prototype</p></section><section><time>Jan 19</time><h3>Launch</h3><p>Ship release</p></section></main>"
    }
  ],
  "assets": {
    "mark.png": "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aQ6kAAAAASUVORK5CYII="
  }
}
```

## Interaction inside one mockup

Controls inside a single mockup do not make it a comparison of alternatives
Keep that interaction within `visual_show`; use `visual_compare` only for
alternative mockups, without building your own comparison controls

Custom JavaScript runs in a separate terminable VM/Worker for the screen
It has ordinary local computation, timers and the narrow `ui` interface,
not real DOM objects, `window`, network, files, host commands or OMP tools
Supported element events are click, input, change and keydown on declared IDs
Use `ui.on`, `ui.text`, `ui.value`, `ui.toggle` and `ui.choice`

```html
<output id="count">0</output>
<button id="next">Increment</button>
<script>
let count = 0;
ui.on('next', 'click', () => {
  ui.text('count', ++count);
  ui.choice('incremented');
});
</script>
```

External navigation and loads are blocked
Unsupported operations produce local diagnostics, never a privileged fallback
Simplify the mockup or continue in chat on failure
Screen replacement, branch changes and shutdown revoke stale events and delayed
updates; history restores saved state without rerunning old scripts

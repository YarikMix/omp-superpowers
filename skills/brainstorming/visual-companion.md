# Visual Companion Guide

Use only the current OMP tools `ask`, `visual_show`, `visual_events` and
`visual_close`, not an import, installation check, shell server or browser launcher
If any tool is absent, continue in chat without offering previews
Follow the [one-time offer rule](SKILL.md#visual-companion) for open visual
choices, not fixed approved designs or nonvisual questions

## One offer, one consent

Before showing options, call `ask` with exactly one `html` property containing
one complete form below, on one line, unchanged
No checked default, extra field, translated replacement or model consent flag
Use Russian for Russian conversation and English otherwise, explaining the
English form in the user's language if needed
The plugin recognizes the actual built-in ask response, so a recognized yes
must go directly to `visual_show` without a second confirmation question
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

1. After explicit consent, call `visual_show` with `title` and `html`
   HTML fragments receive the local theme; full HTML documents are also supported
   Optional `assets` maps flat names to base64 bytes, referenced as `asset:name`
   Never supply filesystem paths or remote resource URLs
2. Save the returned `screenId` and `status` (`opened`, `updated`, `link` or `pending`)
   The plugin owns session isolation, loopback listener, private links and placement
   It may reuse a neighboring panel or show a private local link; do not open a
   browser yourself, guess a URL or put private links in messages or files
   For `pending`, continue in chat rather than claiming that the user saw it
3. Briefly describe the screen in chat and ask the user to reply there
   Use previews for layout, appearance and spatial comparisons, not scope,
   tradeoffs or other questions whose answer is words
4. On the user's next turn call `visual_events` with the current `screenId`
   It returns `{event:null}` for no interaction or `{event:{screenId,selectedChoices,...}}`
   Use the current selection snapshot, including `[]` when cleared, not the last
   clicked choice; reject stale/foreign screen feedback
   **The user's chat response takes precedence over conflicting clicks**
   No click, empty selection or preview consent approves implementation
5. For a revision call `visual_show` again and keep the returned current ID
   Identical active requests reuse the screen; changed screens start clean
   Do not reuse the previous screen's feedback for the new question
6. When returning to a nonvisual question, show a simple waiting fragment if the
   discussion will resume visually, or call `visual_close` when finished
   Closing clears only brainstorming, preserves diagrams and revokes consent
   Do not close/reopen to evade a refusal or manufacture a second offer

## Content and interaction

Standard `.options` and `.cards` groups select one item or none
A `data-multiselect` group and ungrouped choices toggle independently
Keyboard selection and visible focus are built in
Legacy `toggleSelect` and `brainstorm.choice` patterns are supported through
the restricted runtime, not through arbitrary page execution

```html
<h2>Which layout works better?</h2>
<div class="options">
  <button class="option" data-choice="compact" onclick="toggleSelect(this)">Compact</button>
  <button class="option" data-choice="spacious" onclick="toggleSelect(this)">Spacious</button>
</div>
```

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

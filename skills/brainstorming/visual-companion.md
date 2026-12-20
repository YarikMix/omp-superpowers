# Visual Companion Guide

Browser-based visual brainstorming companion for showing mockups, diagrams, and options.

## When to Use

Follow the [one-time offer and consent rule](SKILL.md#visual-companion) first. Once accepted, use the tab only for visual decisions. A selection is feedback, not approval to implement.

**Use the browser** when the content itself is visual:

- **UI mockups** — wireframes, layouts, navigation structures, component designs
- **Architecture diagrams** — system components, data flow, relationship maps
- **Side-by-side visual comparisons** — comparing two layouts, two color schemes, two design directions
- **Design polish** — when the question is about look and feel, spacing, visual hierarchy
- **Spatial relationships** — state machines, flowcharts, entity relationships rendered as diagrams

**Use the terminal** when the content is text or tabular:

- **Requirements and scope questions** — "what does X mean?", "which features are in scope?"
- **Conceptual A/B/C choices** — picking between approaches described in words
- **Tradeoff lists** — pros/cons, comparison tables
- **Technical decisions** — API design, data modeling, architectural approach selection
- **Clarifying questions** — anything where the answer is words, not a visual preference

A question *about* a UI topic is not automatically a visual question. "What kind of wizard do you want?" is conceptual — use the terminal. "Which of these wizard layouts feels right?" is visual — use the browser.

## How It Works

The server watches a directory for HTML files and serves the newest one to the browser. You write HTML content to `screen_dir`, the user sees it in their browser and can click to select options. Selections are recorded to `state_dir/events` that you read on your next turn.

**Content fragments vs full documents:** If your HTML file starts with `<!DOCTYPE` or `<html`, the server serves it as-is (just injects the helper script). Otherwise, the server automatically wraps your content in the frame template — adding the header, CSS theme, connection status, and all interactive infrastructure. **Write content fragments by default.** Only write full documents when you need complete control over the page.

## Starting a Session

Resolve the installed skill through OMP's `skill://brainstorming` reader.
Use the absolute skill-file path returned by that reader to locate this
directory's `scripts/`; do not guess a plugin cache or use the project's cwd.
Set `COMPANION_SCRIPTS` below to that verified absolute scripts directory.

Start only after explicit approval of the local server and browser tab.
Set `PROJECT_DIR` to the project root. Choose **one** opening method:

- **In an Orca workspace:** follow `skill://orca-cli` to resolve the CLI and
  its browser instructions. Start the server **without `--open`**, as below.
  After writing the first screen, open the exact returned URL once with
  `orca tab create --url "$url" --split right --json` (substitute the resolved CLI).
  This keeps focus in the terminal. Orca may reuse an adjacent browser pane.
  Keep the returned `browserPageId` and verify the screen in that tab. New
  files update the same tab automatically. If the CLI is unavailable or the
  tab fails to open, give the user the link in chat. Don't launch an external
  browser or retry an uncertain tab creation blindly.
- **Outside Orca:** for an approved default browser, add `--open` to the
  server command. The first screen opens the browser; do not open it again.

```bash
bash "$COMPANION_SCRIPTS/start-server.sh" --project-dir "$PROJECT_DIR" --background

# Returns: {"type":"server-started","port":52341,
#           "url":"http://localhost:52341/?key=ab12…",
#           "screen_dir":"/path/to/project/.superpowers/brainstorm/12345-1706000000/content",
#           "state_dir":"/path/to/project/.superpowers/brainstorm/12345-1706000000/state"}
```

Save `url`, `screen_dir` and `state_dir` from the response. Use the parent
of `state_dir` as `SESSION_DIR` for cleanup. Share the URL only with the
user in this session, never in commits or public reports.

**The URL contains a session key (`?key=…`).** The server rejects any request
without it, so always give the user the **complete** URL from the `url` field —
never strip the query string, and never hand out a bare `http://host:port`. The
key gates HTTP and WebSocket access so a stray browser tab or another machine on
the network can't read the screens or inject events. After the first load the
browser remembers the key via a cookie, so reloads and `/files/*` assets work
without repeating it.

**Finding connection info:** The server writes its startup JSON to `$STATE_DIR/server-info`. If you launched the server in the background and didn't capture stdout, read that file to get the URL and port. When using `--project-dir`, check `<project>/.superpowers/brainstorm/` for the session directory.

**Note:** Pass the project root as `--project-dir` so mockups persist in `.superpowers/brainstorm/` and survive server restarts. Without it, files go to `/tmp` and get cleaned up. Remind the user to add `.superpowers/` to `.gitignore` if it's not already there.

**Launching on OMP:** Choose mode explicitly: `--background` for a detached
server, or `--foreground` when OMP owns the long-running shell job. Do not
use another host's tool flags. On Windows/Git Bash detached processes may be
reaped; use `--foreground` with OMP's background shell execution and capture
the returned job handle, then read `$STATE_DIR/server-info`. Preserve that
job until stopping the session.

Keep the default loopback bind. If a remote/containerized browser needs
network exposure, agree that exposure before starting:

```bash
bash "$COMPANION_SCRIPTS/start-server.sh" \
  --project-dir /path/to/project \
  --host 0.0.0.0 \
  --url-host localhost \
  --background
```

Use `--url-host` to control the hostname printed in the returned URL JSON.
The session key remains required for HTTP and WebSocket access.

## The Loop

1. **Check server is alive**, then **write HTML** to a new file in `screen_dir`:
   - **Required: confirm the server is alive before referring to the URL or pushing a screen.** Check that `$STATE_DIR/server-info` exists and `$STATE_DIR/server-stopped` does not. If stopped, restart the absolute helper with the **same project directory, selected mode and bind options**. For example, a Windows/Git Bash foreground session restarts with `bash "$COMPANION_SCRIPTS/start-server.sh" --project-dir "$PROJECT_DIR" --foreground` through OMP's background shell execution; retain the **new job handle** until shutdown. A detached session keeps `--background`. Read the **new** `server-info` and save its actual `url`, `screen_dir`, and `state_dir`; use the complete keyed URL, never stale directories. The project port and key are normally reused so the open tab reconnects, but use the returned URL if they change. The server auto-exits after 4 hours idle (configurable with `--idle-timeout-minutes`).
   - Use semantic filenames: `platform.html`, `visual-style.html`, `layout.html`
   - **Never reuse filenames** — each screen gets a fresh file
   - Use your file-creation tool — **never use cat/heredoc** (dumps noise into terminal)
   - Server automatically serves the newest file. Open the approved tab once as described above. On restart, reuse the existing tab if it reconnects; if the URL changes, share the new link instead of opening another tab. Do not repeat `--open` for a tab that already exists.

2. **Tell user what to expect and end your turn:**
   - Remind them of the URL (every step, not just first)
   - Give a brief text summary of what's on screen (e.g., "Showing 3 layout options for the homepage")
   - Ask them to respond in the terminal: "Take a look and let me know what you think. Click to select an option if you'd like."

3. **On your next turn** — after the user responds in the terminal:
   - Read `$STATE_DIR/events` if it exists — this contains the user's browser interactions (clicks, selections) as JSON lines
   - Merge with the user's terminal text to get the full picture
   - The terminal message is the primary feedback; `state_dir/events` provides structured interaction data
   - Use the latest `selectedChoices` snapshot for the current screen, not the last clicked `choice`. Later events without a snapshot do not clear it. An empty snapshot means no current selection, not approval; explicit chat feedback takes precedence.

4. **Iterate or advance** — if feedback changes current screen, write a new file (e.g., `layout-v2.html`). Only move to the next question when the current step is validated.

5. **Unload when returning to terminal** — when the next step doesn't need the browser (e.g., a clarifying question, a tradeoff discussion), push a waiting screen to clear the stale content:

   ```html
   <!-- filename: waiting.html (or waiting-2.html, etc.) -->
   <div style="display:flex;align-items:center;justify-content:center;min-height:60vh">
     <p class="subtitle">Continuing in terminal...</p>
   </div>
   ```

   This prevents the user from staring at a resolved choice while the conversation has moved on. When the next visual question comes up, push a new content file as usual.

6. Repeat until done.

## Writing Content Fragments

Write just the content that goes inside the page. The server wraps it in the frame template automatically (header, theme CSS, connection status, and all interactive infrastructure).

**Minimal example:**

```html
<h2>Which layout works better?</h2>
<p class="subtitle">Consider readability and visual hierarchy</p>

<div class="options">
  <div class="option" data-choice="a" onclick="toggleSelect(this)">
    <div class="letter">A</div>
    <div class="content">
      <h3>Single Column</h3>
      <p>Clean, focused reading experience</p>
    </div>
  </div>
  <div class="option" data-choice="b" onclick="toggleSelect(this)">
    <div class="letter">B</div>
    <div class="content">
      <h3>Two Column</h3>
      <p>Sidebar navigation with main content</p>
    </div>
  </div>
</div>
```

That's it. No `<html>`, no CSS, no `<script>` tags needed. The server provides all of that.

Keep `data-choice` and `onclick="toggleSelect(this)"` on the same choice
element. The helper makes non-native choices focusable with Tab and
activates them with Enter or Space through the existing click path.
Selection updates `aria-pressed`; the frame shows a visible keyboard focus.
Native buttons and their nested labels keep browser keyboard behavior,
without a second synthetic click. Do not add another key handler.
Card previews stack their contents vertically and grow with them;
avoid fixed heights that clip choices.

Use nonempty, page-unique `data-choice` values. The nearest `.options` or
`.cards` group selects one item or none: clicking the selected item clears
it, and another item replaces it. A nearest container with `data-multiselect`
works with any class and toggles items independently. Without an explicit
group, choices are independent toggles (for example, a `.choicebar` wrapper).
Separate and nested groups do not clear one another. `window.selectedChoices`
contains all selected values in DOM order after each `toggleSelect`;
`window.selectedChoice` is the last toggled-on value, or a remaining selected
value/null after deselection.

## CSS Classes Available

The frame template provides these CSS classes for your content:

### Options (A/B/C choices)

```html
<div class="options">
  <div class="option" data-choice="a" onclick="toggleSelect(this)">
    <div class="letter">A</div>
    <div class="content">
      <h3>Title</h3>
      <p>Description</p>
    </div>
  </div>
</div>
```

**Multi-select:** Add `data-multiselect` to the container to let users select multiple options. Each click toggles the item's selected styling.

```html
<div class="options" data-multiselect>
  <!-- same option markup — users can select/deselect multiple -->
</div>
```

### Cards (visual designs)

```html
<div class="cards">
  <div class="card" data-choice="design1" onclick="toggleSelect(this)">
    <div class="card-image"><!-- mockup content --></div>
    <div class="card-body">
      <h3>Name</h3>
      <p>Description</p>
    </div>
  </div>
</div>
```

### Mockup container

```html
<div class="mockup">
  <div class="mockup-header">Preview: Dashboard Layout</div>
  <div class="mockup-body"><!-- your mockup HTML --></div>
</div>
```

### Split view (side-by-side)

```html
<div class="split">
  <div class="mockup"><!-- left --></div>
  <div class="mockup"><!-- right --></div>
</div>
```

### Pros/Cons

```html
<div class="pros-cons">
  <div class="pros"><h4>Pros</h4><ul><li>Benefit</li></ul></div>
  <div class="cons"><h4>Cons</h4><ul><li>Drawback</li></ul></div>
</div>
```

### Mock elements (wireframe building blocks)

```html
<div class="mock-nav">Logo | Home | About | Contact</div>
<div style="display: flex;">
  <div class="mock-sidebar">Navigation</div>
  <div class="mock-content">Main content area</div>
</div>
<button class="mock-button">Action Button</button>
<input class="mock-input" placeholder="Input field">
<div class="placeholder">Placeholder area</div>
```

### Typography and sections

- `h2` — page title
- `h3` — section heading
- `.subtitle` — secondary text below title
- `.section` — content block with bottom margin
- `.label` — small uppercase label text

## Browser Events Format

When the user clicks options in the browser, their interactions are recorded to `$STATE_DIR/events` (one JSON object per line). The file is cleared automatically when you push a new screen.

```jsonl
{"type":"click","choice":"a","text":"Option A - Simple Layout","id":null,"selected":true,"selectedChoices":["a"],"timestamp":1706000101}
{"type":"click","choice":"b","text":"Option B - Hybrid","id":null,"selected":true,"selectedChoices":["b"],"timestamp":1706000108}
{"type":"click","choice":"b","text":"Option B - Hybrid","id":null,"selected":false,"selectedChoices":[],"timestamp":1706000115}
```

`choice` identifies the clicked control, not the final selection. Clicks using
`toggleSelect` add `selected` for that control and `selectedChoices` for the
whole screen, including `[]` after clearing the last item. Read the latest
snapshot, even if later legacy clicks have no snapshot. Legacy click-only
controls and explicit `brainstorm.choice(...)` events keep their existing
format and do not implicitly clear or replace the snapshot.

Snapshots describe the click time, including when queued offline and sent
after reconnect. A new screen filename clears the event file and starts its
own state. Reloading the same document does not restore highlighting or
generate a user response; its last recorded snapshot still describes the
last interaction, not the reloaded DOM. No click or empty selection grants
implementation approval.

If `$STATE_DIR/events` doesn't exist, the user didn't interact with the browser — use only their terminal text.

## Design Tips

- **Scale fidelity to the question** — wireframes for layout, polish for polish questions
- **Explain the question on each page** — "Which layout feels more professional?" not just "Pick one"
- **Iterate before advancing** — if feedback changes current screen, write a new version
- **2-4 options max** per screen
- **Use local content when it matters** — copy approved assets into `screen_dir` and use `/files/` links. Do not add external images, fonts, scripts, or other requests on page load.
- **Keep mockups simple** — focus on layout and structure, not pixel-perfect design

## File Naming

- Use semantic names: `platform.html`, `visual-style.html`, `layout.html`
- Never reuse filenames — each screen must be a new file
- For iterations: append version suffix like `layout-v2.html`, `layout-v3.html`
- Server serves newest file by modification time

## Cleaning Up

```bash
bash "$COMPANION_SCRIPTS/stop-server.sh" "$SESSION_DIR"
```

If the session used `--project-dir`, mockup files persist in `.superpowers/brainstorm/` for later reference. Only `/tmp` sessions get deleted on stop.

## Reference

- Frame template (CSS reference): `scripts/frame-template.html`
- Helper script (client-side): `scripts/helper.js`

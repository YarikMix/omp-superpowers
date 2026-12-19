/**
 * Tests for the injected browser client (helper.js).
 *
 * helper.js runs in the browser, so its DOM behaviour is exercised live; here we
 * unit-test the pure reconnect-backoff function it exports and assert that the
 * reconnect / status / tombstone wiring is present.
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const HELPER = path.join(__dirname, '../../skills/brainstorming/scripts/helper.js');

const src = fs.readFileSync(HELPER, 'utf-8');

// helper.js is browser code, and the repo is an ES module package, so a plain
// require() won't surface its exports. Evaluate the source in a CommonJS sandbox
// with no `window`, so only the exported pure helpers run (not the browser code).
const moduleShim = { exports: {} };
new Function('module', src)(moduleShim);
const { nextReconnectDelay, MIN_RECONNECT_MS, MAX_RECONNECT_MS, TOMBSTONE_AFTER_MS } = moduleShim.exports;

let passed = 0, failed = 0;
function test(name, fn) {
  try { fn(); console.log(`  PASS: ${name}`); passed++; }
  catch (e) { console.log(`  FAIL: ${name}`); console.log(`    ${e.message}`); failed++; }
}

console.log('\n--- Backoff (pure) ---');

test('doubles the delay each call', () => {
  assert.strictEqual(nextReconnectDelay(500, 30000), 1000);
  assert.strictEqual(nextReconnectDelay(1000, 30000), 2000);
  assert.strictEqual(nextReconnectDelay(2000, 30000), 4000);
});

test('caps at the maximum', () => {
  assert.strictEqual(nextReconnectDelay(20000, 30000), 30000);
  assert.strictEqual(nextReconnectDelay(30000, 30000), 30000);
});

test('full progression from MIN caps at MAX and never exceeds it', () => {
  const seq = [MIN_RECONNECT_MS];
  let d = MIN_RECONNECT_MS;
  for (let i = 0; i < 10; i++) { d = nextReconnectDelay(d, MAX_RECONNECT_MS); seq.push(d); }
  assert.strictEqual(seq[0], 500);
  assert.deepStrictEqual(seq.slice(0, 7), [500, 1000, 2000, 4000, 8000, 16000, 30000]);
  assert(seq.every(v => v <= MAX_RECONNECT_MS), 'never exceeds max');
  assert.strictEqual(seq[seq.length - 1], 30000, 'settles at the cap');
});

test('exposes sane constants', () => {
  assert.strictEqual(MIN_RECONNECT_MS, 500);
  assert.strictEqual(MAX_RECONNECT_MS, 30000);
  assert(TOMBSTONE_AFTER_MS >= 5000, 'tombstone grace is at least a few seconds');
});

console.log('\n--- Wiring (source) ---');

test('reflects all three connection states', () => {
  assert(/Connected/.test(src) && /Reconnecting/.test(src) && /Disconnected/.test(src),
    'should set Connected / Reconnecting / Disconnected status');
  assert(src.includes("setProperty('--status-color'"), 'drives the status dot via --status-color');
});

test('renders a tombstone overlay when paused', () => {
  assert(src.includes('bs-tombstone'), 'creates the tombstone element');
  assert(/Companion paused/.test(src), 'tombstone explains the companion paused');
});

test('hardens reconnection (onerror, null socket, clears pending timer)', () => {
  assert(src.includes('onerror'), 'handles onerror');
  assert(/ws = null/.test(src), 'nulls the socket on close so sendEvent queues');
  assert(src.includes('clearTimeout'), 'clears a pending reconnect before scheduling another');
  assert(src.includes('nextReconnectDelay'), 'uses exponential backoff for reconnects');
});

test('reloads on recovery and on reload messages', () => {
  assert(/location\.reload\(\)/.test(src), 'reloads to pick up restarted/updated content');
});

console.log('\n--- Reconnect state machine (mocked browser) ---');

// Drive helper.js's browser code against mocked DOM/WebSocket/timers/clock so we
// can exercise the actual reconnect/status/tombstone behaviour, not just grep it.
function makeEnv(choices = []) {
  const listeners = {};
  const sent = [];
  const state = { now: 1000, timers: [], reloads: 0, replacements: [], appended: [], sessionKey: 'stored-key-abc' };
  const sockets = [];
  const statusEl = { textContent: '', style: { setProperty() {} } };
  class FakeWS {
    constructor(url) { this.url = url; this.readyState = 0; this.onopen = this.onclose = this.onmessage = this.onerror = null; sockets.push(this); }
    send(payload) { sent.push(JSON.parse(payload)); }
    close() { this.readyState = 3; if (this.onclose) this.onclose(); }
    open() { this.readyState = 1; if (this.onopen) this.onopen(); }
  }
  FakeWS.OPEN = 1;
  const env = {
    module: { exports: {} },
    window: {
      location: {
        host: 'localhost:7777',
        reload() { state.reloads++; },
        replace(url) { state.replacements.push(url); }
      },
      sessionStorage: { getItem: (key) => key === 'brainstorm-session-key' ? state.sessionKey : null }
    },
    document: {
      currentScript: { dataset: {} },
      querySelector: (s) => s === '.status' ? statusEl : null,
      querySelectorAll: () => choices,
      getElementById: () => null,
      createElement: () => ({ style: {}, id: '' }),
      addEventListener(type, fn, capture = false) { (listeners[type] ||= []).push({ fn, capture }); },
      body: { appendChild: (el) => state.appended.push(el) }
    },
    WebSocket: FakeWS,
    setTimeout: (fn, ms) => { state.timers.push({ fn, ms, fired: false, cleared: false }); return state.timers.length; },
    clearTimeout: (id) => { if (state.timers[id - 1]) state.timers[id - 1].cleared = true; },
    Date: { now: () => state.now },
    console
  };
  return {
    state, statusEl, sockets, sent, window: env.window, document: env.document,
    dispatch(type, target, options = {}) {
      const event = { target, eventPhase: 1, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, ...options };
      (listeners[type] || []).filter(l => l.capture).forEach(l => l.fn(event));
      event.eventPhase = 3;
      if (type === 'click') options.activate?.();
      if (!options.stopBeforeDocument) (listeners[type] || []).filter(l => !l.capture).forEach(l => l.fn(event));
      event.eventPhase = 0;
      return event;
    },
    boot() { new Function(...Object.keys(env), src)(...Object.values(env)); },
    advance(ms) { state.now += ms; },
    last() { return sockets[sockets.length - 1]; },
    fireReconnect() {
      const t = [...state.timers].reverse().find(x => !x.fired && !x.cleared);
      if (!t) throw new Error('no reconnect scheduled');
      t.fired = true; t.fn();
    }
  };
}

test('uses sessionStorage key in the WebSocket URL when present', () => {
  const e = makeEnv();
  e.state.sessionKey = 'stored-key-abc';
  e.boot();
  assert.strictEqual(e.sockets[0].url, 'ws://localhost:7777/?key=stored-key-abc');
});

test('uses cookie-only WebSocket URL when no sessionStorage key is present', () => {
  const e = makeEnv();
  e.state.sessionKey = null;
  e.boot();
  assert.strictEqual(e.sockets[0].url, 'ws://localhost:7777');
});

test('on disconnect shows Reconnecting and schedules a 500ms reconnect', () => {
  const e = makeEnv(); e.boot();
  e.last().open();
  assert.strictEqual(e.statusEl.textContent, 'Connected');
  e.last().close();
  assert.strictEqual(e.statusEl.textContent, 'Reconnecting…');
  assert.strictEqual(e.state.timers[e.state.timers.length - 1].ms, 500);
});

test('reconnect delay backs off 500 -> 1000 -> 2000', () => {
  const e = makeEnv(); e.boot();
  e.last().open(); e.last().close();
  e.fireReconnect(); e.last().close();
  e.fireReconnect(); e.last().close();
  assert.deepStrictEqual(e.state.timers.map(t => t.ms).slice(0, 3), [500, 1000, 2000]);
});

test('shows the tombstone and Disconnected after the grace period', () => {
  const e = makeEnv(); e.boot();
  e.last().open(); e.last().close();
  e.advance(20000);          // past TOMBSTONE_AFTER_MS while still down
  e.fireReconnect(); e.last().close();
  assert.strictEqual(e.statusEl.textContent, 'Disconnected');
  assert.strictEqual(e.state.appended.length, 1, 'tombstone appended exactly once');
});

test('rebootstraps with stored key when a tombstoned connection comes back', () => {
  const e = makeEnv(); e.boot();
  e.last().open(); e.last().close();
  e.advance(20000); e.fireReconnect(); e.last().close(); // tombstone now shown
  assert.deepStrictEqual(e.state.replacements, []);
  e.fireReconnect(); e.last().open();                    // server back (e.g. same-port restart)
  assert.strictEqual(e.state.reloads, 0, 'stored-key recovery should not reload bare /');
  assert.deepStrictEqual(e.state.replacements, ['/?key=stored-key-abc']);
});

test('reloads to recover when tombstoned and no sessionStorage key is present', () => {
  const e = makeEnv();
  e.state.sessionKey = null;
  e.boot();
  e.last().open(); e.last().close();
  e.advance(20000); e.fireReconnect(); e.last().close(); // tombstone now shown
  assert.strictEqual(e.state.reloads, 0);
  e.fireReconnect(); e.last().open();                    // server back (e.g. cookie-only page)
  assert.strictEqual(e.state.reloads, 1, 'reloads once on recovery');
  assert.deepStrictEqual(e.state.replacements, []);
});

// Минимальная граница DOM: настоящие обработчики helper исполняются без браузера.
function choiceFixture(multiselect = false, groupClass = 'options') {
  const choices = [];
  const e = makeEnv(choices);
  let container = null;
  function element(tag, parent = container, choice = null) {
    const attrs = new Map();
    const classes = new Set();
    const el = {
      tagName: tag.toUpperCase(), parent, dataset: choice === null ? {} : { choice },
      textContent: choice || '', id: '', isContentEditable: false,
      matches(selector) {
        return selector.split(',').some(s => s.trim() === tag ||
          (s.trim() === 'a[href]' && tag === 'a' && attrs.has('href')) ||
          (s.trim() === '[data-choice]' && choice !== null) ||
          (s.trim() === '[data-multiselect]' && el.dataset.multiselect !== undefined) ||
          (s.trim().startsWith('.') && classes.has(s.trim().slice(1))));
      },
      closest(selector) {
        return el.matches(selector) ? el : parent?.closest(selector) || null;
      },
      querySelectorAll(selector) {
        return choices.filter(candidate => {
          let ancestor = candidate.parent;
          while (ancestor && ancestor !== el) ancestor = ancestor.parent;
          return ancestor === el && candidate.matches(selector);
        });
      },
      hasAttribute: n => attrs.has(n),
      getAttribute: n => attrs.get(n) ?? null,
      setAttribute: (n, v) => attrs.set(n, String(v)),
      classList: {
        contains: n => classes.has(n), add: n => classes.add(n), remove: n => classes.delete(n),
        toggle(n) { if (classes.has(n)) classes.delete(n); else classes.add(n); }
      },
      click() {
        e.dispatch('click', el, { activate() {
          for (let ancestor = el; ancestor; ancestor = ancestor.parent) {
            if (ancestor.dataset.choice !== undefined) e.window.toggleSelect(ancestor);
          }
        } });
      }
    };
    if (choice !== null) choices.push(el);
    return el;
  }
  container = element('div');
  container.classList.add(groupClass);
  if (multiselect) container.dataset.multiselect = '';
  const a = element('div', container, 'a');
  const b = element('div', container, 'b');
  const button = element('button', container, 'native');
  const label = element('span', a);
  const buttonLabel = element('span', button);
  const input = element('input', a);
  const editable = element('div', a);
  editable.isContentEditable = true;
  return { e, a, b, button, label, buttonLabel, input, editable, element, container,
    key(target, key, options) { return e.dispatch('keydown', target, { key, ...options }); } };
}

test('non-native choices enter Tab order without overriding authored semantics', () => {
  const c = choiceFixture();
  c.b.setAttribute('role', 'switch');
  c.b.setAttribute('tabindex', '-1');
  c.e.boot();
  assert.strictEqual(c.a.getAttribute('role'), 'button');
  assert.strictEqual(c.a.getAttribute('tabindex'), '0');
  assert.strictEqual(c.a.getAttribute('aria-pressed'), 'false');
  assert.strictEqual(c.b.getAttribute('role'), 'switch');
  assert.strictEqual(c.b.getAttribute('tabindex'), '-1');
  assert.strictEqual(c.button.getAttribute('role'), null);
  assert.strictEqual(c.button.getAttribute('tabindex'), null);
});

test('bare anchors are tabbable and activate exactly once per Enter or Space', () => {
  const c = choiceFixture();
  const anchor = c.element('a', null, 'anchor');
  const link = c.element('a', null, 'link');
  link.setAttribute('href', '#destination');
  c.e.boot(); c.e.last().open();
  assert.strictEqual(anchor.getAttribute('tabindex'), '0');
  assert.strictEqual(anchor.getAttribute('role'), 'button');
  assert.strictEqual(anchor.getAttribute('aria-pressed'), 'false');
  c.key(anchor, 'Enter');
  assert.deepStrictEqual(c.e.sent.map(event => event.choice), ['anchor']);
  assert.strictEqual(anchor.getAttribute('aria-pressed'), 'true');
  assert.strictEqual(c.key(anchor, ' ').defaultPrevented, true);
  assert.deepStrictEqual(c.e.sent.map(event => event.choice), ['anchor', 'anchor']);
  assert.strictEqual(link.getAttribute('tabindex'), null);
  c.key(link, 'Enter');
  c.key(link, ' ');
  assert.strictEqual(c.e.sent.length, 2);
});

test('native toggle buttons initialize aria without replacing explicit attributes', () => {
  const c = choiceFixture();
  const selected = c.element('button', null, 'selected');
  selected.classList.add('selected');
  const explicit = c.element('button', null, 'explicit');
  explicit.setAttribute('aria-pressed', 'mixed');
  explicit.setAttribute('role', 'switch');
  explicit.setAttribute('tabindex', '-1');
  const input = c.element('input', null, 'input');
  c.e.boot();
  assert.strictEqual(c.button.getAttribute('aria-pressed'), 'false');
  assert.strictEqual(selected.getAttribute('aria-pressed'), 'true');
  assert.strictEqual(explicit.getAttribute('aria-pressed'), 'mixed');
  assert.strictEqual(explicit.getAttribute('role'), 'switch');
  assert.strictEqual(explicit.getAttribute('tabindex'), '-1');
  assert.strictEqual(c.button.getAttribute('role'), null);
  assert.strictEqual(c.button.getAttribute('tabindex'), null);
  assert.strictEqual(input.getAttribute('aria-pressed'), null);
  assert.strictEqual(c.e.sent.length, 0);
});

test('Enter and Space use one click path and synchronize single selection aria', () => {
  const c = choiceFixture(); c.e.boot(); c.e.last().open();
  c.key(c.label, 'Enter');
  assert.strictEqual(c.e.sent.length, 1);
  assert.strictEqual(c.e.sent[0].choice, 'a');
  assert.strictEqual(c.a.getAttribute('aria-pressed'), 'true');
  assert.strictEqual(c.key(c.b, ' ').defaultPrevented, true);
  assert.strictEqual(c.e.sent.length, 2);
  assert.strictEqual(c.a.getAttribute('aria-pressed'), 'false');
  assert.strictEqual(c.b.getAttribute('aria-pressed'), 'true');
  c.key(c.b, ' ', { repeat: true });
  c.key(c.a, 'Enter', { repeat: true });
  assert.strictEqual(c.e.sent.length, 2);
  c.button.click();
  assert.strictEqual(c.e.sent.length, 3);
  assert.strictEqual(c.button.getAttribute('aria-pressed'), 'true');
  c.a.click();
  assert.strictEqual(c.button.getAttribute('aria-pressed'), 'false');
  assert.strictEqual(c.button.classList.contains('selected'), false);
});

test('multiselect toggles aria independently', () => {
  const c = choiceFixture(true); c.e.boot(); c.e.last().open();
  c.key(c.a, ' '); c.key(c.b, 'Enter'); c.key(c.a, ' ');
  assert.strictEqual(c.a.getAttribute('aria-pressed'), 'false');
  assert.strictEqual(c.b.getAttribute('aria-pressed'), 'true');
  assert.strictEqual(c.e.sent.length, 3);
});

test('native descendants, editable text, modifiers and handled keys never synthesize clicks', () => {
  const c = choiceFixture(); c.e.boot(); c.e.last().open();
  const nativeChildren = ['a', 'select', 'textarea'].map(tag => {
    const child = c.element(tag, c.a);
    if (tag === 'a') child.setAttribute('href', '#destination');
    return c.element('span', child);
  });
  for (const target of [c.button, c.buttonLabel, c.input, c.editable, ...nativeChildren]) {
    for (const key of ['Enter', ' ']) assert.strictEqual(c.key(target, key).defaultPrevented, false);
  }
  for (const options of [{ altKey: true }, { ctrlKey: true }, { metaKey: true }, { defaultPrevented: true }]) {
    c.key(c.a, 'Enter', options);
  }
  c.key(c.a, 'Tab');
  assert.strictEqual(c.e.sent.length, 0);
  // Нативный click приходит от браузера, а не от обработчика клавиатуры helper.
  c.e.dispatch('click', c.buttonLabel, { activate: () => c.e.window.toggleSelect(c.button) });
  assert.strictEqual(c.e.sent.length, 1);
  assert.strictEqual(c.e.sent[0].choice, 'native');
});

test('single selections replace and clear, reporting each current snapshot', () => {
  const c = choiceFixture(); c.e.boot(); c.e.last().open();
  for (const el of [c.a, c.b, c.b]) el.click();
  assert.deepStrictEqual(c.e.sent.map(({ choice, selected, selectedChoices }) =>
    ({ choice, selected, selectedChoices })), [
    { choice: 'a', selected: true, selectedChoices: ['a'] },
    { choice: 'b', selected: true, selectedChoices: ['b'] },
    { choice: 'b', selected: false, selectedChoices: [] }
  ]);
  assert.strictEqual(c.b.getAttribute('aria-pressed'), 'false');
  assert.strictEqual(c.e.window.selectedChoice, null);
  assert.deepStrictEqual(c.e.window.selectedChoices, []);
});

test('custom wrappers and ungrouped choices toggle independently in DOM order', () => {
  for (const multiselect of [false, true]) {
    const c = choiceFixture(multiselect, 'choicebar'); c.e.boot(); c.e.last().open();
    for (const el of [c.b, c.a, c.a, c.b, c.button, c.button]) el.click();
    assert.deepStrictEqual(c.e.sent.map(event => event.selectedChoices),
      [['b'], ['a', 'b'], ['b'], [], ['native'], []]);
    assert.strictEqual(c.e.window.selectedChoice, null);
  }
});

test('nearest groups isolate independent and nested questions, including mixed cards/options', () => {
  const c = choiceFixture();
  const nested = c.element('section', c.container);
  nested.classList.add('cards');
  const x = c.element('div', nested, 'x');
  const y = c.element('button', nested, 'y');
  const multi = c.element('div', nested);
  multi.dataset.multiselect = '';
  const m = c.element('div', multi, 'm');
  const separate = c.element('section', null);
  separate.classList.add('options');
  const z = c.element('div', separate, 'z');
  c.e.boot(); c.e.last().open();
  for (const el of [x, z, m, c.a, y, c.b]) el.click();
  assert.deepStrictEqual(c.e.sent.at(-1).selectedChoices, ['b', 'y', 'm', 'z']);
  assert.strictEqual(x.getAttribute('aria-pressed'), 'false');
  assert.strictEqual(m.getAttribute('aria-pressed'), 'true');
});

test('toggle API keeps latest choices and does not leave a deselected compatibility value', () => {
  const c = choiceFixture(true); c.e.boot();
  for (const el of [c.a, c.b, c.b]) c.e.window.toggleSelect(el);
  assert.deepStrictEqual(c.e.window.selectedChoices, ['a']);
  assert.strictEqual(c.e.window.selectedChoice, 'a');
  assert.strictEqual(c.e.sent.length, 0);
});

test('offline snapshots survive reconnect and delayed explicit send without being recomputed', () => {
  const c = choiceFixture(); c.e.boot();
  c.a.click(); c.a.click();
  c.e.window.brainstorm.choice('separate', { detail: 1 });
  c.e.last().open(); c.e.last().close();
  c.b.click(); c.b.click();
  c.e.fireReconnect(); c.e.last().open();
  assert.deepStrictEqual(c.e.sent.filter(event => event.type === 'click').map(event => event.selectedChoices),
    [['a'], [], ['b'], []]);
  assert.deepStrictEqual(c.e.sent[2], { type: 'choice', value: 'separate', detail: 1, timestamp: 1000 });
  const delayed = c.e.sent[0];
  c.e.window.brainstorm.send(delayed);
  assert.deepStrictEqual(c.e.sent.at(-1).selectedChoices, ['a']);
});

test('legacy and JSON click-only controls never borrow the previous toggle snapshot', () => {
  const c = choiceFixture(); c.e.boot(); c.e.last().open();
  c.a.click();
  c.e.dispatch('click', c.b);
  c.e.window.brainstorm.send({ type: 'click', choice: 'custom' });
  c.e.window.toggleSelect(c.b);
  c.e.dispatch('click', c.b);
  for (const event of [c.e.sent[1], c.e.sent[2], c.e.sent[3]]) {
    assert.strictEqual(Object.hasOwn(event, 'selectedChoices'), false);
    assert.strictEqual(Object.hasOwn(event, 'selected'), false);
  }
  assert.deepStrictEqual(c.e.window.selectedChoices, ['b']);
  const fresh = choiceFixture(); fresh.e.boot();
  assert.strictEqual(fresh.e.window.selectedChoice, null);
  assert.deepStrictEqual(fresh.e.window.selectedChoices, []);
});

test('keyboard and native label clicks report a single reversible snapshot per action', () => {
  const c = choiceFixture(); c.e.boot(); c.e.last().open();
  c.key(c.label, 'Enter'); c.key(c.a, ' ');
  c.e.dispatch('click', c.buttonLabel, { activate: () => c.e.window.toggleSelect(c.button) });
  c.e.dispatch('click', c.buttonLabel, { activate: () => c.e.window.toggleSelect(c.button) });
  assert.deepStrictEqual(c.e.sent.map(event => [event.choice, event.selected, event.selectedChoices]),
    [['a', true, ['a']], ['a', false, []], ['native', true, ['native']], ['native', false, []]]);
});

test('nested bubbling toggles only the nearest choice and keeps the sibling answer', () => {
  const c = choiceFixture();
  const nested = c.element('section', c.a);
  nested.classList.add('cards');
  const inner = c.element('button', nested, 'inner');
  c.e.boot(); c.e.last().open();
  c.b.click();
  inner.click();
  assert.deepStrictEqual(c.e.window.selectedChoices, ['b', 'inner']);
  assert.deepStrictEqual(c.e.sent.at(-1).selectedChoices, ['b', 'inner']);
  assert.strictEqual(c.e.sent.at(-1).choice, 'inner');
  assert.strictEqual(c.a.getAttribute('aria-pressed'), 'false');
  assert.strictEqual(c.b.getAttribute('aria-pressed'), 'true');
  assert.strictEqual(c.e.sent.length, 2);
});

test('a stopped click does not leave capture state that blocks later direct toggles', () => {
  const c = choiceFixture();
  c.e.boot();
  c.e.dispatch('click', c.a, { stopBeforeDocument: true,
    activate: () => c.e.window.toggleSelect(c.a) });
  c.e.window.toggleSelect(c.b);
  assert.deepStrictEqual(c.e.window.selectedChoices, ['b']);
});

test('reconnect reconciles screen before flushing and reloads stale UI without a click', () => {
  for (const queued of [false, true]) {
    const c = choiceFixture();
    c.e.document.currentScript.dataset.screen = 'screen-a';
    c.e.boot();
    c.e.last().open();
    c.e.last().onmessage({ data: JSON.stringify({ type: 'screen', screen: 'screen-a' }) });
    c.e.last().close();
    if (queued) { c.a.click(); c.a.click(); }
    c.e.fireReconnect(); c.e.last().open();
    assert.deepStrictEqual(c.e.sent, [], 'wait for screen reconciliation');
    c.e.last().onmessage({ data: JSON.stringify({ type: 'screen', screen: 'screen-b' }) });
    assert.strictEqual(c.e.state.reloads, 1);
    assert.deepStrictEqual(c.e.sent, [], 'never send A selections to B');
  }
});

test('same-screen reconnect flushes immutable queued snapshots including empty reset', () => {
  const c = choiceFixture();
  c.e.document.currentScript.dataset.screen = 'screen-a';
  c.e.boot(); c.e.last().open();
  c.e.last().onmessage({ data: JSON.stringify({ type: 'screen', screen: 'screen-a' }) });
  c.e.last().close();
  c.a.click(); c.a.click();
  c.e.fireReconnect(); c.e.last().open();
  assert.deepStrictEqual(c.e.sent, []);
  c.e.last().onmessage({ data: JSON.stringify({ type: 'screen', screen: 'screen-a' }) });
  assert.deepStrictEqual(c.e.sent.map(event => event.selectedChoices), [['a'], []]);
});

console.log(`\n--- Results: ${passed} passed, ${failed} failed ---`);
if (failed > 0) process.exit(1);

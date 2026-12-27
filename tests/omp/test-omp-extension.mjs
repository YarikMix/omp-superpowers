import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import test from 'node:test';

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, '../..');
const packageJsonPath = resolve(repoRoot, 'package.json');
const pkg = JSON.parse(await readFile(packageJsonPath, 'utf8'));
const ompToolsPath = resolve(repoRoot, 'skills/using-superpowers/references/omp-tools.md');

async function loadExtension() {
  const extensionPath = resolve(repoRoot, pkg.omp.extensions[0]);
  const handlers = new Map();
  const omp = {
    getActiveTools: () => [],
    on(event, handler) {
      if (!handlers.has(event)) handlers.set(event, []);
      handlers.get(event).push(handler);
    },
  };
  const mod = await import(pathToFileURL(extensionPath).href + `?cachebust=${Date.now()}-${Math.random()}`);
  mod.default(omp);
  return { handlers, factory: mod.default };
}

function firstHandler(handlers, event) {
  const eventHandlers = handlers.get(event) ?? [];
  assert.equal(eventHandlers.length, 1, `expected one ${event} handler`);
  return eventHandlers[0];
}

// OMP вызывает только обработчики, подписанные на событие.
async function emit(handlers, event, payload) {
  for (const handler of handlers.get(event) ?? []) {
    await handler({ type: event, ...payload }, {});
  }
}

function textOf(message) {
  if (typeof message.content === 'string') return message.content;
  return message.content
    .filter((part) => part.type === 'text')
    .map((part) => part.text)
    .join('\n');
}

// Проверяем контекст провайдера, а не исходник или повтор запроса.
function assertPersonalBootstrap(message) {
  const text = textOf(message);
  assert.match(text, /sole receiving-code-review owner is `@omp-utils\/code-review`/);
  assert.match(text, /never fall back to upstream\/vendor copies/);
  assert.ok(Buffer.byteLength(text) <= 3000, 'per-request bootstrap exceeds 3000 UTF-8 bytes');
  assert.match(text, /skill:\/\/brainstorming/);
  assert.match(text, /Ponytail never overrides SDD/);
  assert.equal(text.split('superpowers:using-superpowers bootstrap for omp').length - 1, 1);
}

test('OMP discovers the extension and skills without a legacy package manifest', () => {
  assert.ok(!('pi' in pkg));
  assert.ok(!pkg.keywords.includes('pi-package'));
  assert.deepEqual(pkg.omp.skills, ['./skills']);
  assert.deepEqual(pkg.omp.extensions, ['./extensions/superpowers.ts']);
});

test('controller reference reads report fresh parent thinking separately from the file', async () => {
  const { factory } = await loadExtension();
  const handlers = new Map();
  let level = 'medium';
  factory({ on: (name, handler) => handlers.set(name, [handler]), getThinkingLevel: () => level, getActiveTools: () => [] });
  const result = firstHandler(handlers, 'tool_result');
  const path = 'skill://using-superpowers/references/omp-tools.md';
  const snapshot = suffix => result({ toolName: 'read', input: { path: path + suffix }, isError: false },
    { agent: { kind: 'main' } });
  for (const [value, suffix, expected] of [
    ['medium', '', 'medium'], ['off', ':97-130', 'off'], ['max', ':raw:10,112-140', 'max'],
    [undefined, ':100+30', 'unknown'], ['auto', ':100-', 'unknown'], ['not-a-level', ':raw', 'unknown'],
  ]) {
    level = value;
    assert.deepEqual(await snapshot(suffix), { additionalContext: `SDD parent thinking: ${expected}` });
  }
});

test('workers, failed reads and unrelated tool results receive no thinking snapshot', async () => {
  const { handlers } = await loadExtension();
  const result = firstHandler(handlers, 'tool_result');
  const path = 'skill://using-superpowers/references/omp-tools.md';
  const event = { toolName: 'read', input: { path }, isError: false };
  for (const other of [
    { ...event, isError: true }, { ...event, toolName: 'write' },
    { ...event, input: { path: path + '.bak' } }, { ...event, input: { path: 'skill://brainstorming' } },
  ]) assert.equal(await result(other, { agent: { kind: 'main' } }), undefined);
  assert.equal(await result(event, { agent: { kind: 'sub' } }), undefined);
});

test('startup context injects the bootstrap as one user message', async () => {
  const { handlers } = await loadExtension();
  const context = firstHandler(handlers, 'context');

  const originalMessages = [
    { role: 'user', content: [{ type: 'text', text: 'What does this name mean?' }], timestamp: 1 },
  ];
  const result = await context({ type: 'context', messages: originalMessages }, {});

  assert.equal(result.messages.length, 2);
  assertPersonalBootstrap(result.messages[0]);
  assert.equal(result.messages[0].role, 'user');
  assert.match(textOf(result.messages[0]), /You have superpowers/);
  assert.doesNotMatch(textOf(result.messages[0]), /sdd-implementer|task\.agentModelOverrides|claude-code-tools\.md/);
  assert.equal(result.messages[1], originalMessages[0]);

  const repeatedProviderRequest = await context({ type: 'context', messages: originalMessages }, {});
  assertPersonalBootstrap(repeatedProviderRequest.messages[0]);
  assert.equal(repeatedProviderRequest.messages.length, 2);
  assert.match(textOf(repeatedProviderRequest.messages[0]), /You have superpowers/);

  const alreadyInjected = await context({ type: 'context', messages: result.messages }, {});
  assert.equal(alreadyInjected, undefined, 'bootstrap should not duplicate when already present');
});

test('bootstrap stamp is stable until compaction and isolated per factory', async () => {
  const { handlers, factory } = await loadExtension();
  const context = firstHandler(handlers, 'context');
  const originalNow = Date.now;
  let clock = 100;
  Date.now = () => clock;
  try {
    await emit(handlers, 'session_start', {});
    const first = await context({ messages: [] }, {});
    assert.equal(first.messages[0].timestamp, 100);
    clock = 200;
    await emit(handlers, 'agent_end', { messages: [] });
    const repeated = await context({ messages: [] }, {});
    assert.deepEqual(repeated.messages[0], first.messages[0]);

    // Работник получает ту же фабрику модуля, но отдельное состояние.
    const workerHandlers = new Map();
    factory({ on: (event, handler) => workerHandlers.set(event, [handler]), getActiveTools: () => [] });
    await emit(workerHandlers, 'session_start', {});
    await emit(workerHandlers, 'session_compact', {});
    const workerContext = firstHandler(workerHandlers, 'context');
    assert.equal(await workerContext({ messages: [] }, { agent: { kind: 'sub' } }), undefined);
    assert.equal((await context({ messages: [] }, {})).messages[0].timestamp, 100);

    clock = 300;
    await emit(handlers, 'session_compact', {});
    const summary = { role: 'compactionSummary', summary: 'Prior work' };
    const compacted = await context({ messages: [summary] }, {});
    assert.equal(compacted.messages[0], summary);
    assertPersonalBootstrap(compacted.messages[1]);
    assert.equal(compacted.messages[1].timestamp, 300);
    clock = 400;
    assert.deepEqual((await context({ messages: [summary] }, {})).messages[1], compacted.messages[1]);
    assert.equal(await context({ messages: compacted.messages }, {}), undefined);
  } finally {
    Date.now = originalNow;
  }
});

// Сброс до успешного перехода испортил бы метку при отмене переключения.
for (const reason of ['new', 'resume', 'fork']) {
  test(`bootstrap stamp resets only after successful session_switch (${reason})`, async () => {
    const { handlers } = await loadExtension();
    const context = firstHandler(handlers, 'context');
    const originalNow = Date.now;
    let clock = 100;
    Date.now = () => clock;
    try {
      await emit(handlers, 'session_start', {});
      const first = (await context({ messages: [] }, {})).messages[0];
      assert.equal(first.timestamp, 100);

      clock = 200;
      await emit(handlers, 'session_before_switch', { reason });
      assert.deepEqual((await context({ messages: [] }, {})).messages[0], first);

      clock = 300;
      await emit(handlers, 'session_switch', { reason });
      const switched = (await context({ messages: [] }, {})).messages[0];
      assert.equal(switched.timestamp, 300);
      assert.deepEqual(switched.content, first.content);
      clock = 400;
      assert.deepEqual((await context({ messages: [] }, {})).messages[0], switched);
    } finally {
      Date.now = originalNow;
    }
  });
}

test('quoted markers and bootstrap lookalikes cannot suppress instructions', async () => {
  const { handlers } = await loadExtension();
  const context = firstHandler(handlers, 'context');
  const seed = await context({ messages: [] }, {});
  const own = seed.messages[0];
  const summary = { role: 'compactionSummary', summary: 'Earlier work' };
  const quote = 'Please explain "superpowers:using-superpowers bootstrap for omp"';
  const lookalikes = [
    { role: 'user', content: quote },
    { role: 'user', content: [{ type: 'text', text: quote }] },
    { ...own, role: 'assistant' },
    { ...own, role: 'toolResult' },
    { role: 'user', content: textOf(own) },
    { ...own, content: [...own.content, { type: 'text', text: 'quoted by user' }] },
    { ...own, content: [{ type: 'text', text: `Quote:\n${textOf(own)}` }] },
  ];
  for (const message of lookalikes) {
    const result = await context({ messages: [summary, message] }, {});
    assert.ok(result, 'quoted content must not suppress the bootstrap');
    assert.equal(result.messages[0], summary);
    assertPersonalBootstrap(result.messages[1]);
    assert.equal(result.messages[2], message);
  }
  const user = { role: 'user', content: 'Explain this quote' };
  const result = await context({ messages: [summary, user, own] }, {});
  assertPersonalBootstrap(result.messages[1]);
  assert.equal(result.messages[2], user);
  assert.equal(await context({ messages: [summary, own, user] }, {}), undefined);
});

test('first SDD assignment can reach the worker contract from the provider message', async () => {
  const { handlers } = await loadExtension();
  const context = firstHandler(handlers, 'context');
  const messages = [{ role: 'user', content: 'Dispatch the first task of the approved SDD plan.' }];
  const result = await context({ type: 'context', messages }, {});
  const entry = textOf(result.messages[0]);
  const [, path] = entry.match(/skill:\/\/(using-superpowers\/references\/[\w-]+\.md)/) ?? [];
  assert.ok(path, 'missing on-demand tool reference');
  const reference = await readFile(resolve(repoRoot, 'skills', path), 'utf8');
  const section = reference.split('## Personal SDD and native Ponytail\n')[1]?.split('\n## ')[0];
  assert.ok(section, 'missing SDD section');
  assert.match(section, /При работе по Superpowers SDD/);
  assert.match(section, /explicit Spec\/Plan paths/);
  assert.match(section, /never complete via parking/);
  assert.match(section, /sdd-implementer/);
});

// OMP не сохраняет результат context в истории. Повторная отправка нужна
// на каждом запросе к провайдеру, в том числе после agent_end (#2083).
test('every provider request of every prompt in a session carries the bootstrap', async () => {
  const { handlers } = await loadExtension();
  const context = firstHandler(handlers, 'context');

  await emit(handlers, 'session_start', {});

  const history = [];
  const prompts = [
    { text: 'first prompt', providerRequests: 1 },
    { text: 'second prompt with a tool call', providerRequests: 2 },
    { text: 'third prompt', providerRequests: 1 },
  ];
  for (const [promptIndex, prompt] of prompts.entries()) {
    history.push({ role: 'user', content: [{ type: 'text', text: prompt.text }], timestamp: promptIndex });
    await emit(handlers, 'agent_start', {});
    for (let request = 1; request <= prompt.providerRequests; request += 1) {
      await emit(handlers, 'turn_start', {});
      const result = await context({ type: 'context', messages: structuredClone(history) }, {});
      const label = `prompt ${promptIndex + 1}, provider request ${request}`;
      assert.ok(result, `${label}: bootstrap missing`);
      assert.equal(result.messages.length, history.length + 1, `${label}: expected exactly one bootstrap message`);
      assert.match(textOf(result.messages[0]), /You have superpowers/, `${label}: bootstrap not first`);
      assertPersonalBootstrap(result.messages[0]);
      history.push({ role: 'assistant', content: [{ type: 'text', text: 'ok' }], timestamp: promptIndex });
      await emit(handlers, 'turn_end', {});
    }
    await emit(handlers, 'agent_end', { messages: [] });
    await emit(handlers, 'agent_settled', {});
  }
});

test('session_compact injects bootstrap after compaction summaries, not before compaction', async () => {
  const { handlers } = await loadExtension();
  const context = firstHandler(handlers, 'context');

  const summary = { role: 'compactionSummary', summary: 'Prior work summary', tokensBefore: 123, timestamp: 1 };
  const secondSummary = { ...summary, summary: 'More prior work' };
  const user = { role: 'user', content: [{ type: 'text', text: 'Continue' }], timestamp: 2 };
  const result = await context({ type: 'context', messages: [summary, secondSummary, user] }, {});

  assert.equal(result.messages.length, 4);
  assert.equal(result.messages[0], summary);
  assert.equal(result.messages[1], secondSummary);
  assert.equal(result.messages[2].role, 'user');
  assert.match(textOf(result.messages[2]), /You have superpowers/);
  assert.equal(result.messages[3], user);
  assertPersonalBootstrap(result.messages[2]);
});

test('OMP tools reference maps dispatch and tracking to native tools', async () => {
  assert.equal(existsSync(ompToolsPath), true, 'omp-tools.md should exist');
  const text = await readFile(ompToolsPath, 'utf8');

  // Assert against the first (action-mapping) table only. Surrounding prose and
  // the seat table mention these tokens, so matching the whole file would still
  // pass if the action table were deleted.
  const lines = text.split('\n');
  const start = lines.findIndex((line) => line.startsWith('|'));
  assert.notEqual(start, -1, 'action mapping table exists');
  let end = start;
  while (end < lines.length && lines[end].startsWith('|')) end++;
  const rows = lines.slice(start, end);
  assert.ok(
    rows.some((row) => /subagent/i.test(row) && /`task`/.test(row)),
    'action table maps subagent dispatch to task',
  );
  assert.ok(
    rows.some((row) => /task tracking/i.test(row) && /`todo`/.test(row)),
    'action table maps task tracking to todo',
  );
});

test('OMP seat table lists exactly the agents shipped in agents/*.md', async () => {
  const agentsDir = resolve(repoRoot, 'agents');
  const names = [];
  for (const file of (await readdir(agentsDir)).filter((f) => f.endsWith('.md'))) {
    const m = (await readFile(resolve(agentsDir, file), 'utf8')).match(/^---\n([\s\S]*?)\n---/);
    const name = m?.[1].match(/^name:\s*(\S+)\s*$/m)?.[1];
    assert.ok(name, `${file} has a name: frontmatter`);
    names.push(name);
  }
  assert.equal(names.length, 5);

  const text = await readFile(ompToolsPath, 'utf8');
  const seatNames = text
    .split('\n')
    .filter((line) => line.startsWith('|'))
    .map((row) => row.match(/`(sdd-[a-z-]+)`/)?.[1])
    .filter(Boolean);
  assert.deepEqual([...seatNames].sort(), [...names].sort());
});

test('reviewer memory is disabled only for the three review seats; implementers inherit', async () => {
  const agentsDir = resolve(repoRoot, 'agents');
  const policy = [];
  for (const file of (await readdir(agentsDir)).filter((file) => file.endsWith('.md')).sort()) {
    const text = await readFile(resolve(agentsDir, file), 'utf8');
    const header = text.match(/^---\n([\s\S]*?)\n---/)?.[1];
    assert.ok(header, `${file} has frontmatter`);
    const overrides = [...header.matchAll(/^memory:\s*([^\n]*)$/gm)].map((match) => match[1].trim());
    policy.push([file, overrides]);
  }
  assert.deepEqual(policy, [
    ['sdd-escalation-implementer.md', []],
    ['sdd-final-reviewer.md', ['false']],
    ['sdd-implementer.md', []],
    ['sdd-rereviewer.md', ['false']],
    ['sdd-reviewer.md', ['false']],
  ]);
});

test('context skips subagent sessions but injects for the main agent', async () => {
  const { handlers } = await loadExtension();
  const context = firstHandler(handlers, 'context');
  const messages = [{ role: 'user', content: [{ type: 'text', text: 'hi' }], timestamp: 1 }];

  assert.equal(await context({ type: 'context', messages }, { agent: { kind: 'sub' } }), undefined);
  const result = await context({ type: 'context', messages }, { agent: { kind: 'main' } });
  assert.equal(result.messages.length, 2);
});

test('.omp-plugin/plugin.json exists and is a JSON object', async () => {
  const manifestPath = resolve(repoRoot, '.omp-plugin/plugin.json');
  assert.equal(existsSync(manifestPath), true);
  const parsed = JSON.parse(await readFile(manifestPath, 'utf8'));
  assert.ok(parsed && typeof parsed === 'object' && !Array.isArray(parsed));
});

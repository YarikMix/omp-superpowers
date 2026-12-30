import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import superpowers from '../../extensions/superpowers.ts';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const complete = ['ask', 'visual_show', 'visual_compare', 'visual_events', 'visual_close'];
const capabilityCases = [
  { tools: [], available: false },
  { tools: ['ask'], available: false },
  ...complete.map(missing => ({ tools: complete.filter(name => name !== missing), available: false })),
  { tools: ['ask', 'visual_show', 'unrelated', 'visual_events', 'visual_close'], available: false },
  { tools: complete, available: true },
  { tools: [...complete, 'unrelated'], available: true },
];

function assertCapabilities(text, available) {
  if (available) {
    assert.match(text, /Visual previews available/);
    assert.match(text, /offer once via `ask`/);
    assert.match(text, /visual_compare/);
    assert.match(text, /visual_show/);
    assert.ok(Buffer.byteLength(text) <= 3000);
  } else {
    assert.match(text, /Visual previews unavailable: continue in chat without an offer/);
    assert.doesNotMatch(text, /offer once via `ask`|visual_compare/);
  }
}

// Пропуск любого обязательного инструмента не должен разрешать предложение превью
for (const { tools, available } of capabilityCases) {
  test(`bootstrap resolves current optional capabilities: ${tools.join(',') || 'absent'}`, async () => {
    const handlers = new Map();
    let active = tools;
    superpowers({ on: (name, handler) => handlers.set(name, handler), getActiveTools: () => active });
    const context = handlers.get('context');
    const first = await context({ messages: [] }, { agent: { kind: 'main' } });
    const text = first.messages[0].content[0].text;
    assert.equal(first.messages.length, 1);
    assertCapabilities(text, available);
    assert.equal(await context({ messages: first.messages }, { agent: { kind: 'main' } }), undefined);
    active = available ? [] : complete;
    const next = await context({ messages: first.messages }, { agent: { kind: 'main' } });
    assert.ok(next, 'capability changes must replace stale bootstrap guidance');
    assert.equal(next.messages.length, 1, 'replacement must not stack contradictory bootstraps');
    assertCapabilities(next.messages[0].content[0].text, !available);
    assert.equal(next.messages[0].timestamp, first.messages[0].timestamp);
    assert.equal(await context({ messages: next.messages }, { agent: { kind: 'main' } }), undefined);
  });
}

// Не подменяем решения модели: сценарий задаёт вызовы, реальные SDK и плагин проверяют согласие
const plugin = process.env.VISUAL_COMPANION_DIR;
for (const profile of ['absent', 'present', 'declined', 'cancelled']) {
test(`isolated OMP consumes documented tools: ${profile}`, { skip: !plugin, timeout: 30000 }, async () => {
  const guide = await readFile(join(root, 'skills/brainstorming/visual-companion.md'), 'utf8');
  const forms = guide.match(/<form>[^\n]*<\/form>/g) ?? [];
  assert.equal(forms.length, 2, 'both supported consent forms must reach actual OMP');
  const home = await mkdtemp(join(tmpdir(), 'superpowers-visual-'));
  const code = `
    import { createAgentSession, SessionManager, Settings } from '@oh-my-pi/pi-coding-agent';
    import { createMockModel } from '@oh-my-pi/pi-ai/providers/mock';
    import { runRpcMode } from '@oh-my-pi/pi-coding-agent/modes/rpc/rpc-mode';
    import { loadExtensions } from '@oh-my-pi/pi-coding-agent/extensibility/extensions/loader';
    let serverStarts = 0;
    const serve = Bun.serve.bind(Bun);
    Bun.serve = (...args) => { serverStarts++; return serve(...args); };
    const loaded = await loadExtensions(${JSON.stringify([join(root, 'extensions/superpowers.ts'), ...(profile !== 'absent' ? [join(plugin, 'src/extension.ts')] : [])])}, process.env.HOME);
    if (loaded.errors.length) throw new Error(JSON.stringify(loaded.errors));
    const model = createMockModel({ provider:'local', id:'consumer-fixture', handler(context) {
      const bootstrap = context.messages.find(message => Array.isArray(message.content) && message.content.some(part => part.type === 'text' && part.text.includes('superpowers:using-superpowers bootstrap for omp')));
      console.log(JSON.stringify({ type:'consumer_context', serverStarts, bootstrap:bootstrap?.content.find(part => part.type === 'text')?.text }));
      const last = context.messages.at(-1);
      const text = typeof last?.content === 'string' ? last.content : last?.content.filter(b => b.type === 'text').map(b => b.text).join('\\n');
      const encoded = last?.role === 'user' ? /CALL:([A-Za-z0-9+/=]+)/.exec(text ?? '') : null;
      if (encoded) return { content:[{ type:'toolCall', ...JSON.parse(Buffer.from(encoded[1], 'base64').toString()) }] };
      return { content:['Continue in chat'] };
    }});
    const created = await createAgentSession({ cwd:process.env.HOME, agentDir:process.env.PI_CODING_AGENT_DIR,
      settings:Settings.isolated({'advisor.enabled':false,'memory.backend':'off','providers.cacheWarming':'off'}),
      sessionManager:SessionManager.inMemory(process.env.HOME), model, preloadedExtensions:loaded, disableExtensionDiscovery:true,
      skills:[],rules:[],contextFiles:[],noContextFiles:true,promptTemplates:[],slashCommands:[],enableMCP:false,enableLsp:false,enableIrc:false,
      skipPythonPreflight:true,bindProcessState:false,cacheWarming:'off',autoTitle:false,hasUI:true,
      toolNames:${JSON.stringify(profile !== 'absent' ? complete : ['ask'])},requireYieldTool:false,systemPrompt:'Execute fixture calls only',autoApprove:true,
      disableModelFallback:true,disableServerSideFallback:true });
    created.session.agent.streamFn = model.stream;
    await runRpcMode(created.session, { setToolUIContext:created.setToolUIContext });
  `;
  const child = spawn(process.env.BUN_BINARY || 'bun', ['-e', code], {
    cwd: plugin,
    env: { HOME: home, XDG_CONFIG_HOME: join(home, 'config'), XDG_CACHE_HOME: join(home, 'cache'), PI_CODING_AGENT_DIR: join(home, 'omp'), PATH: process.env.PATH },
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  let stderr = '';
  child.stderr.on('data', data => { stderr += data; });
  const frames = [];
  const waiters = new Set();
  let answer = profile === 'declined' ? 'no' : 'yes';
  const send = value => child.stdin.write(JSON.stringify(value) + '\n');
  const lines = createInterface({ input: child.stdout });
  lines.on('line', line => {
    const frame = JSON.parse(line);
    frames.push(frame);
    if (frame.type === 'extension_ui_request' && frame.method === 'form') {
      if (profile === 'cancelled') send({ type: 'extension_ui_response', id: frame.id, cancelled: true });
      else send({ type: 'extension_ui_response', id: frame.id, data: { visual_companion: answer } });
    }
    if (frame.type === 'extension_ui_request' && frame.method === 'confirm') {
      send({ type: 'extension_ui_response', id: frame.id, confirmed: false });
    }
    for (const waiter of waiters) if (waiter.predicate(frame)) { clearTimeout(waiter.timer); waiters.delete(waiter); waiter.resolve(frame); }
  });
  const exited = new Promise((resolveExit, reject) => { child.on('error', reject); child.on('exit', code => resolveExit(code)); });
  const waitFor = predicate => {
    const found = frames.find(predicate);
    if (found) return Promise.resolve(found);
    return new Promise((resolveWait, reject) => {
      const waiter = { predicate, resolve: resolveWait, timer: setTimeout(() => { waiters.delete(waiter); reject(new Error('OMP response deadline: ' + stderr)); }, 8000) };
      waiters.add(waiter);
    });
  };
  let sequence = 0;
  async function call(name, args = {}) {
    const start = frames.length;
    const id = 'prompt-' + ++sequence;
    send({ type: 'prompt', id, message: 'CALL:' + Buffer.from(JSON.stringify({ name, arguments: args })).toString('base64') });
    await waitFor(frame => frame.type === 'prompt_result' && frame.id === id);
    const result = frames.slice(start).find(frame => frame.type === 'tool_execution_end' && frame.toolName === name);
    assert.ok(result, 'actual registered tool must execute');
    return result;
  }
  try {
    await waitFor(frame => frame.type === 'ready');
    if (profile === 'absent') {
      const id = 'chat';
      send({ type: 'prompt', id, message: 'Compare the layouts in chat' });
      await waitFor(frame => frame.type === 'prompt_result' && frame.id === id);
      const contexts = frames.filter(frame => frame.type === 'consumer_context');
      assert.ok(contexts.length > 0);
      for (const context of contexts) {
        assert.match(context.bootstrap, /Visual previews unavailable/);
        assert.equal(context.serverStarts, 0);
      }
      assert.equal(frames.filter(frame => frame.type === 'tool_execution_start' || frame.method === 'form' || frame.method === 'confirm').length, 0);
      return;
    }
    if (profile === 'declined' || profile === 'cancelled') {
      await call('ask', { html: forms[0] });
      assert.equal((await call('visual_show', { title: 'No', html: 'No' })).isError, true);
      assert.equal((await call('visual_show', { title: 'Again', html: 'No' })).isError, true);
      assert.equal(frames.filter(frame => frame.method === 'confirm').length, 0);
      assert.equal(frames.filter(frame => frame.method === 'form').length, 1);
      for (const context of frames.filter(frame => frame.type === 'consumer_context')) assert.equal(context.serverStarts, 0);
      return;
    }
    for (const html of forms) {
      await call('ask', { html });
      const shown = await call('visual_show', { title: 'Options', html: '<button data-choice="a">A</button>' });
      assert.equal(shown.isError, false);
      assert.equal(typeof shown.result.details.screenId, 'string');
      assert.deepEqual((await call('visual_events', { screenId: shown.result.details.screenId })).result.details, { event: null });
      assert.deepEqual((await call('visual_close')).result.details, { closed: true });
    }
    assert.equal(frames.filter(frame => frame.method === 'confirm').length, 0, 'recognized consent must not ask twice');
    assert.equal((await call('visual_events', { screenId: 'unknown' })).isError, true);
    const contexts = frames.filter(frame => frame.type === 'consumer_context');
    assert.ok(contexts.length > 0);
    for (const context of contexts) assert.match(context.bootstrap, /Visual previews available/);
    assert.equal(contexts[0].serverStarts, 0, 'loading both extensions must not start a server');
    assert.equal(contexts.at(-1).serverStarts, 1, 'two discussions reuse the session listener');
    answer = 'no';
    await call('ask', { html: forms[0] });
    assert.equal((await call('visual_show', { title: 'Declined', html: 'No' })).isError, true);
    assert.equal((await call('visual_show', { title: 'Again', html: 'No' })).isError, true);
    assert.equal(frames.filter(frame => frame.method === 'confirm').length, 0, 'refusal must not trigger another question');
  } finally {
    child.stdin.end();
    const timer = setTimeout(() => child.kill('SIGTERM'), 3000);
    const exit = await exited;
    clearTimeout(timer);
    for (const waiter of waiters) clearTimeout(waiter.timer);
    lines.close();
    await rm(home, { recursive: true, force: true });
    assert.equal(exit, 0, stderr);
    assert.doesNotMatch(stderr, /error:/i);
  }
});
}

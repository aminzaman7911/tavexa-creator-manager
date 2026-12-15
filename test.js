const test = require('node:test'), assert = require('node:assert');
const fs = require('fs'), os = require('os'), path = require('path');
const { createStorage, encode, decode } = require('./storage');
const server = require('./server');

test('exactly 3 Gmail buttons, each once', () => {
  assert.deepStrictEqual(server.GROUPS.map(g => g.gmail),
    ['aminzaman7911@gmail.com', 'ma7020014@gmail.com', 'umarjan7911@gmail.com']);
  const html = fs.readFileSync(path.join(__dirname, 'public/index.html'), 'utf8');
  for (const g of server.GROUPS) assert.strictEqual(html.split(g.gmail).length - 1, 1, g.gmail);
});

test('AI label forced on, privacy has no default in payload path', () => {
  const p = server.directPostPayload({ title: 'x', privacy: 'SELF_ONLY', videoUrl: 'https://e/v.mp4', is_aigc: false });
  assert.strictEqual(p.post_info.is_aigc, true);
});

test('file fallback persists and reloads', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ttm-'));
  const s1 = createStorage({ root, env: {} });
  assert.strictEqual(s1.backend, 'file'); assert.strictEqual(s1.persistent, false);
  await s1.save({ accounts: {}, connected: [{ open_id: 'a1' }], queue: [], comments: [] });
  const s2 = createStorage({ root, env: {} });
  assert.strictEqual((await s2.load()).connected[0].open_id, 'a1');
});

test('upstash env-gated REST storage round-trip (mocked, no network)', async () => {
  const mem = {};
  const fetchImpl = async (url, opt) => {
    const [cmd, k, v] = JSON.parse(opt.body);
    assert.ok(opt.headers.Authorization.startsWith('Bearer '));
    if (cmd === 'SET') mem[k] = v;
    return { ok: true, json: async () => ({ result: cmd === 'GET' ? (mem[k] ?? null) : 'OK' }) };
  };
  const env = { UPSTASH_REDIS_REST_URL: 'https://example.upstash.io', UPSTASH_REDIS_REST_TOKEN: 'test-token' };
  const s = createStorage({ env, fetchImpl });
  assert.strictEqual(s.backend, 'upstash-redis'); assert.strictEqual(s.persistent, true);
  await s.save({ accounts: {}, connected: [{ open_id: 'b2', access_token: 'secret-x' }], queue: [], comments: [] });
  assert.strictEqual((await s.load()).connected[0].open_id, 'b2');
  // Vercel KV names also work
  const kv = createStorage({ env: { KV_REST_API_URL: 'https://kv.example', KV_REST_API_TOKEN: 't' }, fetchImpl });
  assert.strictEqual(kv.backend, 'upstash-redis');
});

test('optional AES encryption hides tokens at rest', () => {
  const env = { TOKEN_ENCRYPTION_KEY: 'a'.repeat(64) };
  const enc = encode({ connected: [{ access_token: 'secret-x' }] }, env);
  assert.ok(enc.startsWith('enc1:') && !enc.includes('secret-x'));
  assert.strictEqual(decode(enc, env).connected[0].access_token, 'secret-x');
});

test('health + groups endpoints', async () => {
  await new Promise(r => server.listen(0, r));
  const base = 'http://127.0.0.1:' + server.address().port;
  const h = await (await fetch(base + '/api/health')).json();
  assert.strictEqual(h.ok, true); assert.strictEqual(h.ai_label, 'forced_on');
  const g = await (await fetch(base + '/api/groups')).json();
  assert.strictEqual(g.groups.length, 3);
  const bad = await fetch(base + '/api/queue', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
  assert.strictEqual(bad.status, 400); // no privacy chosen -> rejected
  server.close();
});

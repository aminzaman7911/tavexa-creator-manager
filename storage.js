// Persistent token storage, free tier, no secrets in code.
// Primary: Upstash Redis REST (free) or Vercel KV (same REST protocol),
// enabled only when env vars exist:
//   UPSTASH_REDIS_REST_URL + UPSTASH_REDIS_REST_TOKEN   (Upstash free)
//   or KV_REST_API_URL + KV_REST_API_TOKEN              (Vercel KV)
// Fallback: local file data/store.json (mode 600) — fine locally, NOT
// persistent on Vercel serverless, so set the env vars in production.
// Optional TOKEN_ENCRYPTION_KEY (64 hex chars = 32 bytes) encrypts the
// stored JSON with AES-256-GCM before it leaves the server.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const KEY = 'tavexa:tiktok:store:v1';
const EMPTY = () => ({ accounts: {}, connected: [], queue: [], comments: [] });

function redisEnv(env = process.env) {
  const url = env.UPSTASH_REDIS_REST_URL || env.KV_REST_API_URL;
  const token = env.UPSTASH_REDIS_REST_TOKEN || env.KV_REST_API_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ''), token } : null;
}
function encKey(env = process.env) {
  const k = env.TOKEN_ENCRYPTION_KEY || '';
  return /^[0-9a-fA-F]{64}$/.test(k) ? Buffer.from(k, 'hex') : null;
}
function encode(obj, env) {
  const plain = JSON.stringify(obj), key = encKey(env);
  if (!key) return plain;
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key, iv);
  const ct = Buffer.concat([c.update(plain, 'utf8'), c.final()]);
  return 'enc1:' + iv.toString('base64') + ':' + c.getAuthTag().toString('base64') + ':' + ct.toString('base64');
}
function decode(str, env) {
  if (!str) return EMPTY();
  if (str.startsWith('enc1:')) {
    const key = encKey(env); if (!key) throw new Error('TOKEN_ENCRYPTION_KEY required to read stored tokens');
    const [, iv, tag, ct] = str.split(':');
    const d = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(iv, 'base64'));
    d.setAuthTag(Buffer.from(tag, 'base64'));
    str = Buffer.concat([d.update(Buffer.from(ct, 'base64')), d.final()]).toString('utf8');
  }
  const o = JSON.parse(str);
  return { ...EMPTY(), ...o };
}

function createStorage({ root = __dirname, env = process.env, fetchImpl = fetch } = {}) {
  const file = path.join(root, 'data', 'store.json');
  const redis = redisEnv(env);
  async function cmd(args) {
    const r = await fetchImpl(redis.url, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + redis.token, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
    });
    if (!r.ok) throw new Error('storage HTTP ' + r.status);
    return (await r.json()).result;
  }
  return {
    backend: redis ? 'upstash-redis' : 'file',
    persistent: !!redis,
    async load() {
      if (redis) return decode(await cmd(['GET', KEY]), env);
      try { return decode(fs.readFileSync(file, 'utf8'), env); } catch { return EMPTY(); }
    },
    async save(store) {
      const data = encode(store, env);
      if (redis) { await cmd(['SET', KEY, data]); return; }
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, data, { mode: 0o600 });
    },
  };
}
module.exports = { createStorage, redisEnv, encode, decode, EMPTY };

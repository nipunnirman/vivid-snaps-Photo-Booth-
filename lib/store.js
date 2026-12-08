// Claim storage.
// On Vercel: Upstash Redis (add it from Vercel → Storage → Marketplace → Upstash Redis;
// it sets KV_REST_API_URL / KV_REST_API_TOKEN or UPSTASH_REDIS_REST_URL / _TOKEN automatically).
// Locally without those variables: a JSON file in data/claims.local.json.
import fs from 'node:fs';
import path from 'node:path';

const REDIS_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const REDIS_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const KEY = process.env.CLAIMS_KEY || 'photobooth:claims';
const LOCAL_FILE = path.join(process.cwd(), 'data', 'claims.local.json');

export const usingRedis = Boolean(REDIS_URL && REDIS_TOKEN);

export function storageProblem() {
  if (!usingRedis && process.env.VERCEL) {
    return 'Database not connected. In Vercel, open Storage → add Upstash Redis to this project, then redeploy.';
  }
  return null;
}

async function redis(args) {
  const res = await fetch(REDIS_URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${REDIS_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(args),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.error) throw new Error(data.error || `Redis error ${res.status}`);
  return data.result;
}

function readLocal() {
  try { return JSON.parse(fs.readFileSync(LOCAL_FILE, 'utf8')); } catch { return {}; }
}
function writeLocal(obj) {
  fs.mkdirSync(path.dirname(LOCAL_FILE), { recursive: true });
  fs.writeFileSync(LOCAL_FILE, JSON.stringify(obj, null, 2));
}

/** All claims as { personId: { time, source } } */
export async function getClaims() {
  if (!usingRedis) return readLocal();
  const flat = (await redis(['HGETALL', KEY])) || [];
  const out = {};
  for (let i = 0; i < flat.length; i += 2) {
    try { out[flat[i]] = JSON.parse(flat[i + 1]); } catch { /* skip bad entry */ }
  }
  return out;
}

/** Atomically claim. Returns { ok: true, claim } or { ok: false, claim: existing }. */
export async function claim(id, source = 'qr') {
  const value = { time: new Date().toISOString(), source };
  if (!usingRedis) {
    const all = readLocal();
    if (all[id]) return { ok: false, claim: all[id] };
    all[id] = value;
    writeLocal(all);
    return { ok: true, claim: value };
  }
  const added = await redis(['HSETNX', KEY, id, JSON.stringify(value)]);
  if (added === 1) return { ok: true, claim: value };
  const existing = await redis(['HGET', KEY, id]);
  return { ok: false, claim: existing ? JSON.parse(existing) : null };
}

export async function unclaim(id) {
  if (!usingRedis) {
    const all = readLocal();
    delete all[id];
    writeLocal(all);
    return;
  }
  await redis(['HDEL', KEY, id]);
}

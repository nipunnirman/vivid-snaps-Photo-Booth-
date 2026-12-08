// Claim storage.
// With MONGODB_URI set (Vercel + local .env): MongoDB Atlas, collection "claims",
//   one document per person: { _id: personId, time, source }. _id is unique, so a name
//   can only be claimed once even if two phones press OK at the same moment.
// Without MONGODB_URI locally: a JSON file in data/claims.local.json.
import fs from 'node:fs';
import path from 'node:path';
import { MongoClient } from 'mongodb';

const URI = process.env.MONGODB_URI;
const DB_NAME = process.env.MONGODB_DB || 'photobooth';
const LOCAL_FILE = path.join(process.cwd(), 'data', 'claims.local.json');

export const usingMongo = Boolean(URI);

export function storageProblem() {
  if (!usingMongo && process.env.VERCEL) {
    return 'Database not connected. In Vercel → Settings → Environment Variables, add MONGODB_URI, then redeploy.';
  }
  return null;
}

// Reuse one connection across serverless invocations.
let collectionPromise = globalThis.__pbClaims;
function claims() {
  if (!collectionPromise) {
    const client = new MongoClient(URI, { maxPoolSize: 5, serverSelectionTimeoutMS: 8000 });
    collectionPromise = globalThis.__pbClaims = client.connect()
      .then((c) => c.db(DB_NAME).collection('claims'))
      .catch((e) => { collectionPromise = globalThis.__pbClaims = null; throw e; });
  }
  return collectionPromise;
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
  if (!usingMongo) return readLocal();
  const docs = await (await claims()).find({}).toArray();
  return Object.fromEntries(docs.map((d) => [d._id, { time: d.time, source: d.source }]));
}

/** Claim once. Returns { ok: true, claim } or { ok: false, claim: existing }. */
export async function claim(id, source = 'qr') {
  const value = { time: new Date().toISOString(), source };
  if (!usingMongo) {
    const all = readLocal();
    if (all[id]) return { ok: false, claim: all[id] };
    all[id] = value;
    writeLocal(all);
    return { ok: true, claim: value };
  }
  const col = await claims();
  try {
    await col.insertOne({ _id: id, ...value });
    return { ok: true, claim: value };
  } catch (e) {
    if (e?.code !== 11000) throw e; // 11000 = duplicate key → already claimed
    const existing = await col.findOne({ _id: id });
    return { ok: false, claim: existing ? { time: existing.time, source: existing.source } : null };
  }
}

export async function unclaim(id) {
  if (!usingMongo) {
    const all = readLocal();
    delete all[id];
    writeLocal(all);
    return;
  }
  await (await claims()).deleteOne({ _id: id });
}

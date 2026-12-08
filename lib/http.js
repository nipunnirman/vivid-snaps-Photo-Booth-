// Small helpers so the same handlers run on Vercel and in the local dev server.
export function send(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

export async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') {
    try { return JSON.parse(req.body); } catch { return {}; }
  }
  const chunks = [];
  for await (const c of req) chunks.push(c);
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch { return {}; }
}

export function adminPinProblem(req) {
  const pin = process.env.ADMIN_PIN || (process.env.VERCEL ? '' : '1234');
  if (!pin) return 'ADMIN_PIN is not set. Add it in Vercel → Settings → Environment Variables, then redeploy.';
  const given = String(req.headers['x-admin-pin'] || '');
  return given === pin ? null : 'Wrong PIN';
}

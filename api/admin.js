// GET  /api/admin            — full list with collection times (needs x-admin-pin header)
// POST /api/admin {action,id} — action "mark" (collected without QR) or "reset" (undo)
import { departments, people } from '../lib/people.js';
import { getClaims, claim, unclaim, storageProblem } from '../lib/store.js';
import { send, readBody, adminPinProblem } from '../lib/http.js';

export default async function handler(req, res) {
  const pinProblem = adminPinProblem(req);
  if (pinProblem) return send(res, 401, { error: pinProblem });
  const problem = storageProblem();
  if (problem) return send(res, 503, { error: problem });

  try {
    if (req.method === 'GET') {
      return send(res, 200, { departments, people, claims: await getClaims(), now: new Date().toISOString() });
    }
    if (req.method === 'POST') {
      const { action, id } = await readBody(req);
      if (!people.some((p) => p.id === id)) return send(res, 404, { error: 'Unknown person' });
      if (action === 'mark') {
        const r = await claim(id, 'admin');
        return send(res, 200, { ok: true, already: !r.ok });
      }
      if (action === 'reset') {
        await unclaim(id);
        return send(res, 200, { ok: true });
      }
      return send(res, 400, { error: 'Unknown action' });
    }
    send(res, 405, { error: 'Method not allowed' });
  } catch (e) {
    console.error('[photobooth]', e);
    send(res, 500, { error: 'Server error. Please try again.' });
  }
}

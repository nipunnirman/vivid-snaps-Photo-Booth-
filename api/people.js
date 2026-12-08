// GET /api/people — departments, names and who has already collected (for the guest page)
import { departments, people } from '../lib/people.js';
import { getClaims, storageProblem } from '../lib/store.js';
import { send } from '../lib/http.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return send(res, 405, { error: 'Method not allowed' });
  const problem = storageProblem();
  if (problem) return send(res, 503, { error: problem });
  try {
    const claims = await getClaims();
    const claimed = {};
    for (const [id, c] of Object.entries(claims)) claimed[id] = c.time;
    send(res, 200, { departments, people, claimed });
  } catch (e) {
    console.error('[photobooth]', e);
    send(res, 500, { error: 'Could not load the list. Please try again.' });
  }
}

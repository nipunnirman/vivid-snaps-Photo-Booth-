// POST /api/claim { id } — a guest confirms their name and collects the photo
import { people, departments } from '../lib/people.js';
import { claim, storageProblem } from '../lib/store.js';
import { send, readBody } from '../lib/http.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'Method not allowed' });
  const problem = storageProblem();
  if (problem) return send(res, 503, { error: problem });

  const { id } = await readBody(req);
  const person = people.find((p) => p.id === id);
  if (!person) return send(res, 404, { error: 'Name not found on the guest list.' });
  const dept = departments.find((d) => d.id === person.dept);
  const info = { ...person, deptName: dept?.name || '' };

  try {
    const result = await claim(id, 'qr');
    if (!result.ok) {
      return send(res, 409, { error: 'already', person: info, time: result.claim?.time });
    }
    send(res, 200, { ok: true, person: info, time: result.claim.time });
  } catch (e) {
    console.error('[photobooth]', e);
    send(res, 500, { error: 'Could not save. Please try again.' });
  }
}

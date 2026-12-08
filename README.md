# Vivid Snaps · Photo Booth check-in

Guests scan a QR code, pick their **department**, tap their **name** and press **OK**.
The booth team sees, live, who has collected their photo and the exact time they submitted.

| Page | Who uses it | What it does |
|---|---|---|
| `/` | Guests (opened by the QR) | Department → name → OK → confirmation screen with time |
| `/admin` | Your team (PIN protected) | Live list, collected / remaining counts, submit times, search, filters, Mark / Undo, CSV export |
| `/qr` | You, before the event | Printable QR poster that points to the guest page |

A name can only be collected once. A second try shows "Already collected at …".

## Run it on your computer

```bash
npm run dev
```

Open http://localhost:3000 (guest page) and http://localhost:3000/admin (PIN `1234` locally).
Locally, claims are saved in `data/claims.local.json`. No `npm install` needed: the project has no dependencies.

## Deploy to Vercel

1. Push this folder to GitHub, then in Vercel: **Add New → Project → import the repo**. Framework preset: **Other**. No build command.
2. **Database:** in the project, open **Storage → Create / Marketplace → Upstash (Redis)** → connect it to this project. The free tier is plenty. It adds the `KV_REST_API_URL` and `KV_REST_API_TOKEN` variables automatically.
3. **Admin PIN:** **Settings → Environment Variables →** add `ADMIN_PIN` with a PIN only your team knows.
4. **Redeploy** (Deployments → ⋯ → Redeploy) so the new variables are picked up.
5. Open `https://your-project.vercel.app/qr` → **Print** or **Download QR**. That QR is what goes on the stand.

Before the event, test once on a phone, then go to `/admin` and press **Undo** on the test name to clear it.

## Updating the guest list

The names live in `lib/people.js`, which is generated from the client's Excel:

```bash
pip install openpyxl
python3 scripts/build_people.py "Copy of SHL Employee Count.xlsx"
```

Then commit and push; Vercel redeploys on its own. The script reads the current sheet layouts
(Senior Management, SHL, Corporate, Rewards, SDM, Desiree's SHL Team, Capital, Ware house, Others).
If the client sends a file with different sheets or columns, the script needs a small change.

## Project layout

```
api/people.js     GET  list of departments, names, who already collected
api/claim.js      POST guest presses OK (one claim per name, atomic)
api/admin.js      GET  dashboard data / POST mark or undo (needs PIN)
lib/people.js     guest list (generated)
lib/store.js      Upstash Redis on Vercel, JSON file locally
public/           index.html (guest), admin.html, qr.html, styles.css
server.js         local dev server only
```

Times are stored in UTC and shown in Sri Lanka time (Asia/Colombo).

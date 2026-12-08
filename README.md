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

Open http://localhost:3000 (guest page) and http://localhost:3000/admin (PIN from `ADMIN_PIN` in `.env`, or `1234` if not set).
Run `npm install` once first. With `MONGODB_URI` in `.env`, local runs use your MongoDB too;
without it, claims are saved in `data/claims.local.json`.

## Deploy to Vercel

1. Push this folder to GitHub, then in Vercel: **Add New → Project → import the repo**. Framework preset: **Other**. No build command.
2. **MongoDB Atlas → Network Access:** add `0.0.0.0/0` (allow from anywhere). Vercel has no fixed IP, so without this the app can't connect.
3. **Vercel → Settings → Environment Variables:** add the same values as your `.env`: `MONGODB_URI`, `MONGODB_DB`, `ADMIN_PIN`.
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
lib/store.js      MongoDB (collection "claims"), JSON file if no MONGODB_URI
public/           index.html (guest), admin.html, qr.html, styles.css
server.js         local dev server only
```

Times are stored in UTC and shown in Sri Lanka time (Asia/Colombo).

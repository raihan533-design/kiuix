# kiuix live site + admin panel

Deployable version of the kiuix agency website (AI automation + UGC ads) with a hidden,
password-protected admin panel. Built for **free hosting: Vercel + Neon Postgres free tier**.
Nothing in this folder deploys itself — follow the steps below when the owner approves.

## What is inside

- `index.html`, `styles.css`, `app.js` — public website (static, mobile-first).
- `assets/hero.mp4` — owner's hero video, compressed for web (~350 KB, muted loop).
- `assets/founder.jpg`, `assets/hero-poster.jpg`.
- `api/site.js` — public data API (falls back to built-in defaults if the database is missing).
- `api/admin.js` — admin API. Every write requires a valid server-side session.
- `lib/db.js` — Neon/Postgres access; creates tables and seeds defaults + 6 DEMO CONCEPT
  UGC slots automatically on first use (idempotent).
- `lib/auth.js` — scrypt password hashing, database-backed sessions, setup-token guard.
- `tests/run-tests.js` — local checks that need no secrets: `npm test`.

Admin is **not visible** on the public site. The owner opens it by tapping the
**kiuix** wordmark **5 times within 3 seconds**, or by opening the site with **`#admin`**
at the end of the URL. Hiding the entry is for discretion; the password is the real lock.

## Environment variables (required)

Set these in **Vercel → Project → Settings → Environment Variables** (Production).
Never commit real values to git and never send them in chat.

| Name | What it is |
|---|---|
| `DATABASE_URL` | Neon Postgres connection string (see step 1). |
| `SETUP_TOKEN` | A long random string you invent. Required once, to create the first admin password, so a random visitor cannot claim admin. |
| `SESSION_SECRET` | A different long random string used to protect admin sessions. |

Generate random values with any password generator (32+ characters). After the admin
password is set you may rotate/remove `SETUP_TOKEN`; setup is refused once a password exists.

## Deploy steps (free)

### 1. Create the free Neon database
1. Go to neon.com and sign up (free plan, no card).
2. Create a project, e.g. `kiuix`.
3. Copy the **connection string** (`postgresql://...sslmode=require`). This is `DATABASE_URL`.
   Do not share it in chat or commit it.

### 2. Put this folder on Vercel
Option A — GitHub (recommended): create a private GitHub repo, push this folder, then in
Vercel choose **Add New → Project**, import the repo, keep defaults (no build command needed),
and deploy.

Option B — Vercel CLI from this folder:
```bash
npm i -g vercel
vercel        # first run links/creates the project (preview)
vercel --prod # production deploy, only when the owner approves
```

### 3. Add environment variables, then redeploy
1. In Vercel → Project → Settings → Environment Variables, add `DATABASE_URL`,
   `SETUP_TOKEN`, and `SESSION_SECRET` (Production).
2. Redeploy (Deployments → ⋯ → Redeploy) so the functions pick them up.
3. Open the site. The database tables and demo content are created automatically.

### 4. Owner sets the admin password (do this immediately after first deploy)
1. Open the live site and tap **kiuix** 5 times quickly (or add `#admin` to the URL).
2. Enter the `SETUP_TOKEN` value and choose an admin password (8+ characters, twice).
3. Keep the password safe — **there is no password reset**.
4. From then on, the same secret entry asks for that password.

In admin the owner can add/edit/delete/reorder/hide UGC ads by pasting a
YouTube / Vimeo / Google Drive / MP4 link, and edit hero text/video, services,
founder details, and contact links. Saves appear on the public site immediately.

## Connect kiuix.shop afterwards (do not touch email)

Domain DNS for kiuix.shop is on Cloudflare, and Cloudflare Email Routing depends on its
MX/SPF records. **Never delete or edit MX, SPF, or DKIM records.**

1. First verify the domain email with Namecheap/ICANN if still pending (deadline was
   about 2026-12-19 from the 2026-12-04 purchase) or the domain may be suspended.
2. In Vercel → Project → Settings → Domains, add `kiuix.shop` (and `www.kiuix.shop` if wanted).
   Vercel shows the exact DNS records it needs.
3. In Cloudflare → DNS, add **only** the website records Vercel asks for
   (typically an `A` record for `@` and a `CNAME` for `www`). Set them to **DNS only**
   (grey cloud) unless Vercel instructs otherwise.
4. Leave every existing MX/SPF/DKIM/email-routing record exactly as it is.
5. Wait for Vercel to show the domain as valid, then open https://kiuix.shop and test
   the site, the hidden admin entry, and email delivery to hello@kiuix.shop.

## Local checks

```bash
npm test        # logic tests with no database/secrets
npm run check   # syntax check
npx serve .     # optional: view the static site (API needs Vercel/Neon to save data)
```

Without `DATABASE_URL`, the public site still renders built-in defaults and admin shows a
clear setup-needed message instead of crashing.

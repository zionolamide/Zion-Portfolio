# Timehin Zion — Portfolio & Admin CMS

A light editorial portfolio website with a single-admin CMS. The **root app is Next.js (App Router) + Supabase (Auth, Postgres/RLS, Storage)** and is ready to deploy on **Vercel**.

> **PHP / `htdocs` note:** the earlier PHP 8 + MySQL build (`index.php`, `admin/`, `config/`, `database/`, `.htaccess`, root `assets/`) is still in this repo for Apache/XAMPP hosting, **but Vercel cannot execute PHP**. For Vercel / `zion-portfolio.vercel.app`, you must use this **Next.js App Router + Route Handler + Supabase** version at the repo root.

---

## Stack & features

- **Next.js 15 App Router** + React 19 + TypeScript, deploy-ready for Vercel.
- **Supabase Auth** single-admin login, allow-listed by UUID via `public.is_admin()` / `public.admins`.
- **Supabase Postgres** with Row Level Security: public reads are limited to visible content, so hidden flyers/drafts never render (and cannot be read with the anon key).
- **Supabase Storage** bucket `assets` for admin-uploaded images (`pictures/`, `graphics/`, `va/`, `previews/`), with admin-only writes. Seeded visible media is committed under `public/assets/` and served statically by Vercel.
- **Contact form** → `/api/contact` Route Handler → Supabase `submit_inquiry` RPC (validation + honeypot + origin check + rate limit, stored in `inquiries`).
- Same polished public site: hero, about, skills, services, filterable work gallery with scrollable hover previews + lightbox, experience timeline, education, contact section, hash/query role routes (`/#all`, `/#web`, `/#graphics`, `/#video-social`, `/#va-writing`, `?filter=web`). No CV download button.
- `/admin` CMS: Overview, Hero/About/Contact + image uploads, Skills, Services, Experience, Education, Portfolio (CRUD, visibility toggle, `needs_url` flags, filters, upload/compress), Inquiries, Account (Supabase Auth password update).

---

## Project structure (Vercel root)

```
Zion-Portfolio/
├── app/
│   ├── (site)/layout.tsx, page.tsx          # public one-page portfolio
│   ├── (admin)/layout.tsx                   # admin root layout
│   ├── (admin)/admin/login/page.tsx         # Supabase Auth sign-in
│   ├── (admin)/admin/(dashboard)/...        # guarded admin pages
│   └── api/contact/route.ts                 # contact Route Handler → RPC
├── components/                              # Icon, SitePage, ContactForm, admin/*
├── lib/                                     # Supabase clients, data, validation, media, actions
├── data/seed.json                           # fallback/seed content (no private drafts)
├── public/assets/                           # clean, lowercase-hyphenated visible media + CSS/JS
├── supabase/
│   ├── schema.sql                           # tables, RLS, is_admin(), RPC, storage policies
│   └── seed.sql                             # idempotent seed (27 seeded items; 2 hidden shorturl drafts)
├── middleware.ts                            # refreshes Supabase Auth cookies for /admin
├── .env.example                             # exactly 3 Supabase env vars
├── next.config.mjs                          # security headers / CSP
├── package.json, tsconfig.json, .eslintrc.json
├── index.php, admin/, config/, database/    # PHP/htdocs build (alternative, not for Vercel)
├── assets/                                  # local PHP media (drafts/private — gitignored)
└── projects/, pictures/                     # legacy source media (gitignored)
```

---

## 1. Supabase setup

No external account access is needed from the codebase — you run these steps in your own Supabase dashboard.

1. **Create (or open) your Supabase project.**
2. **SQL editor:** run [`supabase/schema.sql`](supabase/schema.sql), then [`supabase/seed.sql`](supabase/seed.sql).
   - `schema.sql` creates: `admins`, `profile`, `skill_groups`, `services`, `experiences`, `education`, `portfolio_items`, `inquiries`, `public.is_admin()`, `public.submit_inquiry(...)`, RLS policies, and the `assets` Storage bucket + storage policies.
   - RLS keeps `is_visible` filtering active: anon/authenticated public reads only see `portfolio_items`/`services` with `is_visible = true`; hidden rows are readable only by an admin. The public app query also filters `.eq('is_visible', true)`.
   - `seed.sql` is idempotent (`on conflict (id) do nothing`) and inserts only seeded content — the 27 curated items (25 visible + 2 hidden `shorturl.at` drafts) — **no scanned private flyers**.
3. **Create the single admin user:** Supabase Dashboard → **Authentication → Users → Add user** (email + password, auto-confirm). You can disable public sign-ups in Authentication settings.
4. **Supabase Auth UUID check (`is_admin()`):** copy that user's UUID into `public.admins`:
   ```sql
   insert into public.admins (id, email)
   select id, email from auth.users where email = 'YOUR_ADMIN_EMAIL'
   on conflict (id) do nothing;

   -- verify the allow-list row exists:
   select id, email from public.admins;
   ```
   `public.is_admin()` returns `true` only when `auth.uid()` exists in `public.admins`. If you sign in with an account that is not listed, `/admin` shows “Not authorized” with the UUID to add.
5. **Auth URLs:** Authentication → URL Configuration → set **Site URL** to your Vercel domain (e.g. `https://zion-portfolio.vercel.app` / custom domain) and add it to Redirect URLs.
6. **Storage:** `schema.sql` creates the bucket with ID `assets` (public-read bucket, admin-only insert/update/delete via `is_admin()`). Uploaded files are stored at `pictures/…`, `graphics/…`, `va/…`, `previews/…` and the public URL is saved in `media_path`. Hidden drafts are never seeded into the bucket, uploaded filenames include random suffixes, and RLS + the public query ensure hidden items never render. Switch to your own private-bucket strategy later if you need draft files gated at the Storage layer too.

---

## 2. Environment variables

`.env.example` contains **only**:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
```

| Variable | Where | Required | Notes |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | browser + server | yes | `https://<project-ref>.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | browser + server | yes | Supabase anon / publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | server-only | no | Not required by current routes. If you add server routes that need it, keep it **server-only** — never prefix it with `NEXT_PUBLIC_`, never import it in client components. |

Public pages fall back to the committed `data/seed.json` when Supabase env vars are missing or unreachable, so the site renders during first setup. The admin panel and contact RPC need Supabase configured.

**Secrets hygiene:** `.env*` files are gitignored except `.env.example`; no Supabase keys/passwords are hardcoded in `app/`, `components/` or `lib/`; the service-role key is not referenced in client code.

---

## 3. Local development & verification

```bash
# from C:\xampp\htdocs\Zion-Portfolio
# copy .env.example -> .env.local and fill the two NEXT_PUBLIC_* values (service role optional)
npm install                 # if NODE_ENV=production is set, run: npm install --include=dev
npm run dev                 # http://localhost:3000  (admin: /admin/login)
npm run typecheck           # tsc --noEmit
npm run lint                # eslint (0 warnings allowed)
npm run build               # production build
```

**Verification performed in this workspace:** `tsc --noEmit`, ESLint, and `next build` all pass. The production Next.js server was smoke-tested in fallback mode (no Supabase credentials) with 85 runtime assertions covering content/copy, filter counts (25 visible: 5 web, 6 graphics, 9 video-social, 5 va-writing), static assets, security headers, admin gating, and `/api/contact` validation/honeypot/origin checks. Live Supabase CRUD was not executed because no project credentials are stored in the workspace. A temporary Git index check confirmed 100 intended files stage while `.env*`, `node_modules/`, `.next/`, legacy `projects/`/`pictures/`, PDFs and local draft media stay ignored. The PHP/MySQL build was separately verified on XAMPP (PHP lint, MySQL seed, 135 E2E assertions, 42 admin CRUD assertions, Apache `.htaccess` checks).

---

## 4. Admin panel (`/admin`)

- Sign in at `/admin/login` with the Supabase Auth email/password.
- Server-side gate: middleware refreshes the Auth session; the dashboard layout checks `getUser()` and `rpc('is_admin')`; every Server Action calls `requireAdmin()`.
- Pages: **Overview** (stats, flagged “Needs direct URL” items, recent inquiries), **Hero, About & Contact** (copy + hero/about images), **Skills**, **Services**, **Experience**, **Education**, **Portfolio** (add/edit/delete, category `web|github|graphics|video_social|va|writing`, URL/tags/order/featured/visible/needs-URL, image upload, search + category/visibility/flag filters, pagination), **Inquiries** (read/unread, mark all read, delete, reply-by-email), **Account** (password update via `supabase.auth.updateUser`).
- **Visibility:** hidden portfolio items (`is_visible = false`) are excluded by both RLS and the public query; toggling visibility updates the public site on the next request (`revalidatePath('/')` + dynamic page).
- **Uploads:** Server Action validates MIME/extension/magic bytes, resizes to max 1920px and converts to WebP with Sharp, then uploads to Supabase Storage `assets` (admin-only writes).
- **Deleting** an item or removing an image only updates the database; old Storage objects remain until you clean them up in Supabase Storage.

---

## 5. Vercel deployment (manual steps)

1. **Import the repo:** Vercel Dashboard → **Add New → Project** → import `https://github.com/zionolamide/Zion-Portfolio`.
   - Framework preset: **Next.js** (auto-detected)
   - Root Directory: `./`
   - Build Command: `npm run build`
   - Install Command: `npm install`
2. **Add environment variables** for **Production**, **Preview** (and Development if desired):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` *(optional, server-only)*
   
   Each value must come from your Supabase project (Settings → API keys). Do not paste secrets into the repo.
3. **Deploy**, then **Redeploy after any env-var change** (Vercel only applies env changes to new deployments):
   - Dashboard: Deployments → latest → **⋯ → Redeploy**
   - CLI alternative:
     ```bash
     npm install -g vercel
     vercel login
     vercel link
     vercel env pull .env.local     # optional: pulls Vercel env for local use
     vercel --prod
     ```
   - Or simply push a new commit to `main`.
4. **Vercel env var checklist**
   - [ ] `NEXT_PUBLIC_SUPABASE_URL` set for Production + Preview
   - [ ] `NEXT_PUBLIC_SUPABASE_ANON_KEY` set for Production + Preview
   - [ ] `SUPABASE_SERVICE_ROLE_KEY` (optional) set as a **server-only** secret — never exposed as `NEXT_PUBLIC_*`
   - [ ] Supabase Auth → URL Configuration → Site URL + Redirect URLs include the Vercel domain
   - [ ] `public.admins` contains the Auth user UUID (run `select public.is_admin();` with that user's JWT, or verify the row)
   - [ ] Redeployed after adding/changing env vars
5. **Smoke check after deploy**
   - `/` loads the portfolio and filter tabs (`/#web`, `/#graphics`, `/#video-social`, `/#va-writing`, `/#all`).
   - `/admin/login` signs in; `/admin` shows Overview (not “Not authorized”).
   - Send a contact message → appears in `/admin/inquiries`; toggle a hidden draft → appears/disappears on the public page.
   - With the anon key, `GET https://<project>.supabase.co/rest/v1/portfolio_items?select=id,title,is_visible` should **not** return hidden drafts.

`VERCEL_PROJECT_PRODUCTION_URL` / `VERCEL_URL` are provided automatically by Vercel for metadata; optionally set `NEXT_PUBLIC_SITE_URL` if you use a custom domain.

---

## 6. Push to GitHub (run manually)

Git is not initialised in this folder yet and the remote `main` currently contains an initial `README.md` (`# Zion-Portfolio`). Run these from `C:\xampp\htdocs\Zion-Portfolio`:

```bash
# 0. Initialize local repo
git init

# 1. Check nothing secret is staged (review the output carefully)
git status --short

# 2. Stage everything allowed by .gitignore and commit, then name the branch main
git add .
git status --short
git commit -m "Build portfolio and admin CMS with Next.js, Supabase and Vercel config"
git branch -M main

# 3. Add origin (or update it if it already exists)
git remote add origin https://github.com/zionolamide/Zion-Portfolio.git
# If "origin already exists":
# git remote set-url origin https://github.com/zionolamide/Zion-Portfolio.git

# 4. The remote already has README.md (initial commit) -> fetch + merge/rebase BEFORE pushing
git fetch origin main
```

Then choose **one** of these (merge is simplest for an unrelated-history README):

```bash
# Option A — merge, preferring this project's files on conflicts (README)
git merge --allow-unrelated-histories -X ours origin/main -m "Merge remote README"

# Option B — rebase (if README conflicts during rebase, keep THIS project's README;
# during rebase "theirs" is your local commit being replayed):
# git rebase origin/main
# git checkout --theirs README.md
# git add README.md
# git rebase --continue
```

```bash
# 5. Push
git push -u origin main
```

Notes:
- No GitHub credentials are cached on this machine; the push will prompt you to sign in (Git Credential Manager) or use a PAT with `repo` scope.
- Before committing, confirm `.env`, `.env.local`, `node_modules/`, `.next/`, `projects/`, `pictures/`, `*.pdf`, and `/assets/{pictures,graphics,va,previews}/` are **not** listed in `git status` (they are in `.gitignore`).
- `public/assets/` should contain only clean lowercase/hyphenated visible media (`pictures/`, `graphics/`, `previews/`, `va/`, `css/`, `js/`, `favicon.svg`).

---

## 7. Security & data notes

- **RLS:** enabled on all public tables; policies tie reads to `is_visible = true` or `public.is_admin()`. `admins` is readable only for the signed-in admin's own row. `inquiries` is admin-only; public submissions use the security-definer `submit_inquiry` RPC with length/email checks and a 5-per-IP/10-minute rate limit.
- **Admin allow-list:** `public.is_admin()` (`security definer`) checks `auth.uid()` against `public.admins`; no anon execute grant.
- **API:** `/api/contact` checks same-origin, has a honeypot, validates input, and calls the RPC with server-side rate limiting; it never exposes server keys to the browser.
- **CSP & headers:** `next.config.mjs` sets CSP (self + Google Fonts + Supabase for images/connections), `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`; `poweredByHeader` is off.
- **Uploads:** strict MIME/extension/magic-byte validation before Sharp resize/WebP conversion; Storage writes require `is_admin()`.
- **No hardcoded secrets:** `grep` checks for service-role keys/passwords/`eyJ` tokens in `app/`, `components/`, `lib/`, `public/` must stay clean. `SUPABASE_SERVICE_ROLE_KEY` is documented server-only and unused by default.
- **Seed privacy:** scanned private flyers/resumes from the old local folders are **not** included in `data/seed.json`, `supabase/seed.sql`, or `public/assets/`.

---

## 8. PHP / Apache (`htdocs`) build (alternative — not Vercel)

The original PHP 8.2 + MySQL/MariaDB build remains usable on XAMPP/Apache:

- Config template: [`config/php.env.example`](config/php.env.example) (copy to `.env`; root `.env` is gitignored).
- Setup: `php database/seed.php` then `php database/sync-assets.php`. Admin: `/admin/` with `password_hash` auth, CSRF, media gate `media.php`, `.htaccess` blocks.
- Root `assets/` media folders are gitignored because they contain drafts/private flyers; run `sync-assets.php` locally to rebuild them for PHP hosting.
- **For Vercel, ignore the PHP files and deploy the Next.js + Supabase app at the root instead** — Vercel does not run PHP.

---

## 9. Manual replacement checklist

- **Placeholder website previews** (SVG mockups in `public/assets/previews/`): `king-david-wed-esther.svg`, `jobverify-ai.svg`, `brand-for-you.svg`, `schoozy-infotech.svg`, `the-pant-project.svg`. Replace with real screenshots via **Admin → Portfolio → edit item → upload image**.
- **“Needs direct URL” flagged items** (Overview → Needs attention / Portfolio filter):
  - `https://shorturl.at/DljTv` — Uno Music legacy short link (hidden draft, `needs_url = true`)
  - `https://shorturl.at/1Ryvw` — Learn With Flix legacy short link (hidden draft, `needs_url = true`)
  - **JobVerify AI** — no live URL was provided; currently links to `https://github.com/zionolamide` and is flagged. Add the live demo URL or untick the flag if GitHub is intended.
- **Experience role titles/descriptions** for Four Ventures, Fire9ja, Ministry of Science and Technology Lagos, Procrea8 and Sogbadero were written from the supplied portfolio context — review/edit in **Admin → Experience**.
- **Education period/location** is blank in the seed — optionally add in **Admin → Education**.
- **Social titles/descriptions** are derived from the provided URLs; `facebook.com/profile.php?id=100092112635174` is seeded as “Client Facebook Profile” — rename it in **Admin → Portfolio**.
- **Hero/about photos** (`public/assets/pictures/timehin-zion-portrait.jpg`, `timehin-zion-about.jpg`) can be replaced in **Admin → Hero, About & Contact**.
- **Favicon** is the generated TZ monogram (`public/assets/favicon.svg`); replace if desired.
- **Skipped legacy image:** `projects/Graphic design projects_/logistic world.jpg` (14400×14400) was not imported; resize and upload via admin if wanted.
- **Supabase admin:** create the Auth user in the dashboard and insert its UUID into `public.admins`; keep the password private.

# Timehin Zion — Portfolio & Admin CMS

Production-ready **Next.js (App Router) + TypeScript + Tailwind CSS + Supabase** portfolio with a single-admin CMS, built for **GitHub → Vercel**.

> The old PHP/MySQL/XAMPP build was removed from the working tree as part of this migration (it remains available in earlier Git history). The root now builds cleanly as a Next.js app.

Design tokens preserved: off-white canvas `#F7F7FA`, crisp white cards `#FFFFFF`, charcoal ink `#111318`, slate secondary `#5A6070`, rounded pill CTAs, subtle borders and violet accent `#6D4AFF`. There is intentionally **no CV download button**.

---

## 1. Stack & structure

- **Next.js 15 App Router** + React 19 + TypeScript + **Tailwind CSS** (Tailwind v3 + PostCSS/Autoprefixer).
- **Supabase**: Postgres + RLS (`public.is_admin()`), Auth email/password single admin, Storage bucket `portfolio-assets`.
- Public media committed under `public/assets/` with clean lowercase/hyphenated filenames:
  `pictures/`, `graphics/`, `va/`, `previews/` (+ `js/` interaction scripts, `favicon.svg`).
- Contact form: `/api/contact` Route Handler → validates and inserts directly into `public.inquiries`.

```
Zion-Portfolio/
├── app/
│   ├── (site)/layout.tsx, page.tsx, site.css   # public one-page portfolio (Tailwind-processed)
│   ├── (admin)/layout.tsx, admin.css           # admin root layout + styles
│   ├── (admin)/admin/login/page.tsx            # Supabase Auth sign-in
│   ├── (admin)/admin/(dashboard)/...           # guarded admin pages:
│   │   page.tsx (overview), content, skills, services, experience, education,
│   │   portfolio (+ new/[id]), inquiries, account
│   └── api/contact/route.ts                    # contact Route Handler → inquiries insert
├── components/                                 # Icon, SitePage, ContactForm, admin/*
├── lib/                                        # supabase clients, data, actions, media, helpers
├── data/seed.json                              # read-only fallback data (no private drafts)
├── public/
│   ├── assets/{pictures,graphics,va,previews,js}/ + favicon.svg
│   ├── favicon.svg, robots.txt
├── supabase/
│   ├── schema.sql                              # tables + RLS + is_admin() + storage bucket
│   └── seed.sql                                # idempotent seed
├── middleware.ts                               # refreshes Supabase Auth cookies for /admin
├── tailwind.config.ts, postcss.config.mjs
├── next.config.mjs                             # security headers / CSP
└── .env.example                                # exactly 3 Supabase env vars
```

---

## 2. Environment variables

`.env.example` contains **only**:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
```

Create/update `.env.local` (gitignored) with your real values:

```env
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your anon / publishable key>
SUPABASE_SERVICE_ROLE_KEY=<your service role key — optional, server-only>
```

- `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are required by the public site, admin login and contact API.
- `SUPABASE_SERVICE_ROLE_KEY` is optional; current routes do not use it. If you add server routes that need it, keep it **server-only** — never prefix with `NEXT_PUBLIC_`, never import it into client components.
- Without the env vars, the public page falls back to `data/seed.json` (read-only preview); admin and contact need Supabase configured.

---

## 3. Supabase setup

1. **SQL editor:** run [`supabase/schema.sql`](supabase/schema.sql), then [`supabase/seed.sql`](supabase/seed.sql).
   Tables created/matched:
   - `profile_sections` — hero/about/contact rows (`section_key`, `title`, `subtitle`, `body`, `details` jsonb, `is_visible`).
   - `skills` — one row per skill (`category`, `name`, `sort_order`, `is_visible`).
   - `services`, `experience`, `education` — each with `sort_order` + `is_visible`.
   - `portfolio_items` — `title`, `category`, `description`, `url`, `media_path`, `tags`, `is_featured`, `is_visible`, `needs_url`, `sort_order`.
   - `inquiries` — `name`, `email`, `message`, `ip_address`, `user_agent`, `is_read`, `created_at`.
   - `admins` — allow-list of allowed admin Auth UUIDs used by `public.is_admin()`.
   - Storage bucket `portfolio-assets` (`pictures/`, `graphics/`, `va/`, `previews/` object paths).
2. **RLS:** all content tables restrict public reads to `is_visible = true`; `public.is_admin()` unlocks full read/write for admins. `inquiries` allows admin-only select/update/delete and validated public inserts only. Storage writes require `public.is_admin()`.
3. **Admin Auth user:** Supabase Dashboard → Authentication → Users → Add user (email + password). Then allow-list the UUID:
   ```sql
   insert into public.admins (id, email)
   select id, email from auth.users where email = 'YOUR_ADMIN_EMAIL'
   on conflict (id) do nothing;

   -- confirm:
   select id, email from public.admins;
   select public.is_admin();  -- true when called with that user's JWT
   ```
4. **Auth URLs:** Authentication → URL Configuration → Site URL = your Vercel domain; add it to Redirect URLs.
5. **Seed content:** `seed.sql` is idempotent (`on conflict ... do nothing`) and includes the 27 curated portfolio items (25 visible + 2 hidden legacy `shorturl.at` drafts) — no scanned private flyers.

---

## 4. Admin panel (`/admin`)

- **Login/logout:** Supabase Auth `signInWithPassword`; sessions refreshed by `middleware.ts`; dashboard layout checks `getUser()` + `rpc('is_admin')`; every Server Action calls `requireAdmin()`.
- **Profile sections** (`/admin/content`): edit hero (name, roles, pitch, contact details/links, portrait upload), about (heading, story, facts, photo upload), contact (heading/subheading) — stored in `profile_sections`.
- **Skills** (`/admin/skills`): add/edit/delete rows in `skills` (category, name, order, visibility).
- **Services / Experience / Education:** add/edit/delete with ordering + `is_visible`.
- **Portfolio** (`/admin/portfolio`): add/edit/delete items across `web`, `github`, `graphics`, `video_social`, `va`, `writing`; toggle `is_visible`; flag `Needs direct URL`; search + filter + pagination; upload images to `portfolio-assets` (validated, resized to 1920px, converted to WebP via Sharp).
- **Inquiries** (`/admin/inquiries`): view, reply by email, mark read/unread, mark all read, delete.
- **Account:** update password via Supabase Auth (`updateUser`).
- Public site reads only `is_visible = true` from Supabase (plus RLS), renders filter tabs and hash routes (`/#web`, `/#graphics`, `/#video-social`, `/#va-writing`, `/#all`, `?filter=web`), scrollable hover previews for live websites and media grids for graphics/social/writing/VA.

---

## 5. Local development & verification

```bash
npm install                  # if NODE_ENV=production: npm install --include=dev
npm run dev                  # http://localhost:3000  ·  admin: /admin/login
npm run typecheck            # tsc --noEmit
npm run lint                 # eslint (0 warnings allowed)
npm run build                # production build (Tailwind + Next.js)
```

Verified in this workspace: `npm run typecheck`, `npm run lint`, and `npm run build` all pass; the production server passed **87 runtime assertions** (content, filter counts 25/5/6/9/5, Tailwind CSS bundle, assets, security headers, admin gating, `/api/contact` validation/honeypot/origin checks) in fallback mode. Live Supabase CRUD is not executed here because no project URL was configured.

---

## 6. Vercel deployment

1. Import `https://github.com/zionolamide/Zion-Portfolio` in Vercel.
   - Framework preset: **Next.js** · Root Directory: `./` · Build: `npm run build` · Install: `npm install`
2. Add the same three environment variables in **Project Settings → Environment Variables** for **Production** and **Preview**:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` *(optional, server-only)*
3. Deploy, then **redeploy** after any env-var change (Vercel only applies env changes to new deployments).
   - Dashboard: Deployments → latest → **⋯ → Redeploy**
   - CLI:
     ```bash
     npm install -g vercel
     vercel login
     vercel link
     vercel --prod
     ```
4. Post-deploy checks:
   - `/` shows the portfolio and `/#web`, `/#graphics`, `/#video-social`, `/#va-writing`, `/#all` filters work.
   - `/admin/login` signs in with the Supabase Auth admin; `/admin` shows Overview (not “Not authorized”).
   - Contact form inserts into `inquiries` and appears in `/admin/inquiries`.
   - Toggling `is_visible` on a hidden draft hides/shows it on `/`.

---

## 7. Git commands to push

Current workspace is already initialised on `main` with `origin` set to `https://github.com/zionolamide/Zion-Portfolio.git`:

```bash
cd C:\xampp\htdocs\Zion-Portfolio

git status --short
git add -A
git status --short

git commit -m "Migrate to Next.js App Router, Tailwind CSS and Supabase schema"

# If the remote moved since your last push:
git fetch origin main
git rebase origin/main

git push -u origin main
```

First-time setup (fresh clone/new local repo):

```bash
git init
git add .
git commit -m "Build portfolio and admin CMS with Next.js, Tailwind CSS and Supabase"
git branch -M main
git remote add origin https://github.com/zionolamide/Zion-Portfolio.git
# if origin exists: git remote set-url origin https://github.com/zionolamide/Zion-Portfolio.git
git fetch origin main
git rebase origin/main
git push -u origin main
```

Before pushing, confirm `.env.local`, `.env*`, `.next/`, `node_modules/`, `projects/`, `pictures/`, `*.pdf`, and any local/private/draft files are not staged.

---

## 8. Security & data notes

- **RLS:** public reads limited to `is_visible = true` on every content table; admins (`public.is_admin()`) can manage everything. `inquiries` is admin-read only, with a validated insert policy for public submissions.
- **Admin allow-list:** `public.is_admin()` is `security definer` and checks `auth.uid()` in `public.admins`. An unlisted account gets “Not authorized” with its UUID to add.
- **Contact API:** same-origin check, honeypot, length/email validation, inserts directly into `inquiries` with the anon key (RLS insert policy validates again).
- **Uploads:** MIME + extension + magic-byte validation, resized/converted to WebP with Sharp, uploaded to `portfolio-assets` with admin-only storage policies.
- **Headers:** CSP, `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy` via `next.config.mjs`; `poweredByHeader` disabled.
- **No client secrets:** no service-role key or hardcoded password in `app/`, `components/` or `lib/`.

---

## 9. Manual replacement checklist

- **Preview SVGs** in `public/assets/previews/` (`king-david-wed-esther.svg`, `jobverify-ai.svg`, `brand-for-you.svg`, `schoozy-infotech.svg`, `the-pant-project.svg`) — replace with real screenshots via **Admin → Portfolio → edit → upload image**.
- **Flagged “Needs direct URL”** items: `shorturl.at/DljTv`, `shorturl.at/1Ryvw` (hidden drafts), and JobVerify AI (currently GitHub profile). Replace URLs/flags in admin.
- **Experience titles/descriptions** for Four Ventures, Fire9ja, Ministry of Science and Technology Lagos, Procrea8, Sogbadero are seeded from context — verify in **Admin → Experience**.
- **Education period** optional; social page titles (e.g. “Client Facebook Profile”) can be renamed in **Admin → Portfolio**.
- **Favicon** `public/favicon.svg` / `public/assets/favicon.svg`; hero/about photos in `public/assets/pictures/` (replaceable via **Admin → Hero, About & Contact**).
- **Supabase:** apply `schema.sql` + `seed.sql`, add your Auth UUID to `public.admins`, configure `.env.local` and Vercel env vars.

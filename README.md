# Timehin Zion - Portfolio & Admin CMS

Minimalist editorial portfolio and single-admin CMS built with **Next.js 15 (App Router), TypeScript, Tailwind CSS and Supabase**, ready for **GitHub -> Vercel**.

Design direction: off-white `#FAFAFA` / white `#FFFFFF`, charcoal ink `#111318`, slate secondary `#5A6070`, hairline borders, restrained violet accent `#6D4AFF` (primary CTA and active tab states only). Skills, Services, Experience and Education are plain typographic rows with hairline dividers, not card boxes. No CV download button.

> The old PHP/MySQL/XAMPP build was removed from the working tree (it remains in Git history). The root builds cleanly as a Next.js app.

---

## 1. Stack & structure

- **Next.js 15 App Router** + React 19 + TypeScript + **Tailwind CSS** (v3 + PostCSS/Autoprefixer).
- **Supabase** existing schema + RLS, Supabase Auth single admin, Storage bucket `portfolio-assets`.
- **Public site** (`src/app/page.tsx`): reads only `is_visible = true` rows (query filter + RLS). Role tabs and hash routes: `/#web`, `/#graphics`, `/#video-social`, `/#va-writing`, `/#all`, plus `?filter=web`.
- **Admin panel** (`/admin`): Supabase Auth `signInWithPassword`, `public.is_admin()` gate, profile sections / skills / services / experience / education / portfolio / inquiries, image uploads to `portfolio-assets` with Sharp resize + WebP conversion.
- **Contact API** (`/api/contact`): validates, honeypot + same-origin check, inserts directly into `public.inquiries`.

```
Zion-Portfolio/
├── src/app/
│   ├── layout.tsx                              # root layout, metadata, keywords, Open Graph
│   ├── globals.css                             # Tailwind + minimal custom CSS
│   ├── page.tsx                                # public one-page portfolio
│   ├── admin/layout.tsx, admin.css             # admin layout + styles (noindex)
│   ├── admin/login/page.tsx                    # Supabase Auth sign-in
│   ├── admin/(dashboard)/...                   # guarded admin pages
│   └── api/contact/route.ts                    # contact Route Handler -> inquiries insert
├── components/                                 # SitePage, ContactForm, Icon, admin/*
├── lib/                                        # supabase clients, data mapping, actions, media, helpers
├── data/seed.json                              # read-only fallback data (no private drafts)
├── public/assets/{pictures,graphics,va,previews,js}/ + favicon.svg
├── supabase/schema.sql                         # reference schema + RLS + storage bucket
├── supabase/seed.sql                           # idempotent seed matching the live columns
├── middleware.ts                               # refreshes Supabase Auth cookies for /admin
├── tailwind.config.ts, postcss.config.mjs, next.config.mjs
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

Paste real values into `.env.local` (gitignored):

```env
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon / publishable key>
SUPABASE_SERVICE_ROLE_KEY=<service role key>
```

- `NEXT_PUBLIC_*` keys are used by the public site, login form and contact API.
- `SUPABASE_SERVICE_ROLE_KEY` is **server-only**. It is used by admin server pages/actions after the session is verified with `getUser()` and `public.is_admin()` (data reads/writes and Storage uploads). Never import it in client components or prefix it with `NEXT_PUBLIC_`.
- Without Supabase env vars, the public page falls back to `data/seed.json` for preview.

---

## 3. Supabase setup (existing live schema)

Tables in the configured Supabase project (all UUID primary keys):

- `profile_sections`: `id`, `section_key`, `title`, `content`, `metadata` (jsonb), `is_visible`, `sort_order`, `updated_at`
- `skills`: `id`, `category`, `name`, `is_visible`, `sort_order`
- `services`: `id`, `title`, `description`, `is_visible`, `sort_order`
- `experience`: `id`, `role`, `organization`, `period`, `description`, `is_visible`, `sort_order`
- `education`: `id`, `qualification`, `institution`, `period`, `description`, `is_visible`, `sort_order`
- `portfolio_items`: `id`, `title`, `category`, `description`, `live_url`, `media_path`, `tags` (text[]), `is_visible`, `sort_order`, `created_at`, `url`, `needs_url`
- `inquiries`: `id`, `name`, `email`, `message`, `is_read`, `created_at`

**Seed data:** `supabase/seed.sql` matches these exact columns with deterministic UUIDs and `on conflict (id) do nothing`. The live project was seeded with: 3 profile sections, 57 skills, 7 services, 6 experience entries, 1 education entry and 27 portfolio items (25 visible + 2 hidden channel entries). No private/draft flyers are included. The two hidden channel entries now point directly to `https://www.youtube.com/@weareuno-music` and `https://www.youtube.com/@learn-with-flix` with `needs_url = false`.

**RLS:** public (anon) reads return only `is_visible = true` rows; admins get full access through `public.is_admin()`. `inquiries` rejects anonymous reads and allows validated anonymous inserts. The `portfolio-assets` bucket is public-read with admin-only writes.

**Admin Auth UUID (`public.is_admin()`):** create the admin user in Supabase Dashboard -> Authentication -> Users, then make sure `public.is_admin()` allows that user's UUID:

```sql
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select auth.uid() = 'YOUR-AUTH-USER-UUID'::uuid;
$$;
```

Verify the allow-list row with:
```sql
select auth.uid();        -- when signed in as the admin
select public.is_admin(); -- should return true for that user
```

If an authenticated account is not allowed, `/admin` shows "Not authorized" with the UUID to add. Also set Authentication -> URL Configuration -> Site URL to your Vercel domain.

---

## 4. Admin panel (`/admin`)

- **Login/logout:** Supabase Auth (`signInWithPassword`); middleware refreshes session cookies; dashboard layout checks `getUser()` + `rpc('is_admin')`; every Server Action calls `requireAdmin()`.
- **Content** (`/admin/content`): edit `profile_sections` rows:
  - `hero`: title (name), `metadata.roles`, content (hero description), location, email, phone, LinkedIn/GitHub, portrait upload.
  - `about`: title, content (about text), `metadata` facts (degree, experience, projects, languages, availability), photo upload.
  - `contact`: title (heading) and content (subheading).
- **Skills** (`/admin/skills`): add/edit/delete rows in `skills`.
- **Services / Experience / Education:** add/edit/delete rows with ordering + `is_visible`.
- **Portfolio** (`/admin/portfolio`): add/edit/delete items, toggle `is_visible`, `needs_url` flag, search/filter/pagination, upload images (validated + resized to 1920px + WebP in `portfolio-assets`).
- **Inquiries** (`/admin/inquiries`): view, reply by email, mark read/unread, mark all read, delete.
- **Account:** update password via `auth.updateUser`.

---

## 5. Local development & verification

```bash
npm install                  # if NODE_ENV=production: npm install --include=dev
npm run dev                  # http://localhost:3000  (admin: /admin/login)
npm run typecheck            # tsc --noEmit
npm run lint                 # eslint (0 warnings allowed)
npm run build                # production build (Tailwind + Next.js)
```

Verified in this workspace:
- `npm run typecheck`, `npm run lint`, `npm run build` all pass.
- Live Supabase integration: public page renders from Supabase; anon reads see 25 visible portfolio rows while the service key sees 27 (2 hidden drafts blocked by RLS and query filter); profile_sections/skills/services/experience/education counts 3/57/7/6/1; contact API inserts into `inquiries`; `/admin` routes redirect to `/admin/login` when logged out.
- Redesign runtime suite: exact headings, zero em/en dashes, metadata/keywords/Open Graph, `scroll-smooth` + `scroll-mt-24` sections, clean typographic rows, no fake browser mockups, hover previews for real screenshots, fallback typographic cards with `Live Site ↗`.

---

## 6. Vercel deployment

1. Import `https://github.com/zionolamide/Zion-Portfolio` (Framework: Next.js, Root `./`, Build `npm run build`, Install `npm install`).
2. Add the same 3 env vars in **Project Settings -> Environment Variables** for Production + Preview:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (server-only)
3. Redeploy after env changes:
   - Dashboard: Deployments -> latest -> ... -> Redeploy
   - CLI:
     ```bash
     npm install -g vercel
     vercel login
     vercel link
     vercel --prod
     ```
4. Smoke check: `/` filters and content, `/admin/login` sign-in, `/admin` management, contact form -> `/admin/inquiries`.

---

## 7. Git commands

```bash
cd C:\xampp\htdocs\Zion-Portfolio

git status --short
git add -A
git commit -m "Redesign portfolio as minimalist editorial site and align Supabase schema"

git pull --rebase origin main
git push -u origin main
```

Check that `.env.local`, `.next/`, `node_modules/`, private PDFs and local draft files are never staged.

---

## 8. Security notes

- Public reads limited to `is_visible = true` by both app queries and RLS.
- Admin data operations and Storage uploads use the service role key only on the server, after `getUser()` + `rpc('is_admin')` pass. If the service key is absent, admin pages fall back to the admin session client under RLS.
- Contact API: same-origin check, honeypot, length/email validation, direct insert into `inquiries` with the anon key (RLS insert policy validates again).
- Uploads: MIME + extension + magic-byte validation, Sharp resize to 1920px, WebP conversion, safe random filenames, bucket `portfolio-assets`.
- Security headers and CSP configured in `next.config.mjs`; `poweredByHeader` disabled.
- No hardcoded secrets in `src/`, `components/` or `lib/`.

---

## 9. Manual replacement checklist

- **Website previews:** web items currently have no screenshot files and render as clean typographic cards with the real domain and `Live Site ↗`. Upload real full-page screenshots via **Admin -> Portfolio -> edit -> upload image** (stored in `portfolio-assets`); tall screenshots get the hover scroll preview (`object-cover object-top` -> bottom).
- **Flagged "Needs direct URL"**: JobVerify AI (currently links to the GitHub profile). Add a live demo URL if available and untick the flag, or leave GitHub if intended. No short links remain in `portfolio_items`.
- **Experience titles/descriptions** for Four Ventures, Fire9ja, Ministry of Science and Technology Lagos, Procrea8, Sogbadero are seeded from context. Verify in **Admin -> Experience**.
- **Education period** optional; social titles (e.g. "Client Facebook Profile") can be renamed in **Admin -> Portfolio**.
- **Hero/about photos** in `public/assets/pictures/` (replaceable from **Admin -> Content**); favicon `public/favicon.svg` and `public/assets/favicon.svg`.
- **Supabase:** ensure your Auth UUID is inside `public.is_admin()`; keys live in `.env.local` and Vercel env vars only.

# Trade & Things

Online lifestyle store for Bangladesh. Next.js (App Router) + TypeScript + Tailwind CSS on Vercel, Supabase for database, auth and storage.

- **Rules for anyone (human or AI) working here:** `CLAUDE.md`
- **Decisions:** `docs/SPEC.md` · **Layouts:** `docs/layouts/` · **Admin:** `docs/ADMIN.md` · **Database map:** `supabase/README.md`

## Set up a new machine
Needs Node 22 (`.nvmrc`), Docker Desktop (running) and the Supabase CLI (`brew install supabase/tap/supabase`).

```bash
npm install
npm run db:start          # first run downloads the local Supabase images
npm run db:reset          # tables, reference data and dev products
npm run db:types          # generate src/lib/database.types.ts
cp .env.example .env.local
supabase status           # copy the API URL, Publishable key and Secret key into .env.local
                          # Turnstile: use Cloudflare's test keys listed in .env.example
npm run dev               # http://localhost:3000, check http://localhost:3000/api/health
```

The first System Admin locally: set `LOCAL_ADMIN_EMAIL` and `LOCAL_ADMIN_PASSWORD` in `.env.local`, then `npm run dev:admin` (run it again after `db:reset`, a lost authenticator or a local lockout; it refuses any non-local Supabase URL). Production: follow `docs/DEPLOY.md` (create the user in the Supabase dashboard > Authentication, then in the SQL editor)
`select private.make_staff('you@example.com', 'Your Name', 'system_admin');`
Then log in at http://localhost:3000/admin/login and scan the QR code with an authenticator app.

## Daily work
One branch per task, small commits, open a pull request, merge when it works (`CLAUDE.md`, Git section).

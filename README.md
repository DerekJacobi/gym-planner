# Gym Planner

A private team website for planning the gym opening in Northport, NY (36′ wide × 87′ deep: 62′ gym floor + 25′ walled-off rear area, 3,132 sq ft, 10′ ceilings, personal-training focused).

**Pages:** Dashboard · Floor Plan (drag-and-drop, with Front Desk / Office / Lockers sub-plans) · Permits · Membership & Pricing · Equipment · Build-out · Presale & Projections · Software & Vendors · Colors & Brand. Each page has a decision log with comments.

The site is public on the internet. Visitors see a sign-in page that accepts only the team's emails (no email link, no password). **This is not real security:** with `supabase/email-only-login.sql` applied, anyone with the site's public key can read and change the data. Don't store anything there you'd mind becoming public.

Without Supabase settings the site runs in **local mode**: everything saves in that browser only. That's handy for trying it out.

---

## One-time setup (about 15 minutes)

### 1. Supabase (shared database + sign-in)
1. Create a free account at <https://supabase.com> → **New project**.
2. Open **SQL Editor**, paste all of [`supabase/schema.sql`](supabase/schema.sql) and click **Run**. Then do the same with `supabase/team.sql` (your team's emails, one line each). `team.sql` is kept out of git so emails aren't published; if you don't have it, copy the commented example at the top of `schema.sql`.
3. Run `supabase/email-only-login.sql` the same way (email-only login).
4. **Authentication → URL Configuration** (only needed for email-link sign-in, which the site no longer uses): set **Site URL** to your Pages address (step 2 below), e.g. `https://YOUR-USERNAME.github.io/gym-planner/`. Add it under **Redirect URLs** too, plus `http://localhost:5173/` for local testing.
4. **Project Settings → API:** copy the **Project URL** and the **anon public** key. The anon key is meant to be public; the database rules (row-level security) are what keep data private.
5. (Optional, recommended) **Authentication → Providers → Email:** turn off “Allow new users to sign up”, and invite partners from **Authentication → Users → Invite**. Even with signups on, people not in `allowed_members` can't see any data.

To add a partner later, insert their email (lowercase) into the `allowed_members` table in **Table Editor**.

### 2. GitHub Pages (hosting)
1. Create a new repository on GitHub, e.g. `gym-planner`. It can be **private** if your plan allows Pages on private repos; otherwise public is fine, since the code holds no data.
2. Push this folder:
   ```bash
   git init && git add . && git commit -m "Gym planner"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/gym-planner.git
   git push -u origin main
   ```
3. Repo **Settings → Secrets and variables → Actions → Variables** tab. Add:
   - `VITE_SUPABASE_URL` = your Project URL
   - `VITE_SUPABASE_ANON_KEY` = your anon key
4. Repo **Settings → Pages → Source: GitHub Actions**.
5. **Actions** tab → re-run “Deploy to GitHub Pages” (or push any change). The site appears at `https://YOUR-USERNAME.github.io/gym-planner/`.

## Local development
```bash
npm install
cp .env.example .env.local   # fill in the two values, or skip for local mode
npm run dev                  # http://localhost:5173
npm test                     # projection / capacity / floor-plan check tests
```

## Where things live
- `src/data/seeds.ts`: default content: equipment footprints and costs, permit checklist, tiers, build-out lines, vendors, palettes. Defaults only apply until the team saves its own data.
- `src/lib/calc.ts`: pricing, capacity, 24-month projection and floor-plan checks.
- `src/pages/*`: one file per page.
- `supabase/schema.sql`: tables and access rules.

Permit and tax notes are general guidance, not legal or tax advice. Confirm with the building department, your architect and an accountant.

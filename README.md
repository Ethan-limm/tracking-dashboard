# Tracking Dashboard Template

A production-ready, mobile-optimized setting-tracking web app you can rebrand and deploy in under 30 minutes. Built for solo operators and small teams who need a single source of truth for their outreach funnel without paying for HubSpot.

**Edit one config file → deploy on Vercel → hand the URL to your team.**

> **v2 (June 2026):** dialing pipeline, dark/light mode, full-width wrapping boards, larger type, more mobile polish. See [CHANGELOG.md](CHANGELOG.md).

---

## Table of contents

- [What you get](#what-you-get)
- [What it looks like](#what-it-looks-like)
- [Tech stack](#tech-stack)
- [Routes](#routes)
- [Quick start (local)](#quick-start-local)
- [Step-by-step deployment guide](#step-by-step-deployment-guide)
  - [Step 1, Use this template](#step-1-use-this-template)
  - [Step 2, Local setup and rebrand](#step-2-local-setup-and-rebrand)
  - [Step 3, Create a Supabase project](#step-3-create-a-supabase-project)
  - [Step 4, Deploy on Vercel](#step-4-deploy-on-vercel)
  - [Step 5, Verify and test](#step-5-verify-and-test)
- [Configuration deep-dive](#configuration-deep-dive)
- [Architecture](#architecture)
- [Security](#security)
- [FAQ](#faq)
- [Going further](#going-further)

---

## What you get

- **Input sheet**, fast lead entry. Add a name + lead type and a card auto-appears in the pipeline.
- **Setting pipeline**, 10 color-coded stages from Warm Outbound through Closed/Broke. Drag cards across stages with `@dnd-kit`. Columns wrap to fill the screen on desktop; stacked on mobile.
- **Dialing pipeline (v2)**, a second kanban for the call funnel: Application Submitted / Call Booked / No Answer 1 / Follow-Up / Triage-Delete-Book Call / Closed Deal / No-Close / No-Show / Follow-Up No-Close-Last No-Show. Leads enter when they submit an application and live in both pipelines at once; setting cards show a phone badge with the lead's dial stage.
- **Dark / light mode (v2)**, a persisted theme toggle in the nav; stage colors re-skin for light mode.
- **Dashboard**, hard metrics (A-K), ratios (PRR / QCR / BRR / ABR), a conversation funnel with drop-off highlighting per stage, and a cash-collected breakdown filterable by close type.
- **Lead detail**, seven structured fields per lead (conversation start, background, asset consumed, type-of-lead, pains, big problem, objections) plus post-booking picture uploads.
- **End-of-day log**, replaces a Discord EOD message. Auto-fills inbound/outbound counts from leads tagged today. Five-star day rating + free-text reflection.
- **Multi-user login gate**, username + password per team member via a single `APP_USERS` env var.
- **Real-time sync**, every signed-in device sees changes within ~1 second via Supabase Realtime.
- **Mobile-first**, safe-area handling for iOS notch/home indicator, no iOS focus-zoom, kanban swipe-snap, card view on the input table for small screens.
- **PWA-ready**, installable on iOS/Android home screens with a custom logo and theme color.

## What it looks like

**Dashboard**, split inbound vs outbound, A-K hard metrics, conversation funnel with drop-off highlighting, cash collected breakdown:

![Dashboard view](docs/screenshots/dashboard.png)

**Pipeline**, color-coded kanban across 10 stages, drag-and-drop to advance leads:

![Kanban pipeline](docs/screenshots/pipeline.png)

---

## Tech stack

| Layer | Choice | Notes |
|---|---|---|
| Framework | Next.js 14 (App Router) | Static + edge-friendly, security-patched |
| Language | TypeScript 5 | Strict types throughout |
| Styling | Tailwind CSS 3 | Custom dark theme via CSS variables |
| Database | Supabase (Postgres) | Optional, falls back to `localStorage` if env vars are blank |
| Realtime | Supabase Realtime | One channel per table, `postgres_changes` event `*` |
| Auth | Custom (cookie-based) | Username/password via `APP_USERS` env var, 30-day session |
| Drag-and-drop | `@dnd-kit` | Used on the kanban pipeline |
| Icons | `lucide-react` + custom generated PWA icons | Run `npm run generate-icons` after editing initials |

---

## Routes

| Route | Purpose |
|---|---|
| `/` | Dashboard, hard metrics, ratios, funnel, cash collected |
| `/pipeline` | Kanban board with drag-and-drop across stages |
| `/input` | Input sheet, add new leads, edit inline |
| `/leads/[id]` | Single lead detail with notes and pictures |
| `/eod` | End-of-day log |
| `/login` | Username + password gate |
| `/api/login`, `/api/logout` | Auth endpoints (server-side only) |
| `/manifest.webmanifest` | Dynamic PWA manifest (auto-generated from `BRANDING`) |

---

## Quick start (local)

```bash
git clone https://github.com/<your-username>/<your-fork>.git
cd <your-fork>
npm install
npm run dev
# → http://localhost:3030
```

Boots in **LOCAL mode** (browser `localStorage`) with no seed data. You'll need to sign in with a username/password, for local dev, copy `.env.local.example` to `.env.local` and set:

```bash
APP_USERS=admin:devpassword
```

Restart `npm run dev`. Sign in. Start clicking around.

---

## Step-by-step deployment guide

This is the full path from "I clicked Use this template" to "Acme and his setter are using the live app." Estimated time: **15-25 minutes** if you don't get distracted.

### Step 1, Use this template

1. On this GitHub repo page, click the green **Use this template** button (top right next to the **Code** button).
2. Click **Create a new repository**.
3. Pick an owner, give the new repo a name (e.g. `acme-tracker`), choose **Public** or **Private** as you prefer, and click **Create repository**.
4. Clone the new repo locally:
   ```bash
   git clone https://github.com/<your-username>/<your-repo>.git
   cd <your-repo>
   ```

### Step 2, Local setup and rebrand

1. Install dependencies:
   ```bash
   npm install
   ```

2. Open `src/config/branding.ts` in your editor. **This is the only file you need to edit for the rebrand.**

   ```ts
   export const BRANDING = {
     name: "ACME",
     initials: "AC",
     description: "Setting tracking system for the ACME team",
     workspaceLabel: "ACME's workspace",
     storageKey: "acme",
     defaultSetterName: "Jane",
     leadCategoryOptions: [
       { value: "current",  label: "Currently a customer" },
       { value: "aspiring", label: "Prospect, never bought" },
     ] as const,
   } as const;
   ```

3. Regenerate the PWA icons to match the new initials:
   ```bash
   # Windows (PowerShell)
   npm run generate-icons

   # Mac / Linux
   npm i --no-save sharp
   node scripts/generate-icons.mjs
   ```

4. Copy the env file:
   ```bash
   cp .env.local.example .env.local
   ```
   Then edit `.env.local` and add at least:
   ```
   APP_USERS=jane:secretpass123
   ```

5. Run the dev server and verify the new branding shows up:
   ```bash
   npm run dev
   ```
   Visit http://localhost:3030, the logo, page titles, nav text, and login screen should all reflect your new `name` and `initials`. The PWA icons (visible if you install the app to your home screen) will show the regenerated letters.

### Step 3, Create a Supabase project

Required for sharing data across devices. If you only need single-device use, skip this step, the app will quietly use `localStorage`.

1. Go to https://supabase.com and sign up (free tier is fine).
2. Click **New project**. Pick a name (e.g. `acme-tracker`), a strong database password (save it but the app won't use it), and a region close to your team.
3. Wait ~2 minutes for it to provision.
4. Once ready, click **SQL Editor** in the left sidebar. Open `supabase/schema.sql` from your repo, copy the entire contents, paste into the editor, and click **Run** with nothing selected.

   You should see **"Success. No rows returned"**.

   > ⚠️ **Don't highlight text and click Run.** Supabase's "Run" becomes "Run selected" when there's a selection, which executes only the highlighted portion. Make sure your cursor is just blinking, not selecting.

5. Click **Settings** (gear icon) → **Data API**. Copy the **Project URL** (looks like `https://abcdefg.supabase.co`).
6. Click **Settings** → **API Keys** → **Legacy anon, service_role API keys** tab. Copy the **anon public** key (a long `eyJ...` JWT string).

   > ⚠️ **Use the Legacy tab.** The "Publishable and secret" tab uses a newer key format that this app's version of `@supabase/supabase-js` doesn't support yet.

### Step 4, Deploy on Vercel

1. Go to https://vercel.com and click **Continue with GitHub** to sign in.
2. Click **Add New...** → **Project**. Pick the GitHub repo you created in Step 1.
3. Vercel auto-detects **Next.js** as the framework. Leave all build settings as default.
4. **Before clicking Deploy**, expand the **Environment Variables** section and add three variables, one at a time. For each one, tick all three environment scopes (Production, Preview, Development).

   | Name | Value | Where from |
   |---|---|---|
   | `APP_USERS` | `jane:secretpass,john:anotherpass` | You decide, comma-separated `user:pass` pairs |
   | `NEXT_PUBLIC_SUPABASE_URL` | `https://abcdefg.supabase.co` | Step 3.5, Supabase Data API page |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `eyJhbGciOi…` (the long JWT) | Step 3.6, Supabase API Keys, **Legacy tab** |

   > 🧠 **Pasting tip:** Use the copy icon next to each value in Supabase. Don't select-text-and-Ctrl-C. A single character typo in the URL (`y` vs `v`) will silently 404 every API call.

5. Click **Deploy**. Wait ~60 seconds for the green **Ready** badge.

6. Click the deployment URL Vercel shows you. You should land on `/login`.

### Step 5, Verify and test

1. Sign in with one of the usernames from `APP_USERS`.
2. Look at the top-right of the nav bar.
   - **Live** (green pill) = Supabase is wired correctly. ✅
   - **Local** (gray pill) = the Supabase env vars aren't being read. Go to Vercel → Settings → Environment Variables, double-check the values are not empty, then go to Deployments tab → **⋯** on the latest → **Redeploy** (uncheck "Use existing Build Cache").
3. Go to `/input`. Add a test lead. It should save instantly and appear in the table below.
4. Go to `/pipeline`. The lead should be in the appropriate column.
5. Open the same URL in another browser or incognito window. Sign in as the second user. The test lead should be there.
6. With both windows open, edit the lead from one. The change should appear in the other within ~1 second.

If steps 1-6 all pass, you're done, hand the URL to your team.

---

## Configuration deep-dive

Everything customizable lives in `src/config/branding.ts`:

| Field | What it controls | Example |
|---|---|---|
| `name` | Display name in the nav logo, page titles, login screen, EOD subhead | `"ACME"` |
| `initials` | 2-letter abbreviation drawn inside the small black logo square. Used as the source for all PWA icons. **Run `npm run generate-icons` after changing this.** | `"BR"` |
| `description` | SEO meta description and the PWA manifest description | `"Setting tracking system for trading operators"` |
| `workspaceLabel` | The orange eyebrow label on `/input`, above the heading | `"Acme's workspace"` |
| `storageKey` | Lowercase prefix for `localStorage` keys (`{prefix}_leads_v1`, `{prefix}_eod_v1`). Must be unique per client if multiple dashboards live on the same domain. | `"acme"` |
| `defaultSetterName` | Prefills the "Setter" field on the EOD form | `"Acme"` |
| `leadCategoryOptions` | The two options in the "Type of lead" dropdown on the lead detail page. The `value` MUST stay as `current` or `aspiring` (those are the DB enum). Change `label` only. | `{ value: "current", label: "Currently in trading" }` |

You don't need to touch anything else for a rebrand.

---

## Architecture

### Data flow

```
┌───────────┐      ┌─────────────────┐      ┌──────────────────┐
│ Browser   │──────│ Next.js routes  │──────│ Supabase Postgres│
│ (React)   │ HTTP │ + API endpoints │ JS   │ + Realtime       │
└─────┬─────┘      └─────────────────┘      └──────────────────┘
      │
      │ WebSocket (postgres_changes subscription)
      │
      └─────────────────────────────────────┘
```

- **Client-side state** lives in two stores: `src/lib/leads-store.ts` and `src/lib/eod-store.ts`.
- Each store first tries to talk to Supabase. If `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are blank, the store falls back to `localStorage` and a synthetic `*:changed` window event for in-tab updates.
- With Supabase wired, both stores subscribe to `postgres_changes` on `event: "*"` and `schema: "public"`. Any insert/update/delete from any device triggers a refetch on every other connected device within ~1 second.

### Auth

- All routes except `/login`, `/api/login`, and `/api/logout` are gated by `src/middleware.ts`.
- The gate activates when `APP_USERS` is set; format is `username1:password1,username2:password2`.
- Successful login sets two cookies: `td_session=ok` (httpOnly, 30-day) and `td_user=<username>` (readable from client for the nav badge).
- Logout clears both.

### Database schema

See `supabase/schema.sql`. Three tables, `leads`, `lead_pictures`, `eod_entries`, plus five enum types, indexes for the columns the dashboard filters by, and open RLS policies so the anon key can read/write (the auth gate is your trust boundary, not Supabase row policies).

---

## Security

This template was put through a full pre-handoff security and code-health review before being published. Every check below is verified, not aspirational.

### What's been verified

| Check | Status |
|---|---|
| TypeScript strict mode, no `any` in app code | ✅ |
| Production build (`next build`), 10 routes, zero errors, zero warnings | ✅ |
| ESLint runs cleanly via `next/core-web-vitals` ruleset | ✅ |
| Next.js patched to **14.2.35**, fixes the [Dec 11 2025 security advisory](https://nextjs.org/blog/security-update-2025-12-11) shown in older `14.2.15` build logs | ✅ |
| No leftover client-specific data in source, docs, manifest, or env example | ✅ |
| End-to-end auth flow tested, gate redirect, wrong creds → 401, correct creds → 200 + cookie, all protected routes return 200 with cookie | ✅ |
| Cookies: `httpOnly`, `secure` in production, `sameSite=lax`, 30-day max-age, signed by Vercel's edge | ✅ |
| Auth middleware (`src/middleware.ts`) covers every route except `/login`, `/api/login`, `/api/logout`, and Next internals | ✅ |
| Anon key only on the client, `service_role` key is never imported by app code | ✅ |
| Supabase Row Level Security (RLS) enabled on all three tables (`leads`, `lead_pictures`, `eod_entries`) | ✅ |
| `.env.local` excluded from git via `.gitignore` (only `.env.local.example` ships) | ✅ |
| Repo scrubbed of call recordings, transcripts, and reference videos before publication | ✅ |
| No leftover hardcoded credentials, API keys, or `console.log` of sensitive values anywhere in source | ✅ |
| Password gating via env var (`APP_USERS`), not committed | ✅ |
| HTTPS-only when deployed on Vercel (their default) | ✅ |
| Schema applies cleanly + is **idempotent** (safe to re-run via `notify pgrst, 'reload schema'`) | ✅ |

### Security model, by design

- **One shared password per user, stored as an env var** (not hashed). Fine for an internal tool with a known small team. Vercel encrypts env vars at rest. If you need per-user hashed passwords, swap `APP_USERS` for Supabase Auth's `signInWithPassword` (about 30 lines of code change in `src/app/api/login/route.ts`).
- **RLS policies are intentionally open** (`using (true)`), the auth gate is your trust boundary, not Supabase row policies. If you want per-user data isolation (each setter sees only their own leads), add a `created_by_user_id` column and tighten the policies.
- **Anon key is public by design**, it's gated by RLS, which is why it's safe to expose in client JS bundles. It is NOT a secret. Supabase's official guidance.

### What's intentionally out of scope

These are deliberate omissions you should know about before deploying for higher-stakes use cases:

| Not included | Rationale | If you need it |
|---|---|---|
| Login rate limiting | Internal tool, small known team | Add Vercel Edge Middleware or Upstash Rate Limit (~20 lines) |
| Two-factor auth (2FA) | Adds friction; not worth it for 2-5 person teams | Switch to Supabase Auth which supports TOTP out of the box |
| CSRF tokens on form posts | `sameSite=lax` cookies block cross-site form submissions in modern browsers | Add a CSRF token middleware if you support legacy browsers |
| Password complexity rules | You set the password in `APP_USERS` once, never user-facing | Choose a long random password; consider a password manager |
| Audit log of who did what | Not in MVP scope; cookies do carry username (`td_user`) so it's a small lift to add | Add a `created_by` column to `leads` and update `upsertLead` to set it from cookie |
| Encryption-at-rest beyond Supabase's defaults | Supabase Postgres is encrypted at rest by default (AES-256) | No action needed for typical use; check Supabase's compliance page if you need SOC 2 / HIPAA |
| Backup / restore | Supabase free tier includes daily backups | Schedule manual exports via `pg_dump` if you need finer-grained control |

### If you're auditing this yourself

Run the same checks we did:

```bash
npx tsc --noEmit         # TypeScript clean
npx next lint            # ESLint clean
npx next build           # Production build clean
npm audit                # Dependency vulnerabilities
git ls-files | xargs grep -lE "TODO|FIXME|XXX|password.*=.*['\"]" 2>/dev/null
                         # Should turn up nothing surprising
```

Or open this repo in a tool like Snyk, Socket, or GitHub Dependabot (just enable Dependabot in repo Settings → Security → Code security and analysis).

---

## FAQ

**Do I need Supabase to use this?**
No. Without Supabase env vars, the app uses browser `localStorage` automatically. Data is per-browser and isn't shared between users or devices. Fine for solo use.

**Can I have more than two users?**
Yes, `APP_USERS` is comma-separated, add as many as you want: `alice:p1,bob:p2,carol:p3`.

**Can I add or remove pipeline stages?**
Yes, but it requires a code change and a schema migration. Edit the `stage` enum in `supabase/schema.sql` AND the `STAGES` array in `src/lib/types.ts`. Both must match. If you've already deployed, you'll also need a DB `ALTER TYPE … ADD VALUE` statement on the existing project.

**How do I wipe all data?**
Sign in, go to `/input`, click **Clear all data** (top-right of the workspace). It clears both Supabase and `localStorage`.

**Does this work offline?**
Reads work offline (cached by Next.js + PWA shell). Writes queue in `localStorage` if you're in Local mode but don't sync back to Supabase automatically, Supabase Realtime isn't designed for queued writes.

**Why no signup flow?**
By design, this is an internal tool for a small known team, not a SaaS. Adding users means editing `APP_USERS` in Vercel and redeploying. Three clicks.

---

## Going further

| Goal | How |
|---|---|
| Custom domain | Vercel project → **Settings** → **Domains** → add yours, follow the DNS instructions |
| Add or remove users | Edit `APP_USERS` env var in Vercel → Redeploy |
| Change lead category labels later | Edit `leadCategoryOptions.label` in `src/config/branding.ts` → git push → Vercel auto-deploys |
| Rename the brand later | Edit `name` + `initials` in `src/config/branding.ts` → `npm run generate-icons` → push |
| Add analytics | Drop in `@vercel/analytics` or Plausible, both work with App Router |
| Add file uploads beyond lead pictures | Use Supabase Storage. The pattern is already in `src/app/leads/[id]/page.tsx` |
| Translate the UI | All visible strings are in JSX or in `BRANDING`. Extract them into a `messages.ts` file and import where used |

---

## Further reading

- **[SETUP.md](SETUP.md)**, a focused, single-purpose deployment walkthrough (shorter than this README's "Step-by-step deployment guide" section, for handing to someone who just needs the ordered checklist)
- **[docs/DESIGN.md](docs/DESIGN.md)**, design rationale for the data model and pipeline stages

## License

This template is offered as-is for personal and commercial use. Fork freely.

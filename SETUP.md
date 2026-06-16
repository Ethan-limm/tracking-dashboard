# Setup Guide

End-to-end walkthrough for cloning this template, rebranding it, wiring it to Supabase, and deploying to Vercel. Estimated time: 15-20 minutes.

---

## 1. Use this template

1. On the GitHub repo, click the green **Use this template** button (top-right) then **Create a new repository**.
2. Pick an owner, name your new repo (e.g. `acme-tracker`), and create it.
3. Clone it locally:

```bash
git clone https://github.com/<your-username>/<your-repo>.git
cd <your-repo>
```

---

## 2. Local setup

### Install dependencies

```bash
npm install
```

### Edit `src/config/branding.ts`

This is the only file you need to touch for a rebrand.

```ts
export const BRANDING = {
  name: "BRAND",
  initials: "BR",
  description: "Setting tracking system",
  workspaceLabel: "BRAND's workspace",
  storageKey: "brand",
  defaultSetterName: "",
  leadCategoryOptions: [
    { value: "current",  label: "Currently active" },
    { value: "aspiring", label: "Aspiring to start" },
  ] as const,
} as const;
```

| Field | What it controls | Example |
|---|---|---|
| `name` | Display name in nav, page titles, login screen | `"ACME"`, `"ACME"` |
| `initials` | 2-letter logo abbreviation inside the small black square | `"BR"`, `"SH"` |
| `description` | SEO meta description and PWA manifest description | `"Setting tracking system"` |
| `workspaceLabel` | Eyebrow label shown above the `/input` heading | `"Acme's workspace"` |
| `storageKey` | Lowercase, unique per client. Used as `localStorage` key prefix so multiple dashboards on the same domain don't collide | `"acme"` |
| `defaultSetterName` | Prefills the "Setter" field on the EOD form | `"Acme"` |
| `leadCategoryOptions` | The two options in the type-of-lead dropdown on the lead detail page. **`value` MUST stay as `current` / `aspiring`** (those map to the DB enum). Change `label` only. | `{ value: "current", label: "Already coaching" }` |

### Generate icons

After changing `initials`, regenerate the favicon and PWA icons:

**Windows (PowerShell):**
```powershell
npm run generate-icons
```

**Mac / Linux:**
```bash
npm i --no-save sharp
node scripts/generate-icons.mjs
```

### Run the dev server

```bash
npm run dev
```

Open http://localhost:3030. You'll see a **Local** badge in the nav, meaning the app is using browser `localStorage` for storage.

---

## 3. Create a Supabase project (free)

Skip this section if you only need single-device use. With Supabase wired, all signed-in users see the same data in real time across devices.

1. Sign up at https://supabase.com.
2. Click **New project**, pick a name and region (pick the region closest to your users).
3. Wait ~2 minutes for it to provision.
4. In the left sidebar, open **SQL Editor**. Open `supabase/schema.sql` from this repo, paste the entire contents into the editor, click **Run**.
5. Open **Settings** â†’ **Data API**. Copy the **Project URL** (looks like `https://abcdefg.supabase.co`).
6. Open **Settings** â†’ **API Keys** â†’ **Legacy anon, service_role API keys** tab. Copy the **anon public** key (a long `eyJ...` JWT).

> âš ï¸ Use the **Legacy** tab, not the "Publishable and secret" tab. The app expects the JWT format from the legacy tab.

---

## 4. Create a Vercel project and deploy

1. Sign up at https://vercel.com using **Continue with GitHub**.
2. Click **Add New...** â†’ **Project** â†’ pick the GitHub repo you created in step 1.
3. The framework should auto-detect as **Next.js**. Leave all defaults.
4. **Before clicking Deploy**, expand the **Environment Variables** section and add three variables:

| Name | Value | Notes |
|---|---|---|
| `APP_USERS` | `user1:pass1,user2:pass2` | Comma-separated `username:password` pairs |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://abcdefg.supabase.co` | From Supabase â†’ Settings â†’ Data API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `eyJhbGc...` | From Supabase â†’ Settings â†’ API Keys â†’ Legacy tab |

Example `APP_USERS` value:

```
acme:Acme2026$$!!,setter:Acme2026$$!!
```

5. Click **Deploy**. Wait ~60 seconds for the green **Ready** badge.
6. Open the deployment URL. You should land on `/login`.

---

## 5. Verify it works

1. Sign in with one of the usernames you set in `APP_USERS`.
2. Look at the top-right of the nav.
   - **Live** (green) = Supabase is wired correctly.
   - **Local** = env vars aren't picking up. Go to Vercel â†’ Settings â†’ Environment Variables, verify the values aren't empty, then trigger a **Redeploy** from the Deployments tab.
3. Go to `/input` and add a test lead. It should save instantly.
4. Open another browser (or incognito window), sign in as the second user. The test lead should be visible.
5. With both windows open, edit the lead in one. The change should propagate to the other within ~1 second.

If all five pass, you're done.

## 6. Going further

| Goal | How |
|---|---|
| Add a custom domain | Vercel project â†’ **Settings** â†’ **Domains** â†’ add your domain, follow the DNS instructions |
| Add or remove users | Edit the `APP_USERS` env var in Vercel â†’ Redeploy |
| Change lead category labels | Edit `leadCategoryOptions.label` in `src/config/branding.ts` â†’ push â†’ Vercel auto-deploys (leave `value` alone) |
| Rename the brand | Edit `name` + `initials` in `src/config/branding.ts` â†’ run `npm run generate-icons` â†’ push |
| Wipe all data | Sign in, go to `/input`, click **Clear all data** (clears both Supabase and `localStorage`) |

---

That's it. If something else trips you up, the design rationale lives in [docs/DESIGN.md](docs/DESIGN.md).
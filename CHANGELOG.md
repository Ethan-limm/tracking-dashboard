# Changelog

## v2.0.0 — June 11, 2026

### Dialing pipeline

- New `/dialing` kanban — a second pipeline for the call funnel, alongside the DM setting pipeline. Nine stages: **Application Submitted → Call Booked → No Answer 1 → Follow-Up → Triage / Delete / Book Call → Closed Deal → No-Close → No-Show → Follow-Up No-Close / Last No-Show**.
- Leads enter the funnel when they submit an application — via a quick-add picker on the board or a **Send to Dialing** button on the lead detail page. The application date is stamped automatically.
- A lead lives in both pipelines at once: `dial_stage` is independent of the setting `stage`, so DM history is never lost.
- Setting-pipeline cards show a 📞 badge with the lead's current dial stage; the lead page header shows a `DIALING:` chip.
- Reaching **Closed Deal** or **No-Close** unlocks the deal panel (deal amount, cash collected, close type) on the lead page.
- Database: `dial_stage` enum + `dial_entered_date` columns on `leads`. `supabase/schema.sql` is safe to re-run on existing projects (uses `add column if not exists`).

### UI

- **Dark / light mode** — sun/moon toggle in the nav, persisted per device, applied before first paint (no flash). Stage colors have dedicated light-mode palettes.
- **Full-width boards** — kanban columns flex to fill the screen and wrap to extra rows instead of horizontal scrolling.
- **Larger type** — every text size up ~2px across the app (cards, headers, labels, forms) for readability.
- **Mobile** — compact nav labels on phones, wordmark hidden below `sm`, columns stack vertically, zero horizontal overflow on all routes.

### Template

- All client-specific copy scrubbed; pipeline hero text is now generic and brand values flow from `src/config/branding.ts` as before.

## v1.0.0 — June 7, 2026

- Initial template release: input sheet, setting pipeline, dashboard metrics, lead detail, EOD log, multi-user login, Supabase realtime, PWA support, one-file rebranding.

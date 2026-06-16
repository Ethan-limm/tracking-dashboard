/**
 * Edit this file to customize the tracking dashboard for your client.
 * Every visible brand value flows from here.
 *
 * After editing `initials`, run: npm run generate-icons
 */
export const BRANDING = {
  /** Display name shown in nav, page titles, login. e.g. "ACME" */
  name: "BRAND",

  /** 2-letter logo abbreviation inside the small black square. e.g. "BR" */
  initials: "BR",

  /** SEO meta description + PWA manifest description */
  description: "Setting tracking system",

  /** Eyebrow label on /input — usually "{Name}'s workspace" */
  workspaceLabel: "BRAND's workspace",

  /**
   * localStorage key prefix. Keep this lowercase and unique per client so
   * two dashboards on the same domain don't share each other's data.
   * Will be used as `${storageKey}_leads_v1` and `${storageKey}_eod_v1`.
   */
  storageKey: "brand",

  /** Default value prefilled in the EOD "Setter" field */
  defaultSetterName: "",

  /**
   * Type-of-lead dropdown options on /leads/[id].
   * `value` maps to the DB enum (`current` or `aspiring`) — don't rename.
   * Change `label` to match your client's niche.
   */
  leadCategoryOptions: [
    { value: "current",  label: "Currently active" },
    { value: "aspiring", label: "Aspiring to start" },
  ] as const,
} as const;

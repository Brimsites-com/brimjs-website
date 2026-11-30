import type { NavItem } from "@brimsites/brimjs";

export const SITE_NAME = "Brim.js";
export const GITHUB = "https://github.com/Brimsites-com/brimjs";
/** Where people ask questions and tell us what broke or what is missing. */
export const FEEDBACK = `${GITHUB}/discussions`;
/** Brimsites, the managed hosting for Brim.js sites, made by the same team. Hosting lives there, not here. */
export const BRIMSITES = "https://brimsites.com";
export const BRIMSITES_DASHBOARD = "https://dashboard.brimsites.com";

/** The starting navigation. Once the owner renames or reorders links in the editor, their version is used. */
export const pages: NavItem[] = [
  { label: "Docs", href: "/docs" },
  { label: "Features", href: "/#features" },
  { label: "Blog", href: "/blog" },
  { label: "Changelog", href: "/changelog" },
  { label: "Feedback", href: FEEDBACK },
  { label: "GitHub", href: GITHUB },
];

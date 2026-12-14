import { catalogSection } from "./catalog/sections";

export const NAVIGATION_FEEDBACK_MS = 150;

export type Destination = { href: string; pathname: string };

/** Only route changes within this app use the dashboard transition. */
export function navigationDestination(href: unknown, current: unknown): Destination | null {
  if (typeof href !== "string" || !href.trim() || typeof current !== "string") return null;
  try {
    const from = new URL(current);
    const to = new URL(href, from);
    if (!/^https?:$/.test(to.protocol) || to.origin !== from.origin) return null;
    if (to.pathname === from.pathname && to.search === from.search) return null;
    return { href: to.pathname + to.search + to.hash, pathname: to.pathname };
  } catch {
    return null;
  }
}

/** `/<key>` or `/<key>/<rest>` for a known catalog key; null otherwise. */
function catalogPath(pathname: string): { section: NonNullable<ReturnType<typeof catalogSection>>; rest?: string } | null {
  const [key, rest, extra] = pathname.split("/").filter(Boolean);
  if (!key || extra !== undefined) return null;
  const section = catalogSection(key);
  return section ? { section, rest } : null;
}

/** The catalog section and the rest of the path for `/<key>` and `/<key>/<rest>`; null otherwise. */
export function catalogRoute(pathname: string) {
  const catalog = catalogPath(pathname);
  return catalog ? { key: catalog.section.key, rest: catalog.rest } : null;
}

export function adminSection(pathname: string) {
  if (pathname === "/profiles") return "profiles";
  if (pathname.startsWith("/profiles/")) return "profile";
  if (pathname === "/votes" || pathname === "/media/votes") return "votes";
  if (pathname === "/media") return "media";
  if (pathname === "/media/new") return "create";
  if (pathname.startsWith("/media/")) return "edit";
  const catalog = catalogPath(pathname);
  if (catalog) return catalog.rest === undefined ? "catalog-list" : "catalog-record";
  return "overview";
}

export const sectionTitles = {
  overview: "Overview", profiles: "Profiles", profile: "Profile", votes: "Media library",
  media: "Media library", create: "Create post", edit: "Edit post",
};

/** Page title for a pathname: catalog titles come from CATALOG_SECTIONS, everything else from sectionTitles. */
export function sectionTitle(pathname: string): string {
  const catalog = catalogPath(pathname);
  if (catalog) return catalog.rest === "new" ? `New ${catalog.section.singular}` : catalog.section.title;
  return sectionTitles[adminSection(pathname) as keyof typeof sectionTitles];
}

const CHAIN_PAGE = /^\/prompt-chains(\/[^/]+)?$/;
/** `/prompt-chains` or one chain's page: the chain list beside one chain's detail. */
export const isChainPage = (pathname: string) => CHAIN_PAGE.test(pathname);
const LIBRARY_VIEWS = new Set(["/media", "/media/votes"]);
const LIST_SECTIONS = new Set(["profiles", "media", "votes", "catalog-list"]);

/**
 * True when a navigation keeps the page around it and reloads one region: switching chains,
 * switching the media library's Posts and Votes tabs, or searching and paging within a list.
 */
export function keepsFrame(from: string, to: string): boolean {
  if (CHAIN_PAGE.test(from) && CHAIN_PAGE.test(to)) return true;
  if (LIBRARY_VIEWS.has(from) && LIBRARY_VIEWS.has(to)) return true;
  return from === to && LIST_SECTIONS.has(adminSection(to));
}

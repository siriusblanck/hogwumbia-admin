"use client";
import { TransitionLink, useAdminNavigation } from "./admin-transitions";
import { Spinner } from "./action-feedback";
import { NAV_SECTIONS } from "@/lib/admin/catalog/sections";

type NavLink = { href: string; label: string };
type NavGroup = { label: string | null; links: NavLink[] };

const baseLinks: NavLink[] = [
  { href: "/", label: "Overview" },
  { href: "/profiles", label: "Profiles" },
  { href: "/media", label: "Media library" },
];

/** One unlabeled group for the base links, then one group per distinct catalog `group`, in NAV_SECTIONS order. */
function navGroups(): NavGroup[] {
  const catalogGroups = NAV_SECTIONS.reduce<NavGroup[]>((groups, section) => {
    const link: NavLink = { href: `/${section.key}`, label: section.title };
    const existing = groups.find((group) => group.label === section.group);
    if (!existing) return [...groups, { label: section.group, links: [link] }];
    return groups.map((group) => (group === existing ? { ...group, links: [...group.links, link] } : group));
  }, []);
  return [{ label: null, links: baseLinks }, ...catalogGroups];
}

export default function Navigation() {
  const { pathname: path, pending } = useAdminNavigation();
  return <nav aria-label="Admin navigation">{navGroups().map((group, index) => (
    <div className="nav-group" key={group.label ?? `group-${index}`} role={group.label ? "group" : undefined} aria-labelledby={group.label ? `nav-group-${index}` : undefined}>
      {group.label && <p className="nav-group-label" id={`nav-group-${index}`}>{group.label}</p>}
      {group.links.map(({ href, label }) => {
        const active = href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`);
        return <TransitionLink key={href} href={href} aria-current={active ? "page" : undefined}><span className="nav-text">{label}</span><span className="nav-status">{active && pending && <Spinner />}</span></TransitionLink>;
      })}
    </div>
  ))}</nav>;
}

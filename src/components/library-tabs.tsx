"use client";
import { TransitionLink, useAdminNavigation } from "./admin-transitions";

const VIEWS = [{ id: "posts", href: "/media", label: "Posts" }, { id: "votes", href: "/media/votes", label: "Votes & ratings" }] as const;

/** Posts | Votes & ratings. The tab you pick is marked at once while only the results below reload. */
export function LibraryTabs({ current }: { current: "posts" | "votes" }) {
  const { pending, pathname } = useAdminNavigation();
  const shown = pending ? VIEWS.find(view => view.href === pathname)?.id ?? current : current;
  return <nav className="view-tabs" aria-label="Media library views">{VIEWS.map(view => <TransitionLink key={view.id} href={view.href} aria-current={view.id === shown ? "page" : undefined}>{view.label}</TransitionLink>)}</nav>;
}

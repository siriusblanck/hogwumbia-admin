"use client";
import type { ReactNode } from "react";
import { useAdminNavigation } from "./admin-transitions";
import { RegionSkeleton } from "./page-skeleton";
import { sectionTitle } from "@/lib/admin/navigation";

/**
 * The region of a page that changes on navigations that keep the page (see `keepsFrame`):
 * switching chains, the media library's tabs, or a list's search and pages. While one loads,
 * only this region shows its skeleton; everything around it stays on screen. The skeleton is
 * the frame's direct child, so the frame's layout rules size it exactly like the real region.
 * The status line stays mounted, so screen readers hear each "Loading…" as it changes.
 */
export function LocalFrame({ className = "", children }: { className?: string; children: ReactNode }) {
  const { local, pathname } = useAdminNavigation();
  return <>
    <span className="sr-only" role="status">{local ? `Loading ${sectionTitle(pathname).toLowerCase()}…` : ""}</span>
    <div className={`local-frame ${className}`} aria-busy={local || undefined} inert={local || undefined}>{local ? <RegionSkeleton pathname={pathname} /> : children}</div>
  </>;
}

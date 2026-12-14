import type { ReactNode } from "react";
import { RESOURCES } from "@/lib/admin/catalog/registry";
import type { CatalogKey } from "@/lib/admin/catalog/types";
import { adminSection, catalogRoute, isChainPage, sectionTitle } from "@/lib/admin/navigation";
import { CHAINS_DESCRIPTION, PROFILES_SEARCH, catalogSearch } from "@/lib/admin/page-copy";
import { SkeletonHeading, SkeletonSearch } from "./skeletons/parts";
import { CatalogTableSkeleton, MediaGridSkeleton, ProfilesTableSkeleton, VotesTableSkeleton } from "./skeletons/lists";
import { ChainDetailSkeleton, ChainListSkeleton } from "./skeletons/chains";
import { CreatePostSkeleton, EditPostSkeleton, LibraryHeadSkeleton, OverviewSkeleton, ProfileSkeleton } from "./skeletons/pages";
import { RecordSkeleton } from "./skeletons/record";

/** The part of a page that reloads when a navigation keeps the page around it (see `keepsFrame`). */
function regionFor(pathname: string): ReactNode {
  if (isChainPage(pathname)) return <ChainDetailSkeleton />;
  const section = adminSection(pathname);
  if (section === "media") return <MediaGridSkeleton />;
  if (section === "votes") return <VotesTableSkeleton />;
  if (section === "profiles") return <ProfilesTableSkeleton />;
  const catalog = catalogRoute(pathname);
  return catalog ? <CatalogTableSkeleton resource={catalog.key} /> : null;
}

function CatalogListSkeleton({ resource: key }: { resource: CatalogKey }) {
  const resource = RESOURCES[key];
  return <>
    <SkeletonHeading title={resource.title} description={resource.description} action={resource.capabilities.create ? `New ${resource.singular}` : undefined} />
    {resource.note && <p className="notice catalog-note">{resource.note}</p>}
    <SkeletonSearch placeholder={catalogSearch(resource.title)} />
    <div className="fit-fill region"><CatalogTableSkeleton resource={key} /></div>
  </>;
}

function pageFor(pathname: string): ReactNode {
  if (isChainPage(pathname)) return <><SkeletonHeading title="Prompt chains" description={CHAINS_DESCRIPTION} /><div className="chain-workspace fit-fill"><ChainListSkeleton /><div className="chain-frame"><ChainDetailSkeleton /></div></div></>;
  const section = adminSection(pathname);
  if (section === "media" || section === "votes") return <><LibraryHeadSkeleton current={section === "media" ? "posts" : "votes"} /><div className="fit-fill region">{regionFor(pathname)}</div></>;
  if (section === "profiles") return <><SkeletonHeading title="Profiles" /><SkeletonSearch placeholder={PROFILES_SEARCH} /><div className="fit-fill region"><ProfilesTableSkeleton /></div></>;
  if (section === "profile") return <ProfileSkeleton />;
  if (section === "create") return <CreatePostSkeleton />;
  if (section === "edit") return <EditPostSkeleton />;
  const catalog = catalogRoute(pathname);
  if (catalog && section === "catalog-list") return <CatalogListSkeleton resource={catalog.key} />;
  if (catalog) return <RecordSkeleton resource={catalog.key} isNew={catalog.rest === "new"} />;
  return <OverviewSkeleton />;
}

function Announce({ pathname }: { pathname: string }) {
  const title = sectionTitle(pathname).toLowerCase();
  return <span className="sr-only">Loading {title}…</span>;
}

/** The destination page's shape while it loads: its real headings, labels and layout, with data as bars. */
export default function PageSkeleton({ pathname = "/" }: { pathname?: string }) {
  return <div className="page-skeleton" role="status" aria-label={`Loading ${sectionTitle(pathname).toLowerCase()}`}>
    <Announce pathname={pathname} />
    <div className="fit" aria-hidden="true" inert>{pageFor(pathname)}</div>
  </div>;
}

/** Only the region that changes, with no wrapper: `LocalFrame` places it and announces it. */
export function RegionSkeleton({ pathname }: { pathname: string }) {
  return <>{regionFor(pathname)}</>;
}

import { RESOURCES } from "@/lib/admin/catalog/registry";
import type { CatalogKey } from "@/lib/admin/catalog/types";
import { Block, G, SkeletonPagination, SkeletonTable, T, type CellKind } from "./parts";

function MediaCard() {
  return <article className="media-card"><div className="media-image"><Block className="skeleton-fill" /></div><div className="media-body">
    <span className="house"><T w="5.5em" /></span><h2><G n={70} /></h2><p className="fine"><T w="70%" /></p>
    <div className="card-bottom"><span><T w="7em" /></span><span className="text-link">Edit</span></div>
  </div></article>;
}

export function MediaGridSkeleton() {
  return <><div className="media-grid">{Array.from({ length: 12 }, (_, i) => <MediaCard key={i} />)}</div><SkeletonPagination /></>;
}

export function VotesTableSkeleton() {
  return <SkeletonTable headers={["Rating", "Member", "Post", "Vote created"]} cells={["rating", "strong", "caption", "text"]} />;
}

export function ProfilesTableSkeleton() {
  return <SkeletonTable headers={["Member", "House", "Posts", "Votes cast", "Access", "Joined"]} cells={["strong", "house", "text", "text", "pill", "text"]} />;
}

/** The catalog list's table, with the resource's own list columns. */
export function CatalogTableSkeleton({ resource }: { resource: CatalogKey }) {
  const columns = RESOURCES[resource].fields.filter(field => field.list);
  return <SkeletonTable headers={columns.map(field => field.label)} cells={columns.map((_, index): CellKind => (index === 0 ? "strong" : "text"))} />;
}

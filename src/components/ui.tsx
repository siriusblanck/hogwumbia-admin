import { TransitionLink as Link } from "./admin-transitions";
export { default as Search } from "./search";
export function Heading({ title, description, action }: { title: string; description?: string; action?: React.ReactNode }) {
  return <div className="page-heading"><div><h1>{title}</h1>{description && <p className="muted">{description}</p>}</div>{action}</div>;
}
export function House({ house }: { house: string | null }) { return <span className="house" data-house={house ?? "none"}><i/>{house ?? "Unsorted"}</span>; }
export function Pagination({ page, pages, total, q }: { page: number; pages: number; total: number; q: string }) {
  const url = (p: number) => `?${new URLSearchParams({q,page:String(p)})}`;
  return <div className="pagination"><span>{total} record{total === 1 ? "" : "s"} · Page {page} of {pages}</span><div>{page > 1 && <Link className="button small" href={url(page-1)}>Previous</Link>}{page < pages && <Link className="button small" href={url(page+1)}>Next</Link>}</div></div>;
}
export function Rating({ value }: { value: 1 | -1 }) { return <span className={`rating ${value === 1 ? "up" : "down"}`}>{value === 1 ? "Upvote" : "Downvote"}</span>; }
export function votesLabel(up: number, down: number) { return `${up} up · ${down} down`; }
export function Empty({ children }: { children: React.ReactNode }) { return <div className="empty"><p>{children}</p></div>; }
export function dateLabel(date: string) { return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "America/New_York" }).format(new Date(date)); }

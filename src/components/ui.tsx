import { TransitionLink as Link } from "./admin-transitions";
export { default as Search } from "./search";
export function Heading({ title, description, action }: { title: string; description?: string; action?: React.ReactNode }) {
  return <div className="page-heading"><div><h1>{title}</h1>{description && <p className="muted">{description}</p>}</div>{action}</div>;
}
export function House({ house }: { house: string | null }) { return <span className="house" data-house={house ?? "none"}><i/>{house ?? "Unsorted"}</span>; }
export function Pagination({ page, pages, total, q }: { page: number; pages: number; total: number; q: string }) {
  const url = (p: number) => `?${new URLSearchParams({q,page:String(p)})}`;
  return <div className="pagination"><span>{total} record{total === 1 ? "" : "s"} · Page {page} of {pages}</span><div>{page > 1 && <Link className="button small" href={url(page-1)}>← Previous</Link>}{page < pages && <Link className="button small" href={url(page+1)}>Next →</Link>}</div></div>;
}
export function LibraryTabs({ current }: { current: "posts" | "votes" }) {
  return <nav className="view-tabs" aria-label="Media library views"><Link href="/media" aria-current={current === "posts" ? "page" : undefined}>Posts</Link><Link href="/media/votes" aria-current={current === "votes" ? "page" : undefined}>Votes &amp; ratings</Link></nav>;
}
export function Empty({ children }: { children: React.ReactNode }) { return <div className="empty"><span aria-hidden="true">✧</span><p>{children}</p></div>; }
export function dateLabel(date: string) { return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "America/New_York" }).format(new Date(date)); }

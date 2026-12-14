/* Skeleton building blocks. Each skeleton reuses the page's own classes and static text, and
   swaps only data for `T` bars, so its boxes match the page it stands in for. */

/** One line of placeholder text. The wrapper keeps a full line box even inside flex labels. */
export function T({ w = "60%" }: { w?: string }) {
  return <span className="skel-line"><span className="skeleton-text" style={{ width: w }} /></span>;
}

const WORDS = "the owl wrote about a turnstile that refused every student before dawn on campus again".split(" ");

/** Invisible text of about `n` characters: it wraps and clamps exactly like real text would. */
export function G({ n }: { n: number }) {
  let text = "";
  for (let i = 0; text.length < n; i++) text += (text ? " " : "") + WORDS[i % WORDS.length];
  return <span className="skeleton-ghost">{text}</span>;
}

/** A record ID's shape: same length and wrapping as a real UUID. */
export function GhostId() {
  return <span className="skeleton-ghost">00000000-0000-0000-0000-000000000000</span>;
}

export function Block({ className = "" }: { className?: string }) {
  return <div className={`skeleton-block ${className}`} />;
}

export function SkeletonHeading({ title, description, action, back }: { title?: string; description?: string | true; action?: string; back?: string }) {
  return <>
    {back && <span className="text-link">Back to {back}</span>}
    <div className="page-heading"><div><h1>{title ?? <T w="11ch" />}</h1>{description && <p className="muted">{description === true ? <T w="34ch" /> : description}</p>}</div>{action && <span className="button primary">{action}</span>}</div>
  </>;
}

export function SkeletonSearch({ placeholder }: { placeholder: string }) {
  return <div className="search"><input placeholder={placeholder} readOnly tabIndex={-1} /><span className="button small">Search</span></div>;
}

export function SkeletonPagination() {
  return <div className="pagination"><span><T w="11em" /></span><div><span className="button small">Next</span></div></div>;
}

export type CellKind = "strong" | "text" | "pill" | "rating" | "caption" | "house";

function Cell({ kind }: { kind: CellKind }) {
  if (kind === "strong") return <td><strong><T w="9em" /></strong></td>;
  if (kind === "pill") return <td><span className="pill"><T w="4.5em" /></span></td>;
  if (kind === "rating") return <td><span className="rating"><T w="5.5em" /></span></td>;
  if (kind === "caption") return <td className="caption-cell"><T w="80%" /></td>;
  if (kind === "house") return <td><span className="house"><T w="6em" /></span></td>;
  return <td><T w="5em" /></td>;
}

/** A table panel with the page's real column headings and a page of placeholder rows. */
export function SkeletonTableBody({ headers, cells, rows = 12 }: { headers: string[]; cells: CellKind[]; rows?: number }) {
  return <div className="table-scroll"><table><thead><tr>{headers.map(header => <th key={header}>{header}</th>)}</tr></thead>
    <tbody>{Array.from({ length: rows }, (_, row) => <tr key={row}>{cells.map((kind, column) => <Cell key={column} kind={kind} />)}</tr>)}</tbody></table></div>;
}

export function SkeletonTable(props: { headers: string[]; cells: CellKind[]; rows?: number }) {
  return <section className="panel table-panel"><SkeletonTableBody {...props} /><SkeletonPagination /></section>;
}

/** Tabs as they look before the client takes over: the first one selected; counts as ghosts. */
export function SkeletonTabs({ tabs }: { tabs: { label: string; count?: boolean }[] }) {
  return <div className="tab-list">{tabs.map(({ label, count }, index) => <span key={label} className="tab" data-selected={index === 0 || undefined}>{label}{count && <> <span className="skeleton-ghost">(0)</span></>}</span>)}</div>;
}

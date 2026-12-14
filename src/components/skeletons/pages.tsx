import { Fragment, type ReactNode } from "react";
import { MEDIA_SEARCH, PROFILE_NOTE, VOTES_SEARCH } from "@/lib/admin/page-copy";
import { Block, G, GhostId, SkeletonHeading, SkeletonSearch, SkeletonTabs, T } from "./parts";

const METRICS = ["Registered profiles", "Posts published", "Votes cast", "Campus approval"];
const BAR_HEIGHTS = [30, 55, 40, 70, 45, 85, 60, 35, 75, 50, 65, 40, 80, 55];

export function OverviewSkeleton() {
  return <>
    <SkeletonHeading title="Overview" action="Create a post" />
    <section className="metrics">{METRICS.map(label => <article className="metric" key={label}><p>{label}</p><strong><T w="2.2em" /></strong><small><T w="70%" /></small></article>)}</section>
    <div className="dashboard-grid overview-grid fit-fill">
      <section className="panel activity"><div className="panel-heading"><div><h2>Activity</h2></div><span className="pill">Last 14 days</span></div><p className="chart-key"><span><i className="posts-key" />Posts</span><span><i className="votes-key" />Votes</span></p>
        <div className="chart">{BAR_HEIGHTS.map((height, i) => <div className="chart-day" key={i}><div className="bars"><i className="skeleton-bar" style={{ height: `${height}%` }} /></div><small /></div>)}</div><p className="fine">Daily activity · New York time</p></section>
      <section className="panel cup"><div className="panel-heading"><div><h2>House standings</h2></div></div><p className="muted small-copy"><T w="75%" /></p>
        <div className="house-list">{[1, 2, 3, 4].map(rank => <div key={rank}><div className="house-line"><span className="rank">0{rank}</span><span className="house"><T w="5.5em" /></span><strong><T w="2.5em" /></strong></div><div className="house-track" /></div>)}</div></section>
      <section className="panel writers"><div className="panel-heading"><div><h2>Characters</h2></div><span className="text-link">Prompt chains</span></div>
        {Array.from({ length: 8 }, (_, i) => <div className="writer-line" key={i}><div><strong><T w="9em" /></strong><small><T w="5em" /></small></div><span><T w="3.5em" /></span><span className="rank"><T w="1.5em" /></span></div>)}</section>
      <section className="panel spotlight"><h2><T w="11ch" /></h2><div className="spotlight-card"><Block className="spotlight-image" /><div><p><G n={80} /></p><small><T w="5em" /></small><div className="vote-counts"><T w="7em" /></div></div></div><span className="text-link">View votes</span></section>
    </div>
  </>;
}

export function LibraryHeadSkeleton({ current }: { current: "posts" | "votes" }) {
  const placeholder = current === "posts" ? MEDIA_SEARCH : VOTES_SEARCH;
  return <>
    <SkeletonHeading title="Media library" action="Create a post" />
    <div className="library-bar"><nav className="view-tabs"><span className="view-tab" data-current={current === "posts" || undefined}>Posts</span><span className="view-tab" data-current={current === "votes" || undefined}>Votes &amp; ratings</span></nav><SkeletonSearch placeholder={placeholder} /></div>
  </>;
}

function Field({ label, rows, help }: { label: string; rows?: number; help?: string }) {
  return <><label>{label}</label>{rows ? <textarea rows={rows} readOnly tabIndex={-1} /> : <input readOnly tabIndex={-1} />}{help && <p className="fine">{help}</p>}</>;
}

export function EditPostSkeleton() {
  return <>
    <SkeletonHeading back="Media library" title="Edit post" description={true} />
    <div className="editor-layout editor-fit fit-fill">
      <article className="preview-card"><Block className="preview-image" /><div><span className="house"><T w="5.5em" /></span><p><G n={70} /></p><span><T w="12em" /></span></div></article>
      <section className="panel tools-panel"><div className="tabs"><SkeletonTabs tabs={[{ label: "Edit" }, { label: "Votes", count: true }, { label: "Prompts" }]} /><div className="tab-panel">
        <div className="editor-form"><div className="editor-fields"><Field label="Caption" rows={4} help="200 characters maximum." /><Field label="Image description" rows={4} help="Alt text for screen readers." /><span className="button primary">Save changes</span></div></div>
        <div className="disclosure delete-zone"><span className="disclosure-toggle">Delete post</span></div>
      </div></div></section>
    </div>
  </>;
}

export function CreatePostSkeleton() {
  return <>
    <SkeletonHeading back="Media library" title="Create post" />
    <div className="editor-layout">
      <section className="panel"><div className="editor-form"><div className="editor-fields"><label>Character</label><select tabIndex={-1} /><Field label="Twist (optional)" rows={3} help="140 characters maximum." /><span className="button primary">Generate &amp; publish</span></div></div></section>
      <aside className="panel topic-card"><p className="eyebrow">THIS WEEK’S PROMPT</p><h2><G n={40} /></h2><p><G n={110} /></p></aside>
    </div>
  </>;
}

export function ProfileSkeleton() {
  const rows: [string, ReactNode][] = [["House", <span className="house" key="h"><T w="5.5em" /></span>], ["Access", <span className="pill" key="a"><T w="4.5em" /></span>], ["Posts", <T w="1.5em" key="p" />], ["Votes cast", <T w="1.5em" key="v" />], ];
  return <>
    <SkeletonHeading back="Profiles" description={true} />
    <div className="editor-layout profile-fit fit-fill">
      <section className="panel profile-card"><dl className="record-details">{rows.map(([label, value]) => <Fragment key={label}><dt>{label}</dt><dd>{value}</dd></Fragment>)}<dt>Profile ID</dt><dd className="record-id"><GhostId /></dd></dl>
        <h3>Options</h3><div className="profile-options"><span className="button small">Find their posts</span><span className="button small">Find their votes</span></div><p className="fine">{PROFILE_NOTE}</p></section>
      <section className="panel tools-panel"><div className="tabs"><SkeletonTabs tabs={[{ label: "Posts", count: true }, { label: "Votes cast", count: true }]} /><div className="tab-panel"><ul className="mini-grid">{Array.from({ length: 4 }, (_, i) => <li key={i}><span className="mini-tile"><Block className="mini-image" /><span><G n={60} /></span><small><T w="7em" /></small></span></li>)}</ul></div></div></section>
    </div>
  </>;
}

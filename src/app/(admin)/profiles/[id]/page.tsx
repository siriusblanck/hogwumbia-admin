import { TransitionLink as Link } from "@/components/admin-transitions";
import Image from "next/image";
import { notFound } from "next/navigation";
import { loadSnapshot, mediaUrl } from "@/lib/admin/data";
import { profileActivity, type ProfileActivity } from "@/lib/admin/profile-activity";
import { Heading, House, Empty, dateLabel } from "@/components/ui";
import { memberName } from "@/lib/admin/member-name";
import { Tabs } from "@/components/tabs";
function Posts({ posts }: { posts: ProfileActivity["posts"] }) {
  if (!posts.length) return <Empty>No posts yet.</Empty>;
  return <ul className="mini-grid">{posts.map(m=><li key={m.id}><Link href={`/media/${m.id}`}><Image src={mediaUrl(m.image_path)} alt="" width={160} height={160}/><span>{m.caption}</span><small>↑ {m.upvotes} · ↓ {m.downvotes}</small></Link></li>)}</ul>;
}
function Votes({ votes }: { votes: ProfileActivity["votes"] }) {
  if (!votes.length) return <Empty>No votes yet.</Empty>;
  return <ul className="vote-list">{votes.map(v=><li key={v.generation_id}><span className={`rating ${v.value===1?"up":"down"}`}>{v.value===1?"↑ Upvote":"↓ Downvote"}</span>{v.post ? <Link href={`/media/${v.post.id}`}>{v.post.caption}</Link> : <strong>Unavailable post</strong>}<small>{dateLabel(v.created_at)}</small></li>)}</ul>;
}
export default async function ProfilePage({ params }: { params: Promise<{id:string}> }) {
  const {id}=await params, activity=profileActivity(await loadSnapshot(),id);if(!activity)notFound();
  const {profile:p,posts,votes}=activity;
  return <div className="fit"><Link className="text-link" href="/profiles">← Profiles</Link><Heading title={memberName(p)} description={`Joined ${dateLabel(p.created_at)}`}/><div className="editor-layout profile-fit fit-fill">
    <section className="panel profile-card"><dl className="record-details"><dt>House</dt><dd><House house={p.house}/></dd><dt>Access</dt><dd><span className={`pill ${p.is_superadmin ? "admin-pill" : ""}`}>{p.is_superadmin ? "Superadmin" : "Member"}</span></dd><dt>Posts</dt><dd>{posts.length}</dd><dt>Votes cast</dt><dd>{votes.length}</dd><dt>Profile ID</dt><dd className="record-id">{p.id}</dd></dl>
      <h3>Options</h3><div className="profile-options"><Link className="button small" href={`/media?${new URLSearchParams({q:p.id})}`}>Find their posts</Link><Link className="button small" href={`/media/votes?${new URLSearchParams({q:p.id})}`}>Find their votes</Link></div><p className="fine">Members change their name and house in Hog Wumbia. Access is granted in the database.</p></section>
    <section className="panel tools-panel"><Tabs label="Member activity" tabs={[{id:"posts",label:`Posts (${posts.length})`,content:<Posts posts={posts}/>},{id:"votes",label:`Votes cast (${votes.length})`,content:<Votes votes={votes}/>}]}/></section>
  </div></div>;
}

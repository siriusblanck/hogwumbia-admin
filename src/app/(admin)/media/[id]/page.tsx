import { TransitionLink as Link } from "@/components/admin-transitions";
import Image from "next/image";
import { notFound, unstable_rethrow } from "next/navigation";
import { loadMedia, loadMediaVotes, mediaUrl, type MediaVoter } from "@/lib/admin/data";
import { Heading, House, Empty, dateLabel } from "@/components/ui";
import { Tabs } from "@/components/tabs";
import { EditForm, DeleteForm } from "@/components/media-forms";
/** The post's voters, or null when they can't be read: the editor still works without them. */
async function votersOrNull(id: string) {
  try { return await loadMediaVotes(id); }
  catch (error) { unstable_rethrow(error); console.error("Post votes unavailable", { id }); return null; }
}
function Voters({ voters }: { voters: MediaVoter[] | null }) {
  if (!voters) return <p className="notice error" role="alert">Votes could not be loaded. Reload the page to try again.</p>;
  if (!voters.length) return <Empty>No votes yet.</Empty>;
  return <ul className="vote-list">{voters.map(v=><li key={v.voterId}><span className={`rating ${v.value===1?"up":"down"}`}>{v.value===1?"↑ Upvote":"↓ Downvote"}</span>{v.removed ? <strong>{v.name}</strong> : <Link href={`/profiles/${v.voterId}`}>{v.name}</Link>}<House house={v.house}/><small>{dateLabel(v.createdAt)}</small></li>)}</ul>;
}
export default async function Edit({params,searchParams}: {params:Promise<{id:string}>;searchParams:Promise<{created?:string}>}) {
  const {id}=await params, [m,voters]=await Promise.all([loadMedia(id),votersOrNull(id)]);if(!m)notFound();const {created}=await searchParams;
  const prompts=<><dl className="record-details"><dt>Reader’s twist</dt><dd>{m.user_twist || "None"}</dd><dt>Text model</dt><dd>{m.caption_model}</dd><dt>Image model</dt><dd>{m.image_model}</dd><dt>Post ID</dt><dd>{m.id}</dd></dl><h3>Caption prompt</h3><pre>{m.caption_prompt}</pre><h3>Image prompt</h3><pre>{m.image_prompt}</pre></>;
  return <div className="fit"><Link className="text-link" href="/media">← Media library</Link><Heading title="Edit post" description={`Published by ${m.author_display} · ${m.owl_post_date}`}/>{created && <p className="notice" role="status">Your new post is published.</p>}<div className="editor-layout editor-fit fit-fill"><article className="preview-card"><Image src={mediaUrl(m.image_path)} alt={m.image_alt || "Generated illustration"} width={600} height={700} loading="eager"/><div><House house={m.house}/><p>{m.caption}</p><span>↑ {m.upvotes} · ↓ {m.downvotes} · {m.score} net points</span></div></article><section className="panel tools-panel"><Tabs label="Post tools" tabs={[
    {id:"edit",label:"Edit",content:<><EditForm id={m.id} caption={m.caption} alt={m.image_alt ?? ""}/><DeleteForm id={m.id}/></>},
    {id:"votes",label:voters ? `Votes (${voters.length})` : "Votes",content:<Voters voters={voters}/>},
    {id:"prompts",label:"Prompts",content:<div className="provenance">{prompts}</div>},
  ]}/></section></div></div>;
}

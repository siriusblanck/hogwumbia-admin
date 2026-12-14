import { TransitionLink as Link } from "@/components/admin-transitions";
import { loadSnapshot } from "@/lib/admin/data";
import { listQuery, paginate } from "@/lib/admin/validation";
import { Heading, Search, Pagination, Empty, Rating, dateLabel } from "@/components/ui";
import { LibraryTabs } from "@/components/library-tabs";
import { LocalFrame } from "@/components/local-frame";
import { VOTES_SEARCH } from "@/lib/admin/page-copy";
import { memberName } from "@/lib/admin/member-name";
export default async function MediaVotes({ searchParams }: { searchParams: Promise<{q?:string;page?:string}> }) {
  const params=await searchParams, {q,page}=listQuery(params), data=await loadSnapshot();
  const profiles=new Map(data.profiles.map(p=>[p.id,memberName(p)]));
  const media=new Map(data.media.map(m=>[m.id,m]));
  const result=paginate(data.votes.filter(v=>`${profiles.get(v.voter_id)} ${media.get(v.generation_id)?.caption} ${v.voter_id} ${v.generation_id} ${v.value === 1 ? "upvote" : "downvote"}`.toLowerCase().includes(q.toLowerCase())).sort((a,b)=>b.created_at.localeCompare(a.created_at)),page);
  return <div className="fit"><Heading title="Media library" action={<Link className="button primary" href="/media/new">Create a post</Link>}/><div className="library-bar"><LibraryTabs current="votes"/><Search q={q} placeholder={VOTES_SEARCH}/></div><LocalFrame className="fit-fill region"><section className="panel table-panel"><div className="table-scroll"><table><thead><tr><th>Rating</th><th>Member</th><th>Post</th><th>Vote created</th></tr></thead><tbody>{result.rows.map(v=><tr key={`${v.generation_id}-${v.voter_id}`}><td><Rating value={v.value}/></td><td>{profiles.has(v.voter_id) ? <Link href={`/profiles/${v.voter_id}`}><strong>{profiles.get(v.voter_id)}</strong></Link> : <strong>Removed member</strong>}<small className="record-id">{v.voter_id}</small></td><td className="caption-cell"><Link href={`/media/${v.generation_id}`}>{media.get(v.generation_id)?.caption ?? "Unavailable post"}</Link></td><td>{dateLabel(v.created_at)}</td></tr>)}</tbody></table></div>{!result.total && <Empty>No votes match this search.</Empty>}<Pagination {...result} q={q}/></section></LocalFrame></div>;
}

import { TransitionLink as Link } from "@/components/admin-transitions";
import { loadSnapshot } from "@/lib/admin/data";
import { listQuery, paginate } from "@/lib/admin/validation";
import { Heading, House, Search, Pagination, Empty, dateLabel } from "@/components/ui";
import { memberName } from "@/lib/admin/member-name";
import { LocalFrame } from "@/components/local-frame";
import { PROFILES_SEARCH } from "@/lib/admin/page-copy";
export default async function Profiles({ searchParams }: { searchParams: Promise<{q?:string;page?:string}> }) {
  const {q,page}=listQuery(await searchParams), data=await loadSnapshot();
  const result=paginate(data.profiles.filter(p=>`${p.first_name} ${p.last_name} ${p.house} ${p.id}`.toLowerCase().includes(q.toLowerCase())).sort((a,b)=>b.created_at.localeCompare(a.created_at)),page);
  return <div className="fit"><Heading title="Profiles"/><Search q={q} placeholder={PROFILES_SEARCH}/><LocalFrame className="fit-fill region"><section className="panel table-panel"><div className="table-scroll"><table className="row-links"><thead><tr><th>Member</th><th>House</th><th>Posts</th><th>Votes cast</th><th>Access</th><th>Joined</th></tr></thead><tbody>{result.rows.map(p=><tr key={p.id}><td><Link className="row-link" href={`/profiles/${p.id}`}><strong>{memberName(p)}</strong></Link><small className="record-id">{p.id}</small></td><td><House house={p.house}/></td><td>{data.media.filter(m=>m.author_id===p.id).length}</td><td>{data.votes.filter(v=>v.voter_id===p.id).length}</td><td><span className={`pill ${p.is_superadmin ? "admin-pill" : ""}`}>{p.is_superadmin ? "Superadmin" : "Member"}</span></td><td>{dateLabel(p.created_at)}</td></tr>)}</tbody></table></div>{!result.total && <Empty>No profiles match your search.</Empty>}<Pagination {...result} q={q}/></section></LocalFrame></div>;
}

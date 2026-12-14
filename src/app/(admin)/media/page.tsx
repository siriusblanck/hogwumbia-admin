import { TransitionLink as Link } from "@/components/admin-transitions";
import Image from "next/image";
import { loadSnapshot, mediaUrl } from "@/lib/admin/data";
import { listQuery, paginate } from "@/lib/admin/validation";
import { Heading, House, Search, Pagination, Empty, votesLabel } from "@/components/ui";
import { LibraryTabs } from "@/components/library-tabs";
import { LocalFrame } from "@/components/local-frame";
import { MEDIA_SEARCH } from "@/lib/admin/page-copy";
export default async function Library({ searchParams }: { searchParams: Promise<{q?:string;page?:string;deleted?:string;cleanup?:string}> }) {
  const params=await searchParams, {q,page}=listQuery(params), data=await loadSnapshot();
  const result=paginate(data.media.filter(m=>`${m.caption} ${m.author_display} ${m.house} ${m.id} ${m.author_id}`.toLowerCase().includes(q.toLowerCase())).sort((a,b)=>b.created_at.localeCompare(a.created_at)),page);
  return <div className="fit"><Heading title="Media library" action={<Link className="button primary" href="/media/new">Create a post</Link>}/>
    {params.deleted && <p className="notice" role="status">Post and associated votes deleted.{params.cleanup === "pending" && " Image cleanup is pending; the post is no longer published."}</p>}
    <div className="library-bar"><LibraryTabs current="posts"/><Search q={q} placeholder={MEDIA_SEARCH}/></div><LocalFrame className="fit-fill region">{!result.total ? <Empty>No posts found.</Empty> : <div className="media-grid">{result.rows.map(m=><article className="media-card" key={m.id}><Link className="media-image" href={`/media/${m.id}`}><Image src={mediaUrl(m.image_path)} alt={m.image_alt || "AI-generated campus illustration"} width={480} height={400}/><span className="image-badge">AI generated</span></Link><div className="media-body"><House house={m.house}/><h2><Link href={`/media/${m.id}`}>{m.caption}</Link></h2><p className="fine">{m.author_display} · {m.owl_post_date}</p><div className="card-bottom"><span>{votesLabel(m.upvotes,m.downvotes)}</span><Link className="text-link" href={`/media/${m.id}`} aria-label={`Edit “${m.caption}”`}>Edit</Link></div></div></article>)}</div>}<Pagination {...result} q={q}/></LocalFrame></div>;
}

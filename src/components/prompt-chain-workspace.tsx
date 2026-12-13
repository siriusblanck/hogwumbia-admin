import { TransitionLink as Link } from "@/components/admin-transitions";
import { Heading, Empty } from "@/components/ui";
import RecordForm from "@/components/catalog/record-form";
import { dateTimeLabel, truncate } from "@/lib/admin/catalog/display";
import { promptChainMix } from "@/lib/admin/catalog/resources/prompts";
import type { ChainWorkspace } from "@/lib/admin/catalog/chain-workspace";
import type { RelationLabels } from "@/lib/admin/catalog/types";

type Selected = NonNullable<ChainWorkspace["selected"]>;

const label = (labels: RelationLabels, table: string, id: unknown) => (typeof id === "string" ? labels[table]?.[id] : undefined);

function Steps({ steps, labels }: { steps: Selected["steps"]; labels: RelationLabels }) {
  return <section className="panel chain-steps" aria-labelledby="chain-steps"><div className="panel-heading"><h3 id="chain-steps">Steps</h3><small className="muted">Read-only copy of the prompts the app sends</small></div>
    {steps.length ? <ol>{steps.map(step => <li className="step-card" key={String(step.id)}><div className="step-head"><span className="step-number">{String(step.step_order)}</span><strong>{String(step.title)}</strong><small>{label(labels, "llm_models", step.llm_model_id) ?? "No model"}</small></div><pre>{String(step.instructions)}</pre></li>)}</ol> : <Empty>This chain has no steps.</Empty>}
  </section>;
}

function Side({ selected, mixFields }: { selected: Selected; mixFields: ChainWorkspace["mixFields"] }) {
  const { chain, mix, examples, requests } = selected;
  const counts = [`${requests.total} total`, `${requests.succeeded} succeeded`, `${requests.failed} failed`, ...(requests.pending ? [`${requests.pending} pending`] : [])].join(" · ");
  return <div className="chain-side">
    <section className="panel chain-mix" aria-labelledby="chain-mix"><h3 id="chain-mix">Mix</h3><p className="fine">{promptChainMix.note}</p>
      {mix ? <RecordForm key={String(chain.id)} resourceKey={promptChainMix.key} id={String(chain.id)} fields={mixFields} values={mix} submitLabel="Save mix" pendingLabel="Saving…"/> : <p className="fine">This chain has no mix entry.</p>}</section>
    <section className="panel chain-examples" aria-labelledby="chain-examples"><div className="panel-heading"><h3 id="chain-examples">Examples ({examples.length})</h3><Link className="text-link" href="/generation-examples/new">+ Add example</Link></div>
      {examples.length ? <ul>{examples.map(example => <li key={String(example.id)}><Link href={`/generation-examples/${example.id}`}>{truncate(String(example.caption), 90)}</Link>{!example.is_active && <small className="muted"> · Inactive</small>}</li>)}</ul> : <p className="fine">No examples yet.</p>}</section>
    <section className="panel chain-requests" aria-labelledby="chain-requests"><h3 id="chain-requests">Requests</h3><p>{counts}</p>{requests.latest && <small className="muted">Latest {dateTimeLabel(requests.latest)}</small>}<Link className="text-link" href={`/generation-requests?${new URLSearchParams({ q: String(chain.name) })}`}>View requests →</Link></section>
  </div>;
}

function Detail({ selected, labels, mixFields }: { selected: Selected; labels: RelationLabels; mixFields: ChainWorkspace["mixFields"] }) {
  const { chain } = selected;
  return <div className="chain-detail">
    <section className="panel chain-summary"><div className="panel-heading"><div><p className="eyebrow">{label(labels, "characters", chain.character_id) ?? "No writer"}</p><h2>{String(chain.name)}</h2></div><span className={`pill ${chain.is_active ? "admin-pill" : ""}`}>{chain.is_active ? "Active" : "Inactive"}</span></div>{chain.description && <p className="muted small-copy">{String(chain.description)}</p>}</section>
    <Steps steps={selected.steps} labels={labels}/>
    <Side selected={selected} mixFields={mixFields}/>
  </div>;
}

/** Every writer's chain in one place: the chain list beside the chosen chain's steps, mix, examples and requests. */
export default function PromptChainWorkspace({ workspace }: { workspace: ChainWorkspace }) {
  const { chains, selected, labels, mixFields } = workspace;
  return <div className="fit"><Heading title="Prompt chains" description="Each writer’s chain with its steps, mix, examples and requests."/>
    {!chains.length ? <Empty>No prompt chains yet.</Empty> : <div className="chain-workspace fit-fill">
      <nav className="panel chain-list" aria-label="Prompt chains">{chains.map(chain => <Link key={String(chain.id)} href={`/prompt-chains/${chain.id}`} aria-current={selected?.chain.id === chain.id ? "page" : undefined}><strong>{String(chain.name)}</strong>{!chain.is_active && <small>Inactive</small>}</Link>)}</nav>
      {selected && <Detail selected={selected} labels={labels} mixFields={mixFields}/>}
    </div>}
  </div>;
}

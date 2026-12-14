import { STEPS_NOTE } from "@/lib/admin/page-copy";
import { Block, G, T } from "./parts";

export function ChainListSkeleton() {
  return <nav className="panel chain-list">{Array.from({ length: 13 }, (_, i) => <span className="chain-link" key={i}><strong><T w={`${62 + (i % 4) * 8}%`} /></strong></span>)}</nav>;
}

function StepCard({ step }: { step: number }) {
  return <li className="step-card"><div className="step-head"><span className="step-number">Step {step}</span><strong><T w="6em" /></strong><small><T w="10em" /></small></div><Block className="step-body" /></li>;
}

/** The chosen chain's detail: what reloads when you pick another chain. */
export function ChainDetailSkeleton() {
  return <div className="chain-detail">
    <section className="panel chain-summary"><div className="panel-heading"><div><p className="eyebrow"><T w="9em" /></p><h2><G n={27} /></h2></div><span className="pill"><T w="3.5em" /></span></div><p className="muted small-copy"><G n={125} /></p></section>
    <section className="panel chain-steps"><div className="panel-heading"><h3>Steps</h3><small className="muted">{STEPS_NOTE}</small></div><ol><StepCard step={1} /><StepCard step={2} /></ol></section>
    <div className="chain-side">
      <section className="panel chain-examples"><div className="panel-heading"><h3>Examples <T w="1.6em" /></h3><span className="text-link">Add example</span></div><ul><li><G n={70} /></li></ul></section>
      <section className="panel chain-requests"><h3>Requests</h3><p><T w="80%" /></p><small><T w="55%" /></small><span className="text-link">View requests</span></section>
    </div>
  </div>;
}

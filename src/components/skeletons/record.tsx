import { Fragment } from "react";
import { formFieldSpecs, RESOURCES } from "@/lib/admin/catalog/registry";
import type { CatalogKey, FormFieldSpec } from "@/lib/admin/catalog/types";
import { GhostId, SkeletonHeading, SkeletonTabs, SkeletonTableBody, T } from "./parts";

function Control({ field }: { field: FormFieldSpec }) {
  if (field.kind === "textarea") return <textarea rows={3} readOnly tabIndex={-1} />;
  if (field.kind === "enum" || field.kind === "relation") return <select tabIndex={-1} />;
  return <input readOnly tabIndex={-1} />;
}

/** The record form as `RecordForm` lays it out, with the resource's real labels. */
export function FormSkeleton({ fields, submit }: { fields: FormFieldSpec[]; submit: string }) {
  return <div className="editor-form"><div className="editor-fields">
    {fields.map(field => <div className="form-field" key={field.name}>
      {field.kind === "boolean" ? <label className="check-row"><input type="checkbox" readOnly tabIndex={-1} />{field.label}</label> : <><label>{field.label}</label><Control field={field} /></>}
      {field.help && <p className="fine">{field.help}</p>}
    </div>)}
    <span className="button primary">{submit}</span>
  </div></div>;
}

/** A catalog record (`/<section>/<id>`) or its create form (`/<section>/new`). */
export function RecordSkeleton({ resource: key, isNew }: { resource: CatalogKey; isNew: boolean }) {
  const resource = RESOURCES[key];
  const fields = formFieldSpecs(resource, {});
  if (isNew) return <>
    <SkeletonHeading back={resource.title} title={`New ${resource.singular}`} />
    <div className="record-fit fit-fill"><section className="panel record-editor"><FormSkeleton fields={fields} submit={`Create ${resource.singular}`} /></section></div>
  </>;
  const editable = resource.capabilities.update || resource.capabilities.delete;
  const details = resource.fields.filter(field => !editable || !field.editable);
  const related = resource.related ?? [];
  return <>
    <SkeletonHeading back={resource.title} description={true} />
    <div className={`record-fit fit-fill${editable ? " is-editable" : ""}${related.length ? " has-related" : ""}`}>
      {editable && <section className="panel record-editor">
        {resource.capabilities.update && <FormSkeleton fields={fields} submit="Save changes" />}
        {resource.capabilities.delete && <div className="disclosure delete-zone"><span className="disclosure-toggle">Delete {resource.singular}</span></div>}
      </section>}
      <section className="panel record-meta"><dl className="record-details">{details.map(field => <Fragment key={field.name}><dt>{field.label}</dt><dd>{field.kind === "textarea" ? <pre><T w="50%" /></pre> : <T w="45%" />}</dd></Fragment>)}<dt>ID</dt><dd><GhostId /></dd></dl></section>
      {related.length > 0 && <section className="panel record-related tools-panel"><div className="tabs"><SkeletonTabs tabs={related.map(section => ({ label: section.title, count: true }))} /><div className="tab-panel">
        <SkeletonTableBody headers={RESOURCES[related[0].resource].fields.filter(field => field.list).map(field => field.label)} cells={RESOURCES[related[0].resource].fields.filter(field => field.list).map(() => "text")} rows={5} />
      </div></div></section>}
    </div>
  </>;
}

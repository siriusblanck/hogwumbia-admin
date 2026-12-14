import { notFound } from "next/navigation";
import { TransitionLink as Link } from "@/components/admin-transitions";
import { formFieldSpecs, resourceFor } from "@/lib/admin/catalog/registry";
import { getRecord, loadFormChoices } from "@/lib/admin/catalog/data";
import { recordTitle } from "@/lib/admin/catalog/display";
import { Heading, Empty } from "@/components/ui";
import { Tabs } from "@/components/tabs";
import RecordDetails from "@/components/catalog/record-details";
import RecordTable from "@/components/catalog/record-table";
import RecordForm from "@/components/catalog/record-form";
import RecordDelete from "@/components/catalog/record-delete";
import type { CatalogRow, FormFieldSpec, RelationLabels, Related, Resource } from "@/lib/admin/catalog/types";

type RelatedSection = { related: Related; resource: Resource; rows: CatalogRow[] };

function capitalize(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

/**
 * One screen per record. An editable record shows its form beside the facts the form can't
 * change (no field appears twice); a read-only record shows every field. Related records open
 * in tabs, and any panel that runs long scrolls inside itself, never the page.
 */
export default async function RecordPage({
  params,
  searchParams,
}: {
  params: Promise<{ resource: string; id: string }>;
  searchParams: Promise<{ created?: string }>;
}) {
  const { resource: key, id } = await params;
  const resource = resourceFor(key);
  if (!resource) notFound();

  const record = await getRecord(resource, id);
  if (!record) notFound();
  const { created } = await searchParams;
  const { row, labels, related } = record;

  const choices = resource.capabilities.update ? await loadFormChoices(resource) : {};
  const fields = resource.capabilities.update ? formFieldSpecs(resource, choices) : [];

  return (
    <div className="fit">
      <Link className="text-link" href={`/${resource.key}`}>
        Back to {resource.title}
      </Link>
      <Heading title={recordTitle(resource, row, labels)} description={`${capitalize(resource.singular)} · ${id}`} />
      {created && (
        <p className="notice" role="status">
          Created.
        </p>
      )}
      <RecordBody resource={resource} id={id} row={row} labels={labels} related={related} fields={fields} />
    </div>
  );
}

/** The form beside the facts it can't change (no field twice), then related records in tabs. */
function RecordBody({ resource, id, row, labels, related, fields }: { resource: Resource; id: string; row: CatalogRow; labels: RelationLabels; related: RelatedSection[]; fields: FormFieldSpec[] }) {
  const editable = resource.capabilities.update || resource.capabilities.delete;
  const facts = editable ? resource.fields.filter((field) => !field.editable) : resource.fields;
  return (
      <div className={`record-fit fit-fill${editable ? " is-editable" : ""}${related.length ? " has-related" : ""}`}>
        {editable && (
          <section className="panel record-editor" aria-label={`Edit ${resource.singular}`}>
            {resource.capabilities.update && <RecordForm resourceKey={resource.key} id={id} fields={fields} values={row} submitLabel="Save changes" pendingLabel="Saving…" />}
            {resource.capabilities.delete && <RecordDelete resourceKey={resource.key} id={id} singular={resource.singular} />}
          </section>
        )}
        <section className="panel record-meta" aria-label="Details">
          <RecordDetails resource={resource} row={row} labels={labels} fields={facts} />
        </section>
        {related.length > 0 && (
          <section className="panel record-related tools-panel">
            <Tabs
              label="Related records"
              tabs={related.map((section) => ({
                id: section.related.resource,
                label: `${section.related.title} (${section.rows.length})`,
                content: section.rows.length > 0 ? <RecordTable resource={section.resource} rows={section.rows} labels={labels} /> : <Empty>None yet.</Empty>,
              }))}
            />
          </section>
        )}
      </div>
  );
}

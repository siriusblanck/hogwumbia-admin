import "server-only";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { readAll } from "@/lib/admin/read-all";
import { generationExamples, promptChainSteps, promptChains } from "./resources/prompts";
import { rowSchema, selectColumns } from "./fields";
import { loadLabels } from "./data";
import type { CatalogRow, RelationLabels, Resource } from "./types";

type AdminClient = ReturnType<typeof createAdminClient>;
export type RequestSummary = { total: number; succeeded: number; failed: number; pending: number; latest: string | null };
export type ChainWorkspace = {
  chains: CatalogRow[];
  selected: null | { chain: CatalogRow; steps: CatalogRow[]; examples: CatalogRow[]; requests: RequestSummary };
  labels: RelationLabels;
};

export type ChainLink = { id: string; name: string; active: boolean };

const requestSchema = z.object({ id: z.uuid(), status: z.string(), created_at: z.string() });
const chainLinkSchema = z.object({ id: z.uuid(), name: z.string(), is_active: z.boolean() });
const writerChainSchema = z.object({ id: z.uuid(), character_id: z.uuid().nullable() });

function rows(admin: AdminClient, resource: Resource, chainId: string) {
  return readAll(admin, resource.table, selectColumns(resource), rowSchema(resource), resource.order, { column: "prompt_chain_id", value: chainId }) as unknown as Promise<CatalogRow[]>;
}

function summarize(requests: z.infer<typeof requestSchema>[]): RequestSummary {
  const count = (status: string) => requests.filter((r) => r.status === status).length;
  const latest = requests.reduce<string | null>((max, r) => (max === null || r.created_at > max ? r.created_at : max), null);
  return { total: requests.length, succeeded: count("succeeded"), failed: count("failed"), pending: count("pending"), latest };
}

/** Writer and model names shown on the chain page, taken from the chain and step relations. */
function labelTables() {
  return [promptChains.fields, promptChainSteps.fields].flatMap((fields) =>
    fields.filter((f) => f.relation && f.relation.table !== promptChains.table).map((f) => ({ table: f.relation!.table, labelColumns: f.relation!.labelColumns })));
}

async function loadSelected(admin: AdminClient, chain: CatalogRow) {
  const id = String(chain.id);
  const [steps, examples, requests] = await Promise.all([
    rows(admin, promptChainSteps, id),
    rows(admin, generationExamples, id),
    readAll(admin, "generation_requests", "id,status,created_at", requestSchema, [{ column: "created_at", ascending: false }], { column: "prompt_chain_id", value: id }),
  ]);
  const ordered = [...steps].sort((a, b) => Number(a.step_order) - Number(b.step_order));
  return { chain, steps: ordered, examples, requests: summarize(requests) };
}

/** Every chain, plus everything that belongs to the selected one (the first when `id` is null). */
export async function loadChainWorkspace(id: string | null): Promise<ChainWorkspace> {
  await requireAdmin();
  const admin = createAdminClient();
  const [chains, labels] = await Promise.all([
    readAll(admin, promptChains.table, selectColumns(promptChains), rowSchema(promptChains), promptChains.order) as unknown as Promise<CatalogRow[]>,
    loadLabels(admin, labelTables()),
  ]);
  const wanted = id === null ? chains[0]?.id : z.uuid().safeParse(id).success ? id : undefined;
  const chain = chains.find((c) => c.id === wanted);
  return { chains, selected: chain ? await loadSelected(admin, chain) : null, labels };
}

/** The chain list beside every chain's page, in name order. */
export async function loadChainList(): Promise<ChainLink[]> {
  await requireAdmin();
  const chains = await readAll(createAdminClient(), promptChains.table, "id,name,is_active", chainLinkSchema, promptChains.order);
  return chains.map((chain) => ({ id: chain.id, name: chain.name, active: chain.is_active }));
}

/** Writer id → that writer's chain id, so the overview can open a writer's chain. */
export async function loadWriterChains(): Promise<Record<string, string>> {
  await requireAdmin();
  const chains = await readAll(createAdminClient(), promptChains.table, "id,character_id", writerChainSchema, [{ column: "id", ascending: true }]);
  return Object.fromEntries(chains.filter((c) => c.character_id).map((c) => [c.character_id!, c.id]));
}

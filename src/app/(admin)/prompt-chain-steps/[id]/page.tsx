import { notFound, redirect } from "next/navigation";
import { RESOURCES } from "@/lib/admin/catalog/registry";
import { getRecord } from "@/lib/admin/catalog/data";
// Steps live on their prompt chain's page; an old step address opens that chain.
export default async function ChainStep({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const record = await getRecord(RESOURCES["prompt-chain-steps"], id);
  if (!record) notFound();
  redirect(`/prompt-chains/${record.row.prompt_chain_id}`);
}

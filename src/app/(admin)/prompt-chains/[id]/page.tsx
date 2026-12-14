import { notFound } from "next/navigation";
import { loadChainWorkspace } from "@/lib/admin/catalog/chain-workspace";
import { ChainDetail } from "@/components/prompt-chain-workspace";
export default async function PromptChain({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { selected, labels } = await loadChainWorkspace(id);
  if (!selected) notFound();
  return <ChainDetail selected={selected} labels={labels}/>;
}

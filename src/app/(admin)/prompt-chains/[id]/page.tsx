import { notFound } from "next/navigation";
import { loadChainWorkspace } from "@/lib/admin/catalog/chain-workspace";
import PromptChainWorkspace from "@/components/prompt-chain-workspace";
export default async function PromptChain({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const workspace = await loadChainWorkspace(id);
  if (!workspace.selected) notFound();
  return <PromptChainWorkspace workspace={workspace}/>;
}

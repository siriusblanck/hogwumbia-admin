import { loadChainWorkspace } from "@/lib/admin/catalog/chain-workspace";
import PromptChainWorkspace from "@/components/prompt-chain-workspace";
export default async function PromptChains() {
  return <PromptChainWorkspace workspace={await loadChainWorkspace(null)}/>;
}

import { loadChainWorkspace } from "@/lib/admin/catalog/chain-workspace";
import { ChainDetail } from "@/components/prompt-chain-workspace";
export default async function PromptChains() {
  const { selected, labels } = await loadChainWorkspace(null);
  return selected ? <ChainDetail selected={selected} labels={labels}/> : null;
}

import { loadChainList } from "@/lib/admin/catalog/chain-workspace";
import { ChainsFrame } from "@/components/prompt-chain-workspace";
// A layout, so the chain list stays mounted while each chain's page (its detail) changes.
export default async function PromptChainsLayout({ children }: { children: React.ReactNode }) {
  return <ChainsFrame chains={await loadChainList()}>{children}</ChainsFrame>;
}

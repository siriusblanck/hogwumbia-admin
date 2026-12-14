"use client";
import { useSelectedLayoutSegment } from "next/navigation";
import { TransitionLink, useAdminNavigation } from "./admin-transitions";
import { isChainPage } from "@/lib/admin/navigation";
import type { ChainLink } from "@/lib/admin/catalog/chain-workspace";

/**
 * The chain list lives in the prompt-chains layout, so it stays mounted (scroll and focus kept)
 * while another chain's detail loads. The chain you picked is marked at once; otherwise the
 * route's chain is, or the first chain on the index.
 */
export function ChainList({ chains }: { chains: ChainLink[] }) {
  const { pending, pathname } = useAdminNavigation();
  const segment = useSelectedLayoutSegment();
  const target = (pending && isChainPage(pathname) ? pathname.split("/")[2] : segment) ?? chains[0]?.id;
  return <nav className="panel chain-list" aria-label="Prompt chains">{chains.map(chain => (
    <TransitionLink key={chain.id} href={`/prompt-chains/${chain.id}`} aria-current={chain.id === target ? "page" : undefined}><strong>{chain.name}</strong>{!chain.active && <small>Inactive</small>}</TransitionLink>
  ))}</nav>;
}

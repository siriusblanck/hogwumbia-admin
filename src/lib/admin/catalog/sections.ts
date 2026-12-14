export const CATALOG_SECTIONS = [
  { key: "prompt-chains", title: "Prompt chains", singular: "prompt chain", group: "Prompts" },
  { key: "prompt-chain-steps", title: "Chain steps", singular: "chain step", group: "Prompts", mergedInto: "prompt-chains" },
  { key: "prompt-chain-mix", title: "Chain mix", singular: "mix entry", group: "Prompts", mergedInto: "prompt-chains" },
  { key: "generation-examples", title: "Examples", singular: "example", group: "Prompts" },
  { key: "terms", title: "Terms", singular: "term", group: "Prompts" },
  { key: "generation-requests", title: "Generation requests", singular: "request", group: "Activity" },
  { key: "llm-responses", title: "LLM responses", singular: "response", group: "Activity" },
  { key: "llm-providers", title: "LLM providers", singular: "provider", group: "Models" },
  { key: "llm-models", title: "LLM models", singular: "model", group: "Models" },
  { key: "allowed-signup-domains", title: "Signup domains", singular: "domain", group: "Access" },
  { key: "whitelisted-emails", title: "Email whitelist", singular: "email address", group: "Access" },
] as const;

export type CatalogSection = (typeof CATALOG_SECTIONS)[number];

/** Sidebar sections: a section merged into another page is reached from that page instead. */
export const NAV_SECTIONS = CATALOG_SECTIONS.filter((section) => !("mergedInto" in section));
export type CatalogKey = CatalogSection["key"];

export function catalogSection(key: string): CatalogSection | null {
  return CATALOG_SECTIONS.find((section) => section.key === key) ?? null;
}

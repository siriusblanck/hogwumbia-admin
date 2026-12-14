/* Behavior inventory (admin walkthrough, December 2026):
 * Authorization: loadMediaVotes, loadChainWorkspace and loadWriterChains call requireAdmin
 *                before creating the privileged client; denial never touches it.
 * loadMediaVotes: an invalid id returns [] without a query; votes are filtered by post,
 *                 newest first, with the voter's name and house; only the voters' profiles
 *                 are read; a nameless profile reads "Profile incomplete" and a missing one
 *                 is flagged removed; a profile read error fails with a friendly message.
 * profileActivity: unknown id returns null; a member's posts (newest first) and votes
 *                  (newest first, with the post they rated, or null once it is gone).
 * loadChainWorkspace: no id selects the first chain; an unknown or malformed id selects
 *                     nothing; the selected chain carries its steps in order, examples and
 *                     a request summary, plus labels for writers and models; the mix is
 *                     not read (the page no longer shows it).
 * loadWriterChains: maps each writer to their chain; chains without a writer are skipped.
 * statistics: each writer keeps its id so the overview can link it to its chain.
 * Redirects: old Votes, Chain steps and Chain mix addresses land on the merged pages.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
const h = vi.hoisted(() => ({ requireAdmin: vi.fn(), admin: vi.fn() }));
vi.mock("@/lib/auth", () => ({ requireAdmin: h.requireAdmin }));
vi.mock("@/lib/supabase/admin", () => ({ createAdminClient: h.admin }));

import { loadMediaVotes, type Snapshot } from "@/lib/admin/data";
import { profileActivity } from "@/lib/admin/profile-activity";
import { loadChainList, loadChainWorkspace, loadWriterChains } from "@/lib/admin/catalog/chain-workspace";
import { statistics } from "@/lib/admin/statistics";
import nextConfig from "../next.config";

const chainA = "c270c3da-f5b1-47dd-8e21-b76703c91c2f";
const chainB = "892c1fff-2698-4c28-bffd-8f1eb5df182b";
const writerA = "1b6a0a0a-1111-4a2b-9c3d-abcdefabcdef";
const modelId = "2c7b1b1b-2222-4b3c-8d4e-bcdefabcdef0";
const voterA = "3d8c2c2c-3333-4c4d-9e5f-cdefabcdef01";
const voterB = "4e9d3d3d-4444-4d5e-8f60-defabcdef012";
const postId = "5fae4e4e-5555-4e6f-9071-efabcdef0123";

let currentTable: string;
let eqCalls: { table: string; column: string; value: unknown }[];
let pages: Record<string, unknown[]>;
let inCalls: { table: string; column: string; values: unknown[] }[];
let inError: unknown;

beforeEach(() => {
  vi.clearAllMocks();
  h.requireAdmin.mockResolvedValue({ user: { id: voterA }, profile: {}, supabase: {} });
  eqCalls = [];
  inCalls = [];
  inError = null;
  pages = {};
  const db: Record<string, ReturnType<typeof vi.fn>> = {};
  db.from = vi.fn((table: string) => { currentTable = table; return db; });
  db.select = vi.fn(() => db);
  db.eq = vi.fn((column: string, value: unknown) => { eqCalls.push({ table: currentTable, column, value }); return db; });
  db.order = vi.fn(() => db);
  db.range = vi.fn(async () => {
    const rows = pages[currentTable] ?? [];
    const filters = eqCalls.filter((call) => call.table === currentTable);
    const last = filters[filters.length - 1];
    return { data: last ? rows.filter((row) => (row as Record<string, unknown>)[last.column] === last.value) : rows, error: null };
  });
  db.in = vi.fn(async (column: string, values: unknown[]) => {
    inCalls.push({ table: currentTable, column, values });
    const rows = (pages[currentTable] ?? []).filter((row) => values.includes((row as Record<string, unknown>)[column]));
    return inError ? { data: null, error: inError } : { data: rows, error: null };
  });
  h.admin.mockReturnValue(db);
});

describe("authorization", () => {
  it.each([
    ["loadMediaVotes", () => loadMediaVotes(postId)],
    ["loadChainWorkspace", () => loadChainWorkspace(null)],
    ["loadWriterChains", () => loadWriterChains()],
    ["loadChainList", () => loadChainList()],
  ])("%s never touches the privileged client after auth denial", async (_name, call) => {
    h.requireAdmin.mockRejectedValueOnce(new Error("denied"));
    await expect(call()).rejects.toThrow("denied");
    expect(h.admin).not.toHaveBeenCalled();
  });
});

describe("loadMediaVotes", () => {
  it("returns no votes for a malformed id without a query", async () => {
    expect(await loadMediaVotes("not-a-uuid")).toEqual([]);
    expect(h.admin).not.toHaveBeenCalled();
  });

  it("lists the post's voters newest first, reading only their profiles", async () => {
    pages.votes = [
      { generation_id: postId, voter_id: voterA, value: 1, created_at: "2026-12-01T10:00:00Z" },
      { generation_id: postId, voter_id: voterB, value: -1, created_at: "2026-12-02T10:00:00Z" },
      { generation_id: postId, voter_id: chainA, value: 1, created_at: "2026-11-30T10:00:00Z" },
    ];
    pages.profiles = [
      { id: voterA, first_name: "Ada", last_name: "Lovelace", house: "ravenclaw" },
      { id: chainA, first_name: null, last_name: null, house: null },
      { id: chainB, first_name: "Not", last_name: "Voting", house: "slytherin" },
    ];
    const voters = await loadMediaVotes(postId);
    expect(eqCalls).toContainEqual({ table: "votes", column: "generation_id", value: postId });
    expect(inCalls).toEqual([{ table: "profiles", column: "id", values: [voterB, voterA, chainA] }]);
    expect(voters).toEqual([
      { voterId: voterB, name: "Removed member", house: null, value: -1, createdAt: "2026-12-02T10:00:00Z", removed: true },
      { voterId: voterA, name: "Ada Lovelace", house: "ravenclaw", value: 1, createdAt: "2026-12-01T10:00:00Z", removed: false },
      { voterId: chainA, name: "Profile incomplete", house: null, value: 1, createdAt: "2026-11-30T10:00:00Z", removed: false },
    ]);
  });

  it("skips the profile read when nobody has voted", async () => {
    expect(await loadMediaVotes(postId)).toEqual([]);
    expect(inCalls).toEqual([]);
  });

  it("fails with a friendly message when the voters' profiles can't be read", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    pages.votes = [{ generation_id: postId, voter_id: voterA, value: 1, created_at: "2026-12-01T10:00:00Z" }];
    inError = { code: "500", message: "private detail" };
    await expect(loadMediaVotes(postId)).rejects.toThrow("The votes could not be loaded.");
    expect(log).toHaveBeenCalledWith("Admin voter read failed", { table: "profiles", code: "500" });
    log.mockRestore();
  });
});

const media = (id: string, author: string, created: string) => ({
  id, author_id: author, author_display: "Ada L.", house: "ravenclaw", character_id: writerA, owl_post_id: chainA,
  owl_post_date: created.slice(0, 10), caption: `Caption ${id.slice(0, 4)}`, image_path: `${author}/${id}.png`, image_alt: null,
  user_twist: null, caption_prompt: "p", image_prompt: "p", caption_model: "m", image_model: "m", upvotes: 1, downvotes: 0, score: 1, created_at: created,
});

describe("profileActivity", () => {
  const snapshot: Snapshot = {
    profiles: [{ id: voterA, first_name: "Ada", last_name: "Lovelace", house: "ravenclaw", is_superadmin: false, created_at: "2026-10-01T00:00:00Z" }],
    media: [media(postId, voterA, "2026-12-01T00:00:00Z"), media(chainB, voterA, "2026-12-03T00:00:00Z"), media(chainA, voterB, "2026-12-02T00:00:00Z")],
    votes: [
      { generation_id: chainA, voter_id: voterA, value: 1, created_at: "2026-12-02T12:00:00Z" },
      { generation_id: writerA, voter_id: voterA, value: -1, created_at: "2026-12-04T12:00:00Z" },
      { generation_id: postId, voter_id: voterB, value: 1, created_at: "2026-12-05T12:00:00Z" },
    ],
    writers: [],
  };

  it("returns null for an unknown member", () => expect(profileActivity(snapshot, voterB)).toBeNull());

  it("collects the member's posts and votes, newest first", () => {
    const activity = profileActivity(snapshot, voterA)!;
    expect(activity.profile.first_name).toBe("Ada");
    expect(activity.posts.map((post) => post.id)).toEqual([chainB, postId]);
    expect(activity.votes.map((vote) => [vote.value, vote.post?.id ?? null])).toEqual([[-1, null], [1, chainA]]);
  });
});

const chainRow = (id: string, name: string, character: string | null) => ({ id, name, character_id: character, description: "Writes posts.", is_active: true, created_at: "2026-10-29T00:00:00Z" });

describe("loadChainWorkspace", () => {
  beforeEach(() => {
    pages.prompt_chains = [chainRow(chainA, "Albus Dumbledore's Owl Post", writerA), chainRow(chainB, "Luna Lovegood's Owl Post", null)];
    pages.prompt_chain_steps = [
      { id: voterB, prompt_chain_id: chainA, step_order: 2, title: "Illustration", llm_model_id: modelId, instructions: "Paint it.", created_at: "2026-10-29T00:00:00Z" },
      { id: voterA, prompt_chain_id: chainA, step_order: 1, title: "Caption", llm_model_id: modelId, instructions: "Write it.", created_at: "2026-10-29T00:00:00Z" },
    ];
    pages.generation_examples = [{ id: postId, prompt_chain_id: chainA, scene: "Hall", twist: null, caption: "Ten points.", notes: null, is_active: true, created_at: "2026-10-29T00:00:00Z", updated_at: "2026-10-29T00:00:00Z" }];
    pages.generation_requests = [
      { id: voterA, prompt_chain_id: chainA, status: "succeeded", created_at: "2026-12-02T00:00:00Z" },
      { id: voterB, prompt_chain_id: chainA, status: "failed", created_at: "2026-12-03T00:00:00Z" },
    ];
    pages.characters = [{ id: writerA, name: "Albus Dumbledore" }];
    pages.llm_models = [{ id: modelId, name: "Gemini text" }];
  });

  it("selects the first chain when no id is given, with everything that belongs to it", async () => {
    const workspace = await loadChainWorkspace(null);
    expect(workspace.chains.map((chain) => chain.name)).toEqual(["Albus Dumbledore's Owl Post", "Luna Lovegood's Owl Post"]);
    const selected = workspace.selected!;
    expect(selected.chain.id).toBe(chainA);
    expect(selected.steps.map((step) => step.title)).toEqual(["Caption", "Illustration"]);
    expect(selected.examples.map((example) => example.caption)).toEqual(["Ten points."]);
    expect(selected.requests).toEqual({ total: 2, succeeded: 1, failed: 1, pending: 0, latest: "2026-12-03T00:00:00Z" });
    expect(workspace.labels.characters?.[writerA]).toBe("Albus Dumbledore");
    expect(workspace.labels.llm_models?.[modelId]).toBe("Gemini text");
    expect(Object.keys(selected)).toEqual(["chain", "steps", "examples", "requests"]);
    expect(eqCalls.map((call) => call.table)).not.toContain("prompt_chain_mix");
  });

  it("selects the requested chain, and nothing for unknown or malformed ids", async () => {
    expect((await loadChainWorkspace(chainB)).selected?.chain.id).toBe(chainB);
    expect((await loadChainWorkspace(postId)).selected).toBeNull();
    expect((await loadChainWorkspace("new")).selected).toBeNull();
  });
});

describe("loadChainList", () => {
  it("lists every chain's id, name and whether it is active", async () => {
    pages.prompt_chains = [chainRow(chainA, "Albus Dumbledore's Owl Post", writerA), { ...chainRow(chainB, "Luna Lovegood's Owl Post", null), is_active: false }];
    expect(await loadChainList()).toEqual([
      { id: chainA, name: "Albus Dumbledore's Owl Post", active: true },
      { id: chainB, name: "Luna Lovegood's Owl Post", active: false },
    ]);
  });
});

describe("loadWriterChains", () => {
  it("maps writers to their chains and skips chains without a writer", async () => {
    pages.prompt_chains = [{ id: chainA, character_id: writerA }, { id: chainB, character_id: null }];
    expect(await loadWriterChains()).toEqual({ [writerA]: chainA });
  });
});

describe("statistics", () => {
  it("keeps each writer's id", () => {
    const data: Snapshot = { profiles: [], media: [media(postId, voterA, "2026-12-01T00:00:00Z")], votes: [], writers: [{ id: writerA, name: "Albus Dumbledore", is_active: true }] };
    expect(statistics(data, new Date("2026-12-02T12:00:00Z")).writers).toEqual([{ id: writerA, name: "Albus Dumbledore", count: 1, points: 1 }]);
  });
});

describe("redirects", () => {
  it("sends the old Votes, Chain steps and Chain mix addresses to the merged pages, without caching the move", async () => {
    expect(await nextConfig.redirects?.()).toEqual([
      { source: "/votes", destination: "/media/votes", permanent: false },
      { source: "/prompt-chain-steps", destination: "/prompt-chains", permanent: false },
      { source: "/prompt-chain-mix", destination: "/prompt-chains", permanent: false },
      { source: "/prompt-chain-mix/:id", destination: "/prompt-chains/:id", permanent: false },
    ]);
  });
});

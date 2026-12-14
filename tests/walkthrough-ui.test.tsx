// @vitest-environment jsdom
/* Behavior inventory (admin walkthrough, December 2026):
 * Fit: the reworked pages render inside one `.fit` root so desktop layouts hold one screen.
 * No icons: no page renders arrow, check, chevron or pictogram glyphs; votes read "n up · n down".
 * Overview: each writer with a chain opens it (initial and rank stay out of the link's name);
 *           a writer without a chain is plain text; "View votes" opens the media library's votes.
 * Media library: Posts | Votes & ratings tabs; search matches an author's profile ID.
 * Votes (in the media library): member names open their profile; captions open the post;
 *                                a nameless member reads "Profile incomplete", as on Profiles.
 * Post editor: Edit | Votes (n) | Prompts tabs, arrow keys move between tabs, a half-typed
 *              caption survives a look at another tab, voters link to profiles (removed ones
 *              don't), a failed votes read leaves the editor working (redirects still pass
 *              through), and a missing post is not found.
 * Profiles: each member opens a profile page with details, options that filter the media
 *           library by their ID, and tabs for their posts and votes; unknown IDs are not found.
 * Prompt chains: one page per chain lists every chain (current one marked) with its steps,
 *                examples and requests, and no mix card;
 *                an empty catalog says so; old chain-step addresses redirect to their chain.
 * Catalog records: one screen. An editable record shows its form (fields in a two-column grid,
 *                  three-line text areas) beside only the facts the form can't change, plus delete;
 *                  related records open in tabs; a read-only record shows every field.
 */
import type { ReactNode } from "react";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RESOURCES } from "@/lib/admin/catalog/registry";
import type { ChainWorkspace } from "@/lib/admin/catalog/chain-workspace";
import type { Snapshot } from "@/lib/admin/data";

const h = vi.hoisted(() => ({
  snapshot: vi.fn(), media: vi.fn(), voters: vi.fn(), workspace: vi.fn(), writerChains: vi.fn(), chainList: vi.fn(), getRecord: vi.fn(), choices: vi.fn(), segment: null as string | null,
  notFound: vi.fn(() => { throw new Error("not-found"); }),
  redirect: vi.fn((path: string) => { throw new Error(`redirect:${path}`); }),
  rethrow: (error: unknown) => { if (error instanceof Error && /^(redirect|not-found)/.test(error.message)) throw error; },
}));
vi.mock("@/lib/admin/data", () => ({ loadSnapshot: h.snapshot, loadMedia: h.media, loadMediaVotes: h.voters, mediaUrl: (path: string) => `https://cdn.example/${path}` }));
vi.mock("@/lib/admin/catalog/chain-workspace", () => ({ loadChainWorkspace: h.workspace, loadWriterChains: h.writerChains, loadChainList: h.chainList }));
vi.mock("@/lib/admin/catalog/data", () => ({ getRecord: h.getRecord, loadFormChoices: h.choices }));
vi.mock("next/navigation", () => ({ notFound: h.notFound, redirect: h.redirect, unstable_rethrow: h.rethrow, useSelectedLayoutSegment: () => h.segment }));
// eslint-disable-next-line @next/next/no-img-element -- a plain stand-in for next/image in tests
vi.mock("next/image", () => ({ default: ({ src, alt }: { src: string; alt: string }) => <img src={src} alt={alt} /> }));
vi.mock("@/components/admin-transitions", () => ({
  TransitionLink: ({ href, children, ...props }: { href: string; children: ReactNode }) => <a href={href} {...props}>{children}</a>,
  useAdminNavigation: () => ({ pending: false, pathname: "/", navigate: vi.fn() }),
}));
vi.mock("@/app/(admin)/media/actions", () => ({ createMedia: vi.fn(), updateMedia: vi.fn(), deleteMedia: vi.fn() }));
vi.mock("@/app/(admin)/[resource]/actions", () => ({ saveRecord: vi.fn(), deleteRecord: vi.fn() }));

import Overview from "@/app/(admin)/page";
import Library from "@/app/(admin)/media/page";
import MediaVotes from "@/app/(admin)/media/votes/page";
import Edit from "@/app/(admin)/media/[id]/page";
import Profiles from "@/app/(admin)/profiles/page";
import ProfilePage from "@/app/(admin)/profiles/[id]/page";
import PromptChains from "@/app/(admin)/prompt-chains/page";
import PromptChain from "@/app/(admin)/prompt-chains/[id]/page";
import ChainsLayout from "@/app/(admin)/prompt-chains/layout";
import ChainStep from "@/app/(admin)/prompt-chain-steps/[id]/page";
import RecordPage from "@/app/(admin)/[resource]/[id]/page";

const ada = "c270c3da-f5b1-47dd-8e21-b76703c91c2f";
const ben = "892c1fff-2698-4c28-bffd-8f1eb5df182b";
const writer = "1b6a0a0a-1111-4a2b-9c3d-abcdefabcdef";
const turnstile = "5fae4e4e-5555-4e6f-9071-efabcdef0123";
const halal = "6fbf5f5f-6666-4f70-8182-fabcdef01234";
const chainA = "7ac06a6a-7777-4a81-9293-abcdef012345";
const chainB = "8bd17b7b-8888-4b92-a3a4-bcdef0123456";
const model = "9ce28c8c-9999-4ca3-b4b5-cdef01234567";
const example = "ade39d9d-aaaa-4db4-85c6-def012345678";

const profile = (id: string, first: string, house: string, admin = false) => ({ id, first_name: first, last_name: "Test", house, is_superadmin: admin, created_at: "2026-10-01T12:00:00Z" });
const post = (id: string, author: string, caption: string, created: string) => ({
  id, author_id: author, author_display: `${caption} author`, house: "ravenclaw", character_id: writer, owl_post_id: chainA,
  owl_post_date: created.slice(0, 10), caption, image_path: `${author}/${id}.png`, image_alt: null, user_twist: null,
  caption_prompt: "Caption prompt text", image_prompt: "Image prompt text", caption_model: "text-model", image_model: "image-model",
  upvotes: 1, downvotes: 0, score: 1, created_at: created,
});
const snapshot: Snapshot = {
  profiles: [profile(ada, "Ada", "ravenclaw"), profile(ben, "Ben", "gryffindor", true)],
  media: [post(turnstile, ada, "Turnstile drama", "2026-12-01T12:00:00Z"), post(halal, ben, "Halal cart hero", "2026-12-02T12:00:00Z")],
  votes: [
    { generation_id: turnstile, voter_id: ben, value: 1, created_at: "2026-12-03T12:00:00Z" },
    { generation_id: halal, voter_id: ada, value: -1, created_at: "2026-12-04T12:00:00Z" },
  ],
  writers: [{ id: writer, name: "Albus Dumbledore", is_active: true }],
};
const none = () => Promise.resolve({});

beforeEach(() => {
  vi.clearAllMocks();
  h.snapshot.mockResolvedValue(snapshot);
  h.writerChains.mockResolvedValue({ [writer]: chainA });
});
afterEach(cleanup);

const ICONS = /[\u2190-\u21FF\u2300-\u23FF\u2600-\u27BF\u2B00-\u2BFF]|\+ /u;
const expectNoIcons = (container: HTMLElement) => expect(container.textContent).not.toMatch(ICONS);

describe("overview", () => {
  it("fits one screen and opens each writer's prompt chain", async () => {
    const { container } = render(await Overview());
    expect(container.querySelector(".fit")).not.toBeNull();
    expect(screen.getByRole("link", { name: /^Albus Dumbledore/ }).getAttribute("href")).toBe(`/prompt-chains/${chainA}`);
    expect(screen.getByRole("link", { name: "View votes" }).getAttribute("href")).toBe("/media/votes");
    expectNoIcons(container);
  });

  it("shows a writer without a chain as plain text", async () => {
    h.writerChains.mockResolvedValue({});
    render(await Overview());
    expect(screen.queryByRole("link", { name: /Albus Dumbledore/ })).toBeNull();
    expect(screen.getByText("Albus Dumbledore")).toBeTruthy();
  });
});

describe("media library", () => {
  it("shows Posts and Votes & ratings as tabs of one library", async () => {
    const { container } = render(await Library({ searchParams: none() }));
    expect(container.querySelector(".fit")).not.toBeNull();
    expect(screen.getAllByText("1 up · 0 down")).toHaveLength(2);
    expectNoIcons(container);
    const views = screen.getByRole("navigation", { name: "Media library views" });
    expect(within(views).getByRole("link", { name: "Posts" }).getAttribute("aria-current")).toBe("page");
    expect(within(views).getByRole("link", { name: "Votes & ratings" }).getAttribute("href")).toBe("/media/votes");
  });

  it("finds a member's posts by their profile ID", async () => {
    render(await Library({ searchParams: Promise.resolve({ q: ada }) }));
    expect(screen.getByRole("link", { name: "Turnstile drama" })).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Halal cart hero" })).toBeNull();
  });

  it("lists votes under the Votes & ratings tab, linking members and posts", async () => {
    const { container } = render(await MediaVotes({ searchParams: none() }));
    expectNoIcons(container);
    const views = screen.getByRole("navigation", { name: "Media library views" });
    expect(within(views).getByRole("link", { name: "Votes & ratings" }).getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("link", { name: "Ben Test" }).getAttribute("href")).toBe(`/profiles/${ben}`);
    expect(screen.getByRole("link", { name: "Turnstile drama" }).getAttribute("href")).toBe(`/media/${turnstile}`);
  });

  it("names a member without a name the same way Profiles does", async () => {
    h.snapshot.mockResolvedValue({ ...snapshot, profiles: [profile(ada, "Ada", "ravenclaw"), { ...profile(ben, "Ben", "gryffindor"), first_name: null, last_name: null }] });
    render(await MediaVotes({ searchParams: none() }));
    expect(screen.getByRole("link", { name: "Profile incomplete" }).getAttribute("href")).toBe(`/profiles/${ben}`);
  });
});

describe("post editor", () => {
  beforeEach(() => {
    h.media.mockResolvedValue(snapshot.media[0]);
    h.voters.mockResolvedValue([{ voterId: ben, name: "Ben Test", house: "gryffindor", value: 1, createdAt: "2026-12-03T12:00:00Z", removed: false }]);
  });
  const open = async () => render(await Edit({ params: Promise.resolve({ id: turnstile }), searchParams: none() }));

  it("keeps editing, votes and prompts in tabs on one screen", async () => {
    const { container } = await open();
    expect(container.querySelector(".fit")).not.toBeNull();
    expectNoIcons(container);
    const tabs = screen.getByRole("tablist", { name: "Post tools" });
    expect(within(tabs).getAllByRole("tab").map((tab) => tab.textContent)).toEqual(["Edit", "Votes (1)", "Prompts"]);
    expect(screen.getByLabelText("Caption")).toBeTruthy();
    fireEvent.click(within(tabs).getByRole("tab", { name: "Votes (1)" }));
    const panel = screen.getByRole("tabpanel");
    expect(within(panel).getByRole("link", { name: "Ben Test" }).getAttribute("href")).toBe(`/profiles/${ben}`);
    expect(within(panel).getByText("Upvote")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Back to Media library" }).getAttribute("href")).toBe("/media");
    expect(screen.getByText("1 up · 0 down · 1 net point")).toBeTruthy();
    fireEvent.click(within(tabs).getByRole("tab", { name: "Prompts" }));
    expect(within(screen.getByRole("tabpanel")).getByText("Caption prompt text")).toBeTruthy();
  });

  it("moves between tabs with the arrow keys", async () => {
    await open();
    const edit = screen.getByRole("tab", { name: "Edit" });
    fireEvent.keyDown(edit, { key: "ArrowRight" });
    const votes = screen.getByRole("tab", { name: "Votes (1)" });
    expect(votes.getAttribute("aria-selected")).toBe("true");
    expect(document.activeElement).toBe(votes);
    fireEvent.keyDown(votes, { key: "ArrowLeft" });
    fireEvent.keyDown(screen.getByRole("tab", { name: "Edit" }), { key: "ArrowLeft" });
    expect(screen.getByRole("tab", { name: "Prompts" }).getAttribute("aria-selected")).toBe("true");
  });

  it("keeps a half-typed caption when you look at another tab", async () => {
    await open();
    fireEvent.change(screen.getByLabelText("Caption"), { target: { value: "A better caption" } });
    fireEvent.click(screen.getByRole("tab", { name: "Votes (1)" }));
    fireEvent.click(screen.getByRole("tab", { name: "Edit" }));
    expect((screen.getByLabelText("Caption") as HTMLTextAreaElement).value).toBe("A better caption");
  });

  it("shows a removed voter without a link", async () => {
    h.voters.mockResolvedValue([{ voterId: ben, name: "Removed member", house: null, value: -1, createdAt: "2026-12-03T12:00:00Z", removed: true }]);
    await open();
    fireEvent.click(screen.getByRole("tab", { name: "Votes (1)" }));
    const panel = screen.getByRole("tabpanel");
    expect(within(panel).getByText("Removed member")).toBeTruthy();
    expect(within(panel).queryByRole("link")).toBeNull();
  });

  it("keeps the editor working when the votes can't be loaded", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    h.voters.mockRejectedValue(new Error("The votes could not be loaded."));
    await open();
    expect(log).toHaveBeenCalledWith("Post votes unavailable", { id: turnstile });
    expect(screen.getByLabelText("Caption")).toBeTruthy();
    fireEvent.click(screen.getByRole("tab", { name: "Votes" }));
    expect(within(screen.getByRole("tabpanel")).getByRole("alert").textContent).toContain("Votes could not be loaded.");
    log.mockRestore();
  });

  it("still sends a signed-out admin to sign in when the votes read redirects", async () => {
    h.voters.mockRejectedValue(new Error("redirect:/login"));
    await expect(Edit({ params: Promise.resolve({ id: turnstile }), searchParams: none() })).rejects.toThrow("redirect:/login");
  });

  it("is not found for a missing post", async () => {
    h.media.mockResolvedValue(null);
    await expect(Edit({ params: Promise.resolve({ id: turnstile }), searchParams: none() })).rejects.toThrow("not-found");
  });
});

describe("profiles", () => {
  it("opens each member's profile from the list", async () => {
    render(await Profiles({ searchParams: none() }));
    expect(screen.getByRole("link", { name: "Ada Test" }).getAttribute("href")).toBe(`/profiles/${ada}`);
  });

  it("shows a member's details, options and activity", async () => {
    const { container } = render(await ProfilePage({ params: Promise.resolve({ id: ada }) }));
    expect(container.querySelector(".fit")).not.toBeNull();
    expect(screen.getByRole("heading", { level: 1, name: "Ada Test" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Find their posts" }).getAttribute("href")).toBe(`/media?q=${ada}`);
    expect(screen.getByRole("link", { name: "Find their votes" }).getAttribute("href")).toBe(`/media/votes?q=${ada}`);
    const tabs = screen.getByRole("tablist", { name: "Member activity" });
    expect(within(tabs).getAllByRole("tab").map((tab) => tab.textContent)).toEqual(["Posts (1)", "Votes cast (1)"]);
    expect(within(screen.getByRole("tabpanel")).getByRole("link", { name: /Turnstile drama/ }).getAttribute("href")).toBe(`/media/${turnstile}`);
    fireEvent.click(within(tabs).getByRole("tab", { name: "Votes cast (1)" }));
    const votes = screen.getByRole("tabpanel");
    expect(within(votes).getByText("Downvote")).toBeTruthy();
    expect(screen.getByRole("link", { name: "Back to Profiles" }).getAttribute("href")).toBe("/profiles");
    expectNoIcons(container);
    expect(within(votes).getByRole("link", { name: "Halal cart hero" }).getAttribute("href")).toBe(`/media/${halal}`);
  });

  it("is not found for an unknown member", async () => {
    await expect(ProfilePage({ params: Promise.resolve({ id: writer }) })).rejects.toThrow("not-found");
  });
});

const chain = (id: string, name: string, character: string | null, active: boolean) => ({ id, name, character_id: character, description: "Writes posts.", is_active: active, created_at: "2026-10-29T00:00:00Z" });
const workspace = (): ChainWorkspace => ({
  chains: [chain(chainA, "Albus Dumbledore's Owl Post", writer, true), chain(chainB, "Luna Lovegood's Owl Post", null, false)],
  selected: {
    chain: chain(chainA, "Albus Dumbledore's Owl Post", writer, true),
    steps: [
      { id: ada, prompt_chain_id: chainA, step_order: 1, title: "Caption", llm_model_id: model, instructions: "Write it.", created_at: "2026-10-29T00:00:00Z" },
      { id: ben, prompt_chain_id: chainA, step_order: 2, title: "Illustration", llm_model_id: model, instructions: "Paint it.", created_at: "2026-10-29T00:00:00Z" },
    ],
    examples: [{ id: example, prompt_chain_id: chainA, scene: "Hall", twist: null, caption: "Ten points.", notes: null, is_active: true, created_at: "2026-10-29T00:00:00Z", updated_at: "2026-10-29T00:00:00Z" }],
    requests: { total: 2, succeeded: 1, failed: 1, pending: 0, latest: "2026-12-03T00:00:00Z" },
  },
  labels: { characters: { [writer]: "Albus Dumbledore" }, llm_models: { [model]: "Gemini text" } },
});

const chainLinks = [{ id: chainA, name: "Albus Dumbledore's Owl Post", active: true }, { id: chainB, name: "Luna Lovegood's Owl Post", active: false }];

describe("prompt chains", () => {
  beforeEach(() => { h.chainList.mockResolvedValue(chainLinks); });
  /** The layout keeps the chain list; the page under it is only the chosen chain's detail. */
  const openChain = async (page: ReactNode) => render(await ChainsLayout({ children: page }));

  it("keeps a chain's steps, examples and requests on one page, with no mix card", async () => {
    h.workspace.mockResolvedValue(workspace());
    h.segment = chainA;
    const { container } = await openChain(await PromptChain({ params: Promise.resolve({ id: chainA }) }));
    expect(container.querySelector(".chain-workspace > .chain-list + .sr-only + .local-frame.chain-frame > .chain-detail")).not.toBeNull();
    expect(h.workspace).toHaveBeenCalledWith(chainA);
    expect(container.querySelector(".fit")).not.toBeNull();
    const list = screen.getByRole("navigation", { name: "Prompt chains" });
    expect(within(list).getByRole("link", { name: /Albus Dumbledore's Owl Post/ }).getAttribute("aria-current")).toBe("page");
    expect(within(list).getByRole("link", { name: /Luna Lovegood's Owl Post/ }).getAttribute("href")).toBe(`/prompt-chains/${chainB}`);
    expect(screen.getByRole("heading", { level: 2, name: "Albus Dumbledore's Owl Post" })).toBeTruthy();
    expect(screen.getByText("Write it.")).toBeTruthy();
    expect(screen.getByText("Paint it.")).toBeTruthy();
    expect(screen.getAllByText("Gemini text")).toHaveLength(2);
    expect(screen.queryByRole("heading", { name: "Mix" })).toBeNull();
    expect(screen.queryByLabelText("Weight")).toBeNull();
    expect(container.querySelector("form")).toBeNull();
    expect(screen.getByRole("link", { name: "Ten points." }).getAttribute("href")).toBe(`/generation-examples/${example}`);
    expect(screen.getByRole("link", { name: "Add example" }).getAttribute("href")).toBe("/generation-examples/new");
    expectNoIcons(container);
    expect(screen.getByText("2 total · 1 succeeded · 1 failed")).toBeTruthy();
    expect(screen.getByRole("link", { name: "View requests" }).getAttribute("href")).toBe(`/generation-requests?${new URLSearchParams({ q: "Albus Dumbledore's Owl Post" })}`);
  });

  it("opens on the first chain and says when there are none", async () => {
    h.workspace.mockResolvedValue(workspace());
    h.segment = null;
    await openChain(await PromptChains());
    expect(h.workspace).toHaveBeenCalledWith(null);
    expect(screen.getByRole("link", { name: /Albus Dumbledore's Owl Post/ }).getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("heading", { level: 2, name: "Albus Dumbledore's Owl Post" })).toBeTruthy();
    cleanup();
    h.chainList.mockResolvedValue([]);
    h.workspace.mockResolvedValue({ ...workspace(), chains: [], selected: null });
    await openChain(await PromptChains());
    expect(screen.getByText("No prompt chains yet.")).toBeTruthy();
  });

  it("is not found for an unknown chain", async () => {
    h.workspace.mockResolvedValue({ ...workspace(), selected: null });
    await expect(PromptChain({ params: Promise.resolve({ id: chainB }) })).rejects.toThrow("not-found");
  });

  it("sends an old chain-step address to its chain", async () => {
    h.getRecord.mockResolvedValue({ row: { prompt_chain_id: chainA }, labels: {}, related: [] });
    await expect(ChainStep({ params: Promise.resolve({ id: ada }) })).rejects.toThrow(`redirect:/prompt-chains/${chainA}`);
    expect(h.getRecord).toHaveBeenCalledWith(RESOURCES["prompt-chain-steps"], ada);
    h.getRecord.mockResolvedValue(null);
    await expect(ChainStep({ params: Promise.resolve({ id: ada }) })).rejects.toThrow("not-found");
  });
});

describe("catalog records", () => {
  const open = async (resource: string, id: string) => render(await RecordPage({ params: Promise.resolve({ resource, id }), searchParams: none() }));
  const terms = (container: HTMLElement) => Array.from(container.querySelectorAll(".record-meta dt")).map((dt) => dt.textContent);

  it("fits an example's form beside the facts it can't change", async () => {
    h.choices.mockResolvedValue({ prompt_chains: { [chainA]: "Albus Dumbledore's Owl Post" } });
    h.getRecord.mockResolvedValue({ row: { id: example, prompt_chain_id: chainA, scene: "Hall", twist: null, caption: "Ten points.", notes: null, is_active: true, created_at: "2026-10-29T00:00:00Z", updated_at: "2026-10-30T00:00:00Z" }, labels: {}, related: [] });
    const { container } = await open("generation-examples", example);
    expect(container.querySelector(".fit .record-fit.fit-fill.is-editable")).not.toBeNull();
    expect(screen.getByRole("link", { name: "Back to Examples" }).getAttribute("href")).toBe("/generation-examples");
    expect(container.querySelectorAll(".record-editor .form-field")).toHaveLength(6);
    expect(Array.from(container.querySelectorAll("textarea")).map((area) => area.rows)).toEqual([3, 3, 3]);
    expect(terms(container)).toEqual(["Added", "Updated", "ID"]);
    expect(screen.getByRole("button", { name: "Delete example" })).toBeTruthy();
    expect(screen.queryByRole("tablist")).toBeNull();
    expectNoIcons(container);
  });

  it("opens related records in tabs beside an editable record", async () => {
    h.choices.mockResolvedValue({});
    h.getRecord.mockResolvedValue({ row: { id: example, name: "Google", website_url: null, is_active: true, created_at: "2026-10-29T00:00:00Z" }, labels: {}, related: [{ related: RESOURCES["llm-providers"].related![0], resource: RESOURCES["llm-models"], rows: [] }] });
    const { container } = await open("llm-providers", example);
    expect(container.querySelector(".record-fit.is-editable.has-related")).not.toBeNull();
    expect(within(screen.getByRole("tablist", { name: "Related records" })).getAllByRole("tab").map((tab) => tab.textContent)).toEqual(["Models (0)"]);
  });

  it("shows every field of a read-only record, with its related records", async () => {
    h.getRecord.mockResolvedValue({ row: { id: example, created_at: "2026-10-29T00:00:00Z", requested_by: ada, prompt_chain_id: chainA, status: "succeeded", source: "backfill", owl_post_date: "2026-10-29", user_twist: null, error_message: null, generation_id: null, completed_at: null }, labels: {}, related: [{ related: RESOURCES["generation-requests"].related![0], resource: RESOURCES["llm-responses"], rows: [] }] });
    const { container } = await open("generation-requests", example);
    expect(h.choices).not.toHaveBeenCalled();
    expect(container.querySelector("form")).toBeNull();
    expect(container.querySelector(".record-fit.has-related:not(.is-editable)")).not.toBeNull();
    expect(terms(container)).toEqual([...RESOURCES["generation-requests"].fields.map((field) => field.label), "ID"]);
    expect(screen.getByRole("tab", { name: "LLM responses (0)" })).toBeTruthy();
  });
});

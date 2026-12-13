// @vitest-environment jsdom
/* Behavior inventory (admin walkthrough, December 2026):
 * Fit: the reworked pages render inside one `.fit` root so desktop layouts hold one screen.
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
 *                mix form (prompt-chain-mix, keyed by the chain), examples and requests;
 *                an empty catalog says so; old chain-step addresses redirect to their chain.
 */
import type { ReactNode } from "react";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { formFieldSpecs, RESOURCES } from "@/lib/admin/catalog/registry";
import type { ChainWorkspace } from "@/lib/admin/catalog/chain-workspace";
import type { Snapshot } from "@/lib/admin/data";

const h = vi.hoisted(() => ({
  snapshot: vi.fn(), media: vi.fn(), voters: vi.fn(), workspace: vi.fn(), writerChains: vi.fn(), getRecord: vi.fn(),
  notFound: vi.fn(() => { throw new Error("not-found"); }),
  redirect: vi.fn((path: string) => { throw new Error(`redirect:${path}`); }),
  rethrow: (error: unknown) => { if (error instanceof Error && /^(redirect|not-found)/.test(error.message)) throw error; },
}));
vi.mock("@/lib/admin/data", () => ({ loadSnapshot: h.snapshot, loadMedia: h.media, loadMediaVotes: h.voters, mediaUrl: (path: string) => `https://cdn.example/${path}` }));
vi.mock("@/lib/admin/catalog/chain-workspace", () => ({ loadChainWorkspace: h.workspace, loadWriterChains: h.writerChains }));
vi.mock("@/lib/admin/catalog/data", () => ({ getRecord: h.getRecord }));
vi.mock("next/navigation", () => ({ notFound: h.notFound, redirect: h.redirect, unstable_rethrow: h.rethrow }));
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
import ChainStep from "@/app/(admin)/prompt-chain-steps/[id]/page";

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

describe("overview", () => {
  it("fits one screen and opens each writer's prompt chain", async () => {
    const { container } = render(await Overview());
    expect(container.querySelector(".fit")).not.toBeNull();
    expect(screen.getByRole("link", { name: /^Albus Dumbledore/ }).getAttribute("href")).toBe(`/prompt-chains/${chainA}`);
    expect(screen.getByRole("link", { name: "View votes →" }).getAttribute("href")).toBe("/media/votes");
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
    render(await MediaVotes({ searchParams: none() }));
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
    const tabs = screen.getByRole("tablist", { name: "Post tools" });
    expect(within(tabs).getAllByRole("tab").map((tab) => tab.textContent)).toEqual(["Edit", "Votes (1)", "Prompts"]);
    expect(screen.getByLabelText("Caption")).toBeTruthy();
    fireEvent.click(within(tabs).getByRole("tab", { name: "Votes (1)" }));
    const panel = screen.getByRole("tabpanel");
    expect(within(panel).getByRole("link", { name: "Ben Test" }).getAttribute("href")).toBe(`/profiles/${ben}`);
    expect(within(panel).getByText("↑ Upvote")).toBeTruthy();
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
    expect(within(votes).getByText("↓ Downvote")).toBeTruthy();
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
    mix: { prompt_chain_id: chainA, weight: 3, is_enabled: true, updated_at: "2026-10-29T00:00:00Z" },
    steps: [
      { id: ada, prompt_chain_id: chainA, step_order: 1, title: "Caption", llm_model_id: model, instructions: "Write it.", created_at: "2026-10-29T00:00:00Z" },
      { id: ben, prompt_chain_id: chainA, step_order: 2, title: "Illustration", llm_model_id: model, instructions: "Paint it.", created_at: "2026-10-29T00:00:00Z" },
    ],
    examples: [{ id: example, prompt_chain_id: chainA, scene: "Hall", twist: null, caption: "Ten points.", notes: null, is_active: true, created_at: "2026-10-29T00:00:00Z", updated_at: "2026-10-29T00:00:00Z" }],
    requests: { total: 2, succeeded: 1, failed: 1, pending: 0, latest: "2026-12-03T00:00:00Z" },
  },
  labels: { characters: { [writer]: "Albus Dumbledore" }, llm_models: { [model]: "Gemini text" } },
  mixFields: formFieldSpecs(RESOURCES["prompt-chain-mix"], {}),
});

describe("prompt chains", () => {
  it("keeps a chain's steps, mix, examples and requests on one page", async () => {
    h.workspace.mockResolvedValue(workspace());
    const { container } = render(await PromptChain({ params: Promise.resolve({ id: chainA }) }));
    expect(h.workspace).toHaveBeenCalledWith(chainA);
    expect(container.querySelector(".fit")).not.toBeNull();
    const list = screen.getByRole("navigation", { name: "Prompt chains" });
    expect(within(list).getByRole("link", { name: /Albus Dumbledore's Owl Post/ }).getAttribute("aria-current")).toBe("page");
    expect(within(list).getByRole("link", { name: /Luna Lovegood's Owl Post/ }).getAttribute("href")).toBe(`/prompt-chains/${chainB}`);
    expect(screen.getByRole("heading", { level: 2, name: "Albus Dumbledore's Owl Post" })).toBeTruthy();
    expect(screen.getByText("Write it.")).toBeTruthy();
    expect(screen.getByText("Paint it.")).toBeTruthy();
    expect(screen.getAllByText("Gemini text")).toHaveLength(2);
    expect(container.querySelector<HTMLInputElement>('input[name="resource"]')?.value).toBe("prompt-chain-mix");
    expect(container.querySelector<HTMLInputElement>('input[name="id"]')?.value).toBe(chainA);
    expect((screen.getByLabelText("Weight") as HTMLInputElement).value).toBe("3");
    expect((screen.getByRole("checkbox", { name: "Enabled" }) as HTMLInputElement).checked).toBe(true);
    expect(screen.getByRole("button", { name: "Save mix" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Ten points." }).getAttribute("href")).toBe(`/generation-examples/${example}`);
    expect(screen.getByRole("link", { name: "+ Add example" }).getAttribute("href")).toBe("/generation-examples/new");
    expect(screen.getByText("2 total · 1 succeeded · 1 failed")).toBeTruthy();
    expect(screen.getByRole("link", { name: "View requests →" }).getAttribute("href")).toBe(`/generation-requests?${new URLSearchParams({ q: "Albus Dumbledore's Owl Post" })}`);
  });

  it("opens on the first chain and says when there are none", async () => {
    h.workspace.mockResolvedValue(workspace());
    render(await PromptChains());
    expect(h.workspace).toHaveBeenCalledWith(null);
    cleanup();
    h.workspace.mockResolvedValue({ ...workspace(), chains: [], selected: null });
    render(await PromptChains());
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

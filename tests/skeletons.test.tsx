// @vitest-environment jsdom
/* Behavior inventory:
 * Page skeletons reuse the page's real static text and layout classes: headings, buttons, tab
 * labels, search placeholders, column headings, form labels and panel titles, inside a `.fit`
 * root so desktop sizes match; data is placeholder bars. No skeleton shows an icon glyph.
 * Region skeletons cover only what reloads (a chain's detail, the media grid or a table), with
 * no wrapper, so the frame's own layout rules size them exactly like the real region.
 */
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import PageSkeleton, { RegionSkeleton } from "@/components/page-skeleton";
import { MEDIA_SEARCH, PROFILES_SEARCH, VOTES_SEARCH } from "@/lib/admin/page-copy";
import { RESOURCES } from "@/lib/admin/catalog/registry";

const id = "c270c3da-f5b1-47dd-8e21-b76703c91c2f";
const ICONS = /[←-⇿⌀-⏿☀-➿⬀-⯿]|\+ /u;
afterEach(cleanup);

const texts = (container: HTMLElement, selector: string) => Array.from(container.querySelectorAll(selector)).map((el) => el.textContent);

describe("page skeletons mirror their pages", () => {
  it.each(["/", "/media", "/media/votes", `/media/${id}`, "/media/new", "/profiles", `/profiles/${id}`, `/prompt-chains/${id}`, "/terms", `/generation-examples/${id}`, `/generation-requests/${id}`, "/terms/new"])("%s has a .fit root and no icons", (path) => {
    const { container } = render(<PageSkeleton pathname={path} />);
    expect(container.querySelector(".page-skeleton > .fit[inert]")).not.toBeNull();
    expect(container.textContent).not.toMatch(ICONS);
  });

  it("shows the overview's real titles and metric labels", () => {
    const { container } = render(<PageSkeleton pathname="/" />);
    expect(texts(container, "h1")).toEqual(["Overview"]);
    expect(texts(container, ".metric p")).toEqual(["Registered profiles", "Posts published", "Votes cast", "Campus approval"]);
    expect(texts(container, ".overview-grid h2").slice(0, 3)).toEqual(["Activity", "House standings", "Characters"]);
  });

  it("shows the media library's tabs, search and a full page of cards", () => {
    const { container } = render(<PageSkeleton pathname="/media" />);
    expect(texts(container, ".view-tabs .view-tab")).toEqual(["Posts", "Votes & ratings"]);
    expect(container.querySelector(".view-tab[data-current]")?.textContent).toBe("Posts");
    expect(container.querySelector<HTMLInputElement>(".search input")?.placeholder).toBe(MEDIA_SEARCH);
    expect(container.querySelectorAll(".media-grid .media-card")).toHaveLength(12);
  });

  it("shows the votes tab with its columns", () => {
    const { container } = render(<PageSkeleton pathname="/media/votes" />);
    expect(container.querySelector(".view-tab[data-current]")?.textContent).toBe("Votes & ratings");
    expect(container.querySelector<HTMLInputElement>(".search input")?.placeholder).toBe(VOTES_SEARCH);
    expect(texts(container, "th")).toEqual(["Rating", "Member", "Post", "Vote created"]);
  });

  it("shows profiles with their search and columns", () => {
    const { container } = render(<PageSkeleton pathname="/profiles" />);
    expect(container.querySelector<HTMLInputElement>(".search input")?.placeholder).toBe(PROFILES_SEARCH);
    expect(texts(container, "th")).toEqual(["Member", "House", "Posts", "Votes cast", "Access", "Joined"]);
  });

  it("shows a chain page as the chain list beside one chain's detail, with no mix", () => {
    const { container } = render(<PageSkeleton pathname={`/prompt-chains/${id}`} />);
    expect(container.querySelectorAll(".chain-list .chain-link")).toHaveLength(13);
    expect(container.querySelector(".chain-frame > .chain-detail")).not.toBeNull();
    expect(texts(container, ".step-number")).toEqual(["Step 1", "Step 2"]);
    expect(container.textContent).not.toContain("Mix");
  });

  it("shows a catalog record's real form labels and the facts the form can't change", () => {
    const { container } = render(<PageSkeleton pathname={`/generation-examples/${id}`} />);
    expect(container.querySelector(".record-fit.is-editable")).not.toBeNull();
    expect(texts(container, ".form-field label")).toEqual(["Chain", "Scene", "Twist", "Caption", "Notes", "Active"]);
    expect(texts(container, ".record-meta dt")).toEqual(["Added", "Updated", "ID"]);
    expect(screen.getByText("Back to Examples")).toBeTruthy();
  });

  it("shows a read-only record with every field and its related tab", () => {
    const { container } = render(<PageSkeleton pathname={`/generation-requests/${id}`} />);
    expect(container.querySelector(".record-editor")).toBeNull();
    expect(texts(container, ".record-meta dt")).toEqual([...RESOURCES["generation-requests"].fields.map((field) => field.label), "ID"]);
    expect(texts(container, ".tab-list .tab")).toEqual(["LLM responses (0)"]);
  });
});

describe("region skeletons cover only what reloads", () => {
  it("covers a chain's detail but not the chain list", () => {
    const { container } = render(<RegionSkeleton pathname={`/prompt-chains/${id}`} />);
    expect(container.firstElementChild?.className).toBe("chain-detail");
    expect(container.querySelector(".chain-list, .page-heading")).toBeNull();
  });

  it.each([["/media", ".media-grid"], ["/media/votes", ".table-panel"], ["/profiles", ".table-panel"], ["/terms", ".table-panel"]])("covers %s's results without its heading or search", (path, region) => {
    const { container } = render(<RegionSkeleton pathname={path} />);
    expect(container.firstElementChild?.matches(region)).toBe(true);
    expect(container.querySelector(".page-heading, .search, .view-tabs")).toBeNull();
  });
});

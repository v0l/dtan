/// <reference types="bun" />
import { describe, expect, test } from "bun:test";
import type { TaggedNostrEvent } from "@snort/system";
import { allCategoryPaths } from "./const";
import { buildCategoryRequest, categoryLabels, filterCategoryEvents, inCategory } from "./category";

const paths = allCategoryPaths();

function event(id: string, tags: Array<Array<string>>): TaggedNostrEvent {
  return {
    id: id.padEnd(64, "0"),
    pubkey: "a".repeat(64),
    created_at: 1_700_000_000,
    kind: 2003,
    tags: tags.map((t) => [...t]),
    content: "",
    sig: "b".repeat(128),
  } as TaggedNostrEvent;
}

function isParentOrSelf(page: Array<string>, filed: Array<string>) {
  return page.length <= filed.length && page.every((segment, index) => filed[index] === segment);
}

function queries(page: Array<string>) {
  const filters = buildCategoryRequest(page).buildRaw() as Array<Record<string, Array<string> | number>>;
  return {
    labels: (filters[0]["#i"] ?? []) as Array<string>,
    tags: (filters[1]["#t"] ?? []) as Array<string>,
  };
}

describe("category pages", () => {
  test("a category with nothing published renders plain words, not a range of zero", () => {
    // handled in TorrentList; the category query for a childless path still has to be valid
    expect(queries(["porn", "movie"]).labels.length).toBeGreaterThan(0);
  });

  test("labels ask for the page and every descendant path, and nothing else", () => {
    for (const page of paths) {
      const { labels } = queries(page);
      expect(labels).toEqual(categoryLabels(page));
      for (const filed of paths) {
        expect(labels.includes(`tcat:${filed.join(",")}`)).toBe(isParentOrSelf(page, filed));
      }
      expect(labels).toContain(`tcat:${page.join(",")}`);
      expect(new Set(labels).size).toBe(labels.length);
    }
  });

  test("the t tag filter asks for the tags of the whole path", () => {
    for (const page of paths) {
      const { tags } = queries(page);
      expect(tags).toEqual(page);
    }
  });

  test("an event filed at a path shows on that page and each parent, and on no other", () => {
    for (const [i, filed] of paths.entries()) {
      const byLabel = event(`l${i}`, [["i", `tcat:${filed.join(",")}`]]);
      const byTags = event(`t${i}`, filed.map((segment) => ["t", segment]));
      for (const page of paths) {
        const expected = isParentOrSelf(page, filed);
        expect(inCategory(byLabel.tags, page)).toBe(expected);
        expect(inCategory(byTags.tags, page)).toBe(expected);
      }
    }
  });

  test("a porn movie torrent never shows on video movie", () => {
    const tags = [
      ["i", "tcat:porn,movie"],
      ["t", "porn"],
      ["t", "movie"],
    ];
    expect(inCategory(tags, ["porn", "movie"])).toBe(true);
    expect(inCategory(tags, ["porn"])).toBe(true);
    expect(inCategory(tags, ["video", "movie"])).toBe(false);
    expect(inCategory(tags, ["video"])).toBe(false);
  });

  test("a torrent published with a fully qualified tcat is not pulled in by its t tags", () => {
    const tags = [
      ["i", "tcat:anime,video"],
      ["t", "video"],
    ];
    expect(inCategory(tags, ["video"])).toBe(false);
    expect(inCategory(tags, ["anime", "video"])).toBe(false);
  });

  test("an event returned by both filters is listed once", () => {
    const filed = ["video", "movie"];
    const ev = event("d", [["i", `tcat:${filed.join(",")}`], ["t", "video"], ["t", "movie"]]);
    const other = event("x", [["i", "tcat:porn,movie"]]);
    expect(filterCategoryEvents([ev, ev, other], filed)).toEqual([ev]);
  });
});

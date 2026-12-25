import { RequestBuilder, TaggedNostrEvent } from "@snort/system";
import { SSRKeepAlive, TorrentKind, allCategoryPaths } from "./const";

const allPaths = () => allCategoryPaths();

export function isCategoryDescendant(parent: Array<string>, path: Array<string>) {
  return parent.length <= path.length && parent.every((segment, index) => path[index] === segment);
}

export function categoryLabels(path: Array<string>): Array<string> {
  return allPaths()
    .filter((candidate) => isCategoryDescendant(path, candidate))
    .map((candidate) => `tcat:${candidate.join(",")}`);
}

export function eventCategoryLabels(tags: Array<Array<string>>): Array<string> {
  return tags.filter((t) => t[0] === "i" && typeof t[1] === "string" && t[1].startsWith("tcat:")).map((t) => t[1]);
}

function pathFromTags(tags: Array<Array<string>>): Array<string> | undefined {
  const generic = tags.filter((t) => t[0] === "t" && typeof t[1] === "string").map((t) => t[1]);
  if (generic.length === 0) return undefined;
  const exact = allPaths().find((candidate) => candidate.length === generic.length && candidate.every((s) => generic.includes(s)));
  if (exact) return exact;
  const candidates = allPaths().filter((candidate) => candidate.every((s) => generic.includes(s)));
  if (candidates.length === 0) return undefined;
  const longest = Math.max(...candidates.map((c) => c.length));
  const top = candidates.filter((c) => c.length === longest);
  return top.length === 1 ? top[0] : undefined;
}

export function inCategory(tags: Array<Array<string>>, path: Array<string>): boolean {
  const labels = eventCategoryLabels(tags);
  if (labels.length > 0) {
    const allowed = new Set(categoryLabels(path));
    return labels.some((label) => allowed.has(label));
  }
  const filed = pathFromTags(tags);
  return filed !== undefined && isCategoryDescendant(path, filed);
}

export function filterCategoryEvents(events: Array<TaggedNostrEvent>, path: Array<string>): Array<TaggedNostrEvent> {
  const seen = new Set<string>();
  const out: Array<TaggedNostrEvent> = [];
  for (const event of events) {
    if (seen.has(event.id) || !inCategory(event.tags, path)) continue;
    seen.add(event.id);
    out.push(event);
  }
  return out;
}

export function buildCategoryRequest(path: Array<string>, limit = 100): RequestBuilder {
  const rb = new RequestBuilder(`torrents:category:${path.join("/")}`).withOptions({ keepAlive: SSRKeepAlive });
  rb.withFilter().kinds([TorrentKind]).tag("i", categoryLabels(path)).limit(limit);
  rb.withFilter().kinds([TorrentKind]).tag("t", path).limit(limit);
  return rb;
}

import { RequestBuilder } from "@snort/system";
import { useRequestBuilder } from "../hooks/nostr";
import { SSRKeepAlive, TorrentKind } from "../const";
import { TorrentList } from "../element/torrent-list";
import { useRelays } from "../relays";
import { useMemo } from "react";
import { useLocation } from "react-router-dom";
import useSearch from "../hooks/search";
import { useHead } from "../ssr";
import { buildCategoryRequest, filterCategoryEvents } from "../category";

export function SearchPage() {
  const { term, tags, labels } = useSearch();
  const location = useLocation();
  useHead({
    title: term ? `Search: ${term}` : tags.length > 0 ? `Torrents tagged ${tags.join(", ")}` : "Search",
    description: "Torrents on Nostr",
    path: `/search${location.pathname.replace(/^\/search/, "")}${location.search}`,
    noindex: term !== undefined,
  });

  return (
    <div className="flex flex-col gap-4">
      <h2>Search Results</h2>
      <TorrentResults term={term} tags={tags} labels={labels} />
    </div>
  );
}

export function TorrentResults({
  term,
  tags = [],
  labels = [],
  categoryPath,
}: {
  term?: string;
  tags?: string[];
  labels?: string[];
  categoryPath?: Array<string>;
}) {
  const { relays } = useRelays();
  const location = useLocation();
  const rb = useMemo(() => {
    if (categoryPath) {
      return buildCategoryRequest(categoryPath);
    }
    const q = location.search;
    const rb = new RequestBuilder(`search:${q}+${term}`).withOptions({ keepAlive: SSRKeepAlive });
    const f = rb
      .withFilter()
      .relay(["wss://relay.noswhere.com", ...relays])
      .kinds([TorrentKind]);
    if (term || tags.length > 0 || labels.length > 0) {
      f.limit(100);
    }
    if (term) {
      f.search(`${term.replaceAll(" ", "+")}*`);
    }
    if (tags.length > 0) {
      f.tag("t", tags);
    }
    if (labels.length > 0) {
      f.tag("i", labels);
    }
    return rb;
  }, [term, tags, labels, categoryPath]);

  const data = useRequestBuilder(rb);
  const items = useMemo(
    () => (categoryPath ? filterCategoryEvents(data, categoryPath) : data),
    [data, categoryPath],
  );

  return <TorrentList items={items} />;
}

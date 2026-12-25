import { useMemo } from "react";
import { useRequestBuilder } from "../hooks/nostr";
import { TorrentList } from "./torrent-list";
import { buildCategoryRequest, filterCategoryEvents } from "../category";

interface CategoryLatestTorrentsProps {
  path: Array<string>;
  title: string;
  limit?: number;
}

export function CategoryLatestTorrents({ path, title, limit = 10 }: CategoryLatestTorrentsProps) {
  const sub = useMemo(() => buildCategoryRequest(path, limit), [path, limit]);
  const latest = useRequestBuilder(sub);
  const limitedResults = useMemo(() => filterCategoryEvents(latest, path).slice(0, limit), [latest, path, limit]);

  return (
    <div className="flex flex-col gap-2">
      <h3 className="text-xl font-bold">{title}</h3>
      <TorrentList items={limitedResults} showAll={true} />
    </div>
  );
}

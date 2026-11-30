export type Searchable = { label: string; hint: string; keywords?: string };

/**
 * Orders items for a query: labels that start with it first, then labels that contain it, then matches
 * in the hint or keywords. Items that don't match at all are dropped.
 */
export function rank<T extends Searchable>(items: T[], query: string, limit = 30): T[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return items;
  const score = (item: T) => {
    const label = item.label.toLowerCase();
    if (label.startsWith(needle)) return 3;
    if (label.includes(needle)) return 2;
    return `${item.hint} ${item.keywords ?? ""}`.toLowerCase().includes(needle) ? 1 : 0;
  };
  return items
    .map((item, index) => ({ item, index, score: score(item) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, limit)
    .map((x) => x.item);
}

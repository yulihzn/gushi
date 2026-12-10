export type CollectionInfo = {
  id: string;
  name: string;
  blurb: string;
  count: number;
  shardSize: number;
};

export type CatalogRow = [string, string, string];

export type CorpusPoem = {
  id: string;
  title: string;
  author: string;
  lines: string[];
};

const cache = new Map<string, Promise<unknown>>();

function load<T>(url: string): Promise<T> {
  let hit = cache.get(url);
  if (!hit) {
    hit = fetch(url).then((res) => {
      if (!res.ok) throw new Error(String(res.status));
      return res.json();
    });
    cache.set(url, hit);
  }
  return hit as Promise<T>;
}

function corpusUrl(path: string): string {
  return `${import.meta.env.BASE_URL}corpus/${path}`;
}

export async function loadManifest(): Promise<CollectionInfo[]> {
  const data = await load<{ collections: CollectionInfo[] }>(corpusUrl("manifest.json"));
  return data.collections ?? [];
}

export async function loadCatalog(id: string): Promise<{ shardSize: number; items: CatalogRow[] }> {
  return load(corpusUrl(`${id}/catalog.json`));
}

export async function loadShardPoem(collection: string, shard: number, poemId: string): Promise<CorpusPoem | null> {
  const poems = await load<CorpusPoem[]>(corpusUrl(`${collection}/${shard}.json`));
  return poems.find((poem) => poem.id === poemId) ?? null;
}

export function sliceCatalog(items: CatalogRow[], query: string, page: number, size: number): { total: number; rows: { row: CatalogRow; index: number }[] } {
  const q = query.trim();
  const start = page * size;
  if (!q) {
    return {
      total: items.length,
      rows: items.slice(start, start + size).map((row, offset) => ({ row, index: start + offset })),
    };
  }
  const rows: { row: CatalogRow; index: number }[] = [];
  let total = 0;
  for (let index = 0; index < items.length; index += 1) {
    const row = items[index];
    if (!row[1].includes(q) && !row[2].includes(q)) continue;
    if (total >= start && rows.length < size) rows.push({ row, index });
    total += 1;
  }
  return { total, rows };
}

export function countLabel(count: number): string {
  if (count < 10000) return `${count} 首`;
  const wan = count / 10000;
  return `${wan >= 10 ? Math.round(wan) : wan.toFixed(1)} 万首`;
}

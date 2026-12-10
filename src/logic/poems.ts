import raw from "../data/poems.json";
import { PACE_RANK, type Pace, type Poem } from "../types";

export const POEMS = raw as Poem[];

const byId = new Map(POEMS.map((poem) => [poem.id, poem]));

export function poemById(id: string): Poem | undefined {
  return byId.get(id);
}

const SENIOR_SHIJING = new Set(["关雎", "蒹葭", "桃夭", "子衿", "采薇", "硕鼠", "静女", "木瓜", "黍离", "君子于役", "无衣", "伐檀"]);

export function poemLevel(poem: Poem): Pace {
  if (poem.collection === "chuci") return "high";
  if (poem.collection === "caocao") return "mid";
  if (poem.collection === "shijing") {
    const famous = [...SENIOR_SHIJING].some((name) => poem.title === name || poem.title.startsWith(`${name}·`));
    return famous ? "mid" : "high";
  }
  const max = poem.lines.reduce((count, line) => Math.max(count, hanCount(line)), 0);
  if (poem.collection === "ci") return poem.lines.length <= 8 ? "base" : "mid";
  if (poem.lines.length <= 8 && max <= 5) return "base";
  if (poem.lines.length <= 4) return "base";
  return "mid";
}

export function poemInPace(poem: Poem, pace: Pace): boolean {
  return PACE_RANK[poemLevel(poem)] <= PACE_RANK[pace];
}

export function dailyPoem(day: string, pace: Pace = "base"): Poem {
  const pool = POEMS.filter((poem) => poemInPace(poem, pace));
  const atLevel = pool.filter((poem) => poemLevel(poem) === pace);
  const bag = atLevel.length >= 8 ? atLevel : pool;
  let hash = 2166136261;
  for (let i = 0; i < day.length; i += 1) hash = Math.imul(hash ^ day.charCodeAt(i), 16777619);
  return bag[(hash >>> 0) % bag.length] ?? pool[0] ?? POEMS[0];
}

export function hanCount(text: string): number {
  return text.match(/\p{Script=Han}/gu)?.length ?? 0;
}

export function authorLine(poem: Poem): string {
  return poem.dynasty ? `${poem.dynasty} · ${poem.author}` : poem.author;
}

export function collectionLabel(poem: Poem): string {
  if (poem.collection === "ci") return "宋词";
  if (poem.collection === "shijing") return "诗经";
  if (poem.collection === "chuci") return "楚辞";
  if (poem.collection === "caocao") return "曹操";
  if (poem.dynasty === "宋") return "宋诗";
  if (poem.dynasty === "五代") return "五代";
  if (poem.dynasty === "先秦") return "先秦";
  return "唐诗";
}

export function poemExcerpt(poem: Poem, focus?: string): string[] {
  if (poem.lines.length <= 6) return poem.lines;
  if (!focus) return poem.lines.slice(0, 4);
  const index = poem.lines.indexOf(focus);
  if (index < 0) return poem.lines.slice(0, 4);
  const start = Math.max(0, index - 1);
  return poem.lines.slice(start, start + 4);
}

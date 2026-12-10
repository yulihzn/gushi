import raw from "../data/poems.json";
import type { Poem } from "../types";

export const POEMS = raw as Poem[];

const byId = new Map(POEMS.map((poem) => [poem.id, poem]));

export function poemById(id: string): Poem | undefined {
  return byId.get(id);
}

export function dailyPoem(day: string): Poem {
  const tight = POEMS.filter((poem) => poem.textbook && poem.lines.length >= 2 && poem.lines.length <= 4 && poem.lines.every((line) => hanCount(line) <= 12));
  const bag = tight.length >= 12 ? tight : POEMS.filter((poem) => poem.lines.length >= 2 && poem.lines.length <= 4);
  let hash = 2166136261;
  for (let i = 0; i < day.length; i += 1) hash = Math.imul(hash ^ day.charCodeAt(i), 16777619);
  return bag[(hash >>> 0) % bag.length] ?? POEMS[0];
}

export function hanCount(text: string): number {
  return text.match(/\p{Script=Han}/gu)?.length ?? 0;
}

export function authorLine(poem: Poem): string {
  return poem.dynasty ? `${poem.dynasty} · ${poem.author}` : poem.author;
}

export function collectionLabel(poem: Poem): string {
  if (poem.collection === "ci") return "宋词";
  if (poem.dynasty === "宋") return "宋诗";
  if (poem.dynasty === "五代") return "五代";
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

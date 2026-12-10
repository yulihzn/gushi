import { hanCount, POEMS } from "./poems";
import type { Pace, Poem } from "../types";

export type LineRef = {
  key: string;
  poemId: string;
  line: string;
  title: string;
  author: string;
  textbook: boolean;
};

export type Choice = { id: string; text: string; ok: boolean };

export type FeihuaQ = {
  char: string;
  sample: LineRef;
  cards: (LineRef & { hit: boolean })[];
};

export type LineBlankQ = {
  kind: "line";
  poem: Poem;
  lines: { text: string; hidden: boolean }[];
  options: Choice[];
  answer: string;
};

export type CharBlankQ = {
  kind: "char";
  poem: Poem;
  before: string;
  after: string;
  answer: string;
  options: Choice[];
};

export type BlankQ = LineBlankQ | CharBlankQ;

export type QuizQ = {
  kind: "author" | "title" | "line";
  prompt: string;
  poem: Poem;
  focusLine?: string;
  options: Choice[];
};

function rngOf(rng?: () => number): () => number {
  return rng ?? Math.random;
}

export function shuffle<T>(items: T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pick<T>(items: T[], rng: () => number): T {
  return items[Math.floor(rng() * items.length)];
}

export function isPlayable(poem: Poem): boolean {
  if (poem.lines.length < 2) return false;
  if (poem.collection !== "ci" && poem.lines.length > 8) return false;
  return poem.lines.some((line) => {
    const count = hanCount(line);
    return count >= 4 && count <= 24;
  });
}

export function poemPool(pace: Pace): Poem[] {
  const all = POEMS.filter(isPlayable);
  if (pace === "grow") return all;
  const easy = all.filter((poem) => poem.textbook || (poem.collection !== "ci" && poem.lines.length <= 4));
  return easy.length >= 12 ? easy : all;
}

const LINES: LineRef[] = POEMS.filter(isPlayable).flatMap((poem) =>
  poem.lines
    .filter((line) => hanCount(line) >= 4 && hanCount(line) <= 24)
    .map((line, index) => ({
      key: `${poem.id}:${index}`,
      poemId: poem.id,
      line,
      title: poem.title,
      author: poem.author,
      textbook: poem.textbook,
    })),
);

const FEIHUA_CHARS = ["花", "月", "春", "风", "山", "水", "云", "雨", "雪", "夜", "日", "江", "柳", "鸟", "秋", "明", "天", "红", "白", "人"];

export function feihuaMenu(): { char: string; count: number }[] {
  return FEIHUA_CHARS.map((char) => ({
    char,
    count: LINES.filter((line) => line.line.includes(char)).length,
  })).filter((item) => item.count >= 8);
}

export function makeFeihua(input: { char: string; used: Set<string>; pace: Pace; rng?: () => number }): FeihuaQ | null {
  const rng = rngOf(input.rng);
  const hitsNeeded = input.pace === "sprout" ? 2 : 1;
  const open = LINES.filter((line) => !input.used.has(line.key));
  const hits = open.filter((line) => line.line.includes(input.char));
  const misses = open.filter((line) => !line.line.includes(input.char));
  if (hits.length < hitsNeeded + 1 || misses.length < 4 - hitsNeeded) return null;
  const textbookHits = hits.filter((line) => line.textbook);
  const sampleBag = input.pace === "sprout" && textbookHits.length >= 4 ? textbookHits : hits;
  const sample = pick(sampleBag, rng);
  const hitCards = shuffle(
    hits.filter((line) => line.key !== sample.key),
    rng,
  ).slice(0, hitsNeeded);
  const missCards = shuffle(misses, rng).slice(0, 4 - hitsNeeded);
  const cards = shuffle(
    [...hitCards.map((line) => ({ ...line, hit: true })), ...missCards.map((line) => ({ ...line, hit: false }))],
    rng,
  );
  return { char: input.char, sample, cards };
}

function distractors(answer: string, rng: () => number, forbid: Set<string>): string[] {
  const bag = shuffle(
    LINES.filter((line) => !forbid.has(line.line) && Math.abs(hanCount(line.line) - hanCount(answer)) <= 3),
    rng,
  );
  const loose = bag.length >= 3 ? bag : shuffle(LINES.filter((line) => !forbid.has(line.line)), rng);
  const texts: string[] = [];
  for (const line of loose) {
    if (texts.length >= 3) break;
    if (line.line !== answer && !texts.includes(line.line)) texts.push(line.line);
  }
  return texts;
}

export function makeLineBlank(pace: Pace, rngIn?: () => number): LineBlankQ | null {
  const rng = rngOf(rngIn);
  const pool = poemPool(pace);
  const books = pool.filter((poem) => poem.textbook);
  const poem = pick(books.length && rng() < 0.72 ? books : pool, rng);
  const usable = poem.lines.filter((line) => hanCount(line) >= 4);
  if (usable.length < 2) return null;
  const hidden = pick(usable, rng);
  const options = shuffle(
    [hidden, ...distractors(hidden, rng, new Set(poem.lines))].slice(0, 4).map((text, index) => ({
      id: `b${index}-${text}`,
      text,
      ok: text === hidden,
    })),
    rng,
  );
  if (options.filter((item) => item.ok).length !== 1 || options.length < 4) return null;
  return {
    kind: "line",
    poem,
    lines: poem.lines.map((text) => ({ text, hidden: text === hidden })),
    options,
    answer: hidden,
  };
}

function splitAtHan(line: string, index: number): { before: string; after: string; ch: string } | null {
  let seen = 0;
  for (let i = 0; i < line.length; i += 1) {
    if (!/\p{Script=Han}/u.test(line[i])) continue;
    if (seen === index) return { before: line.slice(0, i), after: line.slice(i + 1), ch: line[i] };
    seen += 1;
  }
  return null;
}

export function makeCharBlank(pace: Pace, rngIn?: () => number): CharBlankQ | null {
  const rng = rngOf(rngIn);
  const pool = poemPool(pace).filter((poem) => poem.lines.some((line) => hanCount(line) >= 5 && hanCount(line) <= 12));
  if (!pool.length) return null;
  const poem = pick(pool, rng);
  const line = pick(
    poem.lines.filter((item) => hanCount(item) >= 5 && hanCount(item) <= 12),
    rng,
  );
  const chars = [...(line.match(/\p{Script=Han}/gu) ?? [])];
  const at = splitAtHan(line, Math.floor(rng() * chars.length));
  if (!at) return null;
  const bag = shuffle(
    LINES.flatMap((item) => [...(item.line.match(/\p{Script=Han}/gu) ?? [])]).filter((ch) => ch !== at.ch && !line.includes(ch)),
    rng,
  );
  const optionsText = [at.ch];
  for (const ch of bag) {
    if (optionsText.length >= 4) break;
    if (!optionsText.includes(ch)) optionsText.push(ch);
  }
  if (optionsText.length < 4) return null;
  return {
    kind: "char",
    poem,
    before: at.before,
    after: at.after,
    answer: at.ch,
    options: shuffle(
      optionsText.map((text, index) => ({ id: `c${index}-${text}`, text, ok: text === at.ch })),
      rng,
    ),
  };
}

export function makeBlank(pace: Pace, rngIn?: () => number): BlankQ | null {
  const rng = rngOf(rngIn);
  if (pace === "grow" && rng() < 0.45) return makeCharBlank(pace, rng) ?? makeLineBlank(pace, rng);
  return makeLineBlank(pace, rng);
}

const titleCounts = new Map<string, number>();
for (const poem of POEMS) titleCounts.set(poem.title, (titleCounts.get(poem.title) ?? 0) + 1);

function authorChoices(poem: Poem, rng: () => number): Choice[] | null {
  const sameDynasty = POEMS.filter((item) => item.author !== poem.author && item.dynasty === poem.dynasty).map((item) => item.author);
  const others = POEMS.filter((item) => item.author !== poem.author).map((item) => item.author);
  const names = [...new Set(shuffle(sameDynasty, rng)), ...new Set(others)];
  const picked: string[] = [];
  for (const name of names) {
    if (picked.length >= 3) break;
    if (!picked.includes(name)) picked.push(name);
  }
  if (picked.length < 3) return null;
  return shuffle(
    [poem.author, ...picked].map((text, index) => ({ id: `a${index}-${text}`, text, ok: text === poem.author })),
    rng,
  );
}

export function makeQuiz(pace: Pace, rngIn?: () => number): QuizQ | null {
  const rng = rngOf(rngIn);
  const pool = poemPool(pace);
  const books = pool.filter((poem) => poem.textbook);
  const poem = pick(books.length && rng() < 0.7 ? books : pool, rng);
  const roll = rng();
  if (roll < 0.34) {
    const options = authorChoices(poem, rng);
    if (!options) return null;
    return {
      kind: "author",
      prompt: "这首诗是谁写的？",
      poem,
      options,
    };
  }
  if (roll < 0.62 && titleCounts.get(poem.title) === 1) {
    const line = pick(
      poem.lines.filter((item) => hanCount(item) >= 4),
      rng,
    );
    const titles = distractors(line, rng, new Set(poem.lines))
      .map((text) => LINES.find((item) => item.line === text)?.title)
      .filter((title): title is string => Boolean(title && title !== poem.title));
    const unique = [...new Set(titles)].slice(0, 3);
    if (unique.length < 3 || !line) return null;
    return {
      kind: "title",
      prompt: "这句诗出自哪一首？",
      poem,
      focusLine: line,
      options: shuffle(
        [poem.title, ...unique].map((text, index) => ({ id: `t${index}-${text}`, text: `《${text}》`, ok: text === poem.title })),
        rng,
      ),
    };
  }
  const line = poem.lines.find((item) => hanCount(item) >= 4);
  if (!line) return null;
  const wrong = distractors(line, rng, new Set(poem.lines));
  if (wrong.length < 3) return null;
  return {
    kind: "line",
    prompt: `《${poem.title}》里，有哪一句？`,
    poem,
    focusLine: line,
    options: shuffle(
      [line, ...wrong.slice(0, 3)].map((text, index) => ({ id: `l${index}-${text}`, text, ok: text === line })),
      rng,
    ),
  };
}

export function takeQuiz(pace: Pace): QuizQ {
  for (let i = 0; i < 24; i += 1) {
    const quiz = makeQuiz(pace);
    if (quiz && quiz.options.length === 4 && quiz.options.some((item) => item.ok)) return quiz;
  }
  const poem = poemPool(pace)[0];
  return {
    kind: "author",
    prompt: "这首诗是谁写的？",
    poem,
    options: [
      { id: "ok", text: poem.author, ok: true },
      { id: "a", text: "芽芽", ok: false },
      { id: "b", text: "小书童", ok: false },
      { id: "c", text: "诗仙", ok: false },
    ],
  };
}

export function takeBlank(pace: Pace): BlankQ {
  for (let i = 0; i < 24; i += 1) {
    const blank = makeBlank(pace);
    if (blank) return blank;
  }
  return makeLineBlank("grow") ?? {
    kind: "line",
    poem: POEMS[0],
    lines: POEMS[0].lines.map((text, index) => ({ text, hidden: index === 1 })),
    options: POEMS[0].lines.slice(0, 4).map((text, index) => ({ id: `f${index}`, text, ok: index === 1 })),
    answer: POEMS[0].lines[1] ?? POEMS[0].lines[0],
  };
}

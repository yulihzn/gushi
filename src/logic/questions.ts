import { hanCount, poemInPace, poemLevel, POEMS } from "./poems";
import { PACE_RANK } from "../types";
import type { Pace, Poem } from "../types";

export type LineRef = {
  key: string;
  poemId: string;
  line: string;
  title: string;
  author: string;
  textbook: boolean;
  level: Pace;
};

export type Choice = { id: string; text: string; ok: boolean };

export type FeihuaHit = {
  poem: Poem;
  lines: string[];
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

export type WordBlankQ = {
  kind: "word";
  poem: Poem;
  before: string;
  after: string;
  answer: string;
  options: Choice[];
};

export type BlankQ = LineBlankQ | CharBlankQ | WordBlankQ;

export function optionText(text: string): string {
  return text.replace(/[^\p{Script=Han}]/gu, "");
}

export function stripEnd(text: string): string {
  return text.replace(/[，。！？、；：,.!?;:]+$/u, "");
}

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
  const cap = poem.collection === "ci" ? 14 : poem.collection === "shijing" || poem.collection === "chuci" || poem.collection === "caocao" ? 32 : 16;
  if (poem.lines.length > cap) return false;
  return poem.lines.some((line) => {
    const count = hanCount(line);
    return count >= 4 && count <= 24;
  });
}

export function poemPool(pace: Pace): Poem[] {
  return POEMS.filter((poem) => poemInPace(poem, pace) && isPlayable(poem));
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
      level: poemLevel(poem),
    })),
);

function linesOf(pace: Pace): LineRef[] {
  return LINES.filter((line) => PACE_RANK[line.level] <= PACE_RANK[pace]);
}

const FEIHUA_CHARS = ["花", "月", "春", "风", "山", "水", "云", "雨", "雪", "夜", "日", "江", "柳", "鸟", "秋", "明", "天", "红", "白", "人"];

export function poemsWithChar(char: string, pace: Pace = "base"): FeihuaHit[] {
  if ([...char].length !== 1) return [];
  const hits: FeihuaHit[] = [];
  for (const poem of poemPool(pace)) {
    const lines = poem.lines.filter((line) => line.includes(char));
    if (lines.length) hits.push({ poem, lines });
  }
  hits.sort((a, b) => Number(b.poem.textbook) - Number(a.poem.textbook));
  return hits;
}

export function feihuaMenu(pace: Pace = "base"): { char: string; count: number }[] {
  return FEIHUA_CHARS.map((char) => ({
    char,
    count: poemsWithChar(char, pace).length,
  })).filter((item) => item.count > 0);
}

function distractors(answer: string, pace: Pace, rng: () => number, forbid: Set<string>): string[] {
  const source = linesOf(pace);
  const bag = shuffle(
    source.filter((line) => !forbid.has(line.line) && Math.abs(hanCount(line.line) - hanCount(answer)) <= 3),
    rng,
  );
  const loose = bag.length >= 3 ? bag : shuffle(source.filter((line) => !forbid.has(line.line)), rng);
  const texts: string[] = [];
  for (const line of loose) {
    if (texts.length >= 8) break;
    if (line.line !== answer && !texts.includes(line.line)) texts.push(line.line);
  }
  return texts;
}

function verseChoices(answer: string, wrongs: string[], prefix: string, rng: () => number): Choice[] | null {
  const answerBare = optionText(answer);
  if (answerBare.length < 2) return null;
  const picked = new Map<string, boolean>([[answerBare, true]]);
  for (const text of wrongs) {
    const bare = optionText(text);
    if (bare.length < 2 || picked.has(bare)) continue;
    picked.set(bare, false);
    if (picked.size >= 4) break;
  }
  if (picked.size < 4) return null;
  return shuffle(
    [...picked.entries()].map(([text, ok], index) => ({ id: `${prefix}${index}-${text}`, text, ok })),
    rng,
  );
}

export function makeLineBlank(pace: Pace, rngIn?: () => number): LineBlankQ | null {
  const rng = rngOf(rngIn);
  const pool = poemPool(pace);
  const poem = pick(pool, rng);
  const usable = poem.lines.filter((line) => hanCount(line) >= 4);
  if (usable.length < 2) return null;
  const hidden = pick(usable, rng);
  const options = verseChoices(hidden, distractors(hidden, pace, rng, new Set(poem.lines)), "b", rng);
  if (!options) return null;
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
    linesOf(pace).flatMap((item) => [...(item.line.match(/\p{Script=Han}/gu) ?? [])]).filter((ch) => ch !== at.ch && !line.includes(ch)),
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

function hanWords(line: string, size: number): { before: string; word: string; after: string }[] {
  const found: { before: string; word: string; after: string }[] = [];
  let index = 0;
  while (index < line.length) {
    if (!/\p{Script=Han}/u.test(line[index])) {
      index += 1;
      continue;
    }
    const start = index;
    let run = "";
    while (index < line.length && /\p{Script=Han}/u.test(line[index])) {
      run += line[index];
      index += 1;
    }
    for (let offset = 0; offset + size <= run.length; offset += size) {
      const at = start + offset;
      found.push({ before: line.slice(0, at), word: run.slice(offset, offset + size), after: line.slice(at + size) });
    }
  }
  return found;
}

export function makeWordBlank(pace: Pace, rngIn?: () => number): WordBlankQ | null {
  const rng = rngOf(rngIn);
  const pool = poemPool(pace).filter((poem) => poem.lines.some((line) => hanWords(line, 2).length >= 2));
  if (!pool.length) return null;
  const poem = pick(pool, rng);
  const spots = poem.lines.flatMap((line) => hanWords(line, 2));
  const spot = pick(spots, rng);
  const bag = shuffle(
    linesOf(pace).flatMap((item) => hanWords(item.line, 2).map((itemWord) => itemWord.word)).filter((word) => word !== spot.word && !poem.lines.some((line) => line.includes(word))),
    rng,
  );
  const optionsText = [spot.word];
  for (const word of bag) {
    if (optionsText.length >= 4) break;
    if (!optionsText.includes(word)) optionsText.push(word);
  }
  if (optionsText.length < 4) return null;
  return {
    kind: "word",
    poem,
    before: spot.before,
    after: spot.after,
    answer: spot.word,
    options: shuffle(
      optionsText.map((text, index) => ({ id: `w${index}-${text}`, text, ok: text === spot.word })),
      rng,
    ),
  };
}

export function makeBlank(pace: Pace, rngIn?: () => number): BlankQ | null {
  const rng = rngOf(rngIn);
  const roll = rng();
  if (roll < 0.45) return makeWordBlank(pace, rng) ?? makeLineBlank(pace, rng);
  if (roll < (pace === "base" ? 0.7 : 0.85)) return makeCharBlank(pace, rng) ?? makeWordBlank(pace, rng);
  return makeLineBlank(pace, rng);
}

const titleCounts = new Map<string, number>();
for (const poem of POEMS) titleCounts.set(poem.title, (titleCounts.get(poem.title) ?? 0) + 1);

function authorChoices(poem: Poem, pace: Pace, rng: () => number): Choice[] | null {
  if (!poem.author || poem.author === "无名氏" || poem.author === "佚名") return null;
  const peers = poemPool(pace).filter((item) => item.author !== poem.author && item.author !== "无名氏");
  const sameDynasty = peers.filter((item) => item.dynasty === poem.dynasty).map((item) => item.author);
  const others = peers.map((item) => item.author);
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
  const poem = pick(pool, rng);
  const roll = rng();
  if (roll < 0.34 && poem.author !== "无名氏") {
    const options = authorChoices(poem, pace, rng);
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
    const titles = distractors(line, pace, rng, new Set(poem.lines))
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
  const options = verseChoices(line, distractors(line, pace, rng, new Set(poem.lines)), "l", rng);
  if (!options) return null;
  return {
    kind: "line",
    prompt: `《${poem.title}》里，有哪一句？`,
    poem,
    focusLine: line,
    options,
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

export type PairKind = "line" | "title" | "author" | "image";

export type PairCard = { id: string; text: string };

export type PairBoard = {
  kind: PairKind;
  leftLabel: string;
  rightLabel: string;
  poem: Poem;
  lefts: PairCard[];
  rights: PairCard[];
};

const PAIR_META: Record<PairKind, { left: string; right: string }> = {
  line: { left: "上句", right: "下句" },
  title: { left: "诗名", right: "名句" },
  author: { left: "作者", right: "作品" },
  image: { left: "意象", right: "诗句" },
};

const IMAGE_CHARS = ["花", "月", "春", "风", "山", "水", "云", "雨", "雪", "夜", "日", "江", "柳"];

function pairCount(): number {
  return 4;
}

function shortLine(line: string): boolean {
  const count = hanCount(line);
  return count >= 4 && count <= 12;
}

function takeCards(items: { poem: Poem; left: string; right: string }[], count: number, rng: () => number): { poem: Poem; left: string; right: string }[] {
  const picked: { poem: Poem; left: string; right: string }[] = [];
  const lefts = new Set<string>();
  const rights = new Set<string>();
  for (const item of shuffle(items, rng)) {
    if (lefts.has(item.left) || rights.has(item.right)) continue;
    lefts.add(item.left);
    rights.add(item.right);
    picked.push(item);
    if (picked.length === count) break;
  }
  return picked;
}

export function makePairs(kind: PairKind, pace: Pace, rngIn?: () => number): PairBoard | null {
  const rng = rngOf(rngIn);
  const count = pairCount();
  const pool = poemPool(pace);
  let items: { poem: Poem; left: string; right: string }[] = [];
  if (kind === "line") {
    for (const poem of pool) {
      for (let index = 0; index < poem.lines.length - 1; index += 1) {
        const left = poem.lines[index];
        const right = poem.lines[index + 1];
        if (!shortLine(left) || !shortLine(right)) continue;
        items.push({ poem, left, right });
        break;
      }
    }
  } else if (kind === "title") {
    items = pool
      .filter((poem) => shortLine(poem.lines[0]) && hanCount(poem.title) >= 2 && hanCount(poem.title) <= 8)
      .map((poem) => ({ poem, left: poem.title, right: poem.lines[0] }));
  } else if (kind === "author") {
    items = pool
      .filter((poem) => poem.author && poem.author !== "无名氏" && hanCount(poem.title) <= 8)
      .map((poem) => ({ poem, left: poem.author, right: `《${poem.title}》` }));
  } else {
    for (const char of IMAGE_CHARS) {
      const poem = pool.find((item) => item.lines.some((line) => shortLine(line) && line.includes(char)));
      const line = poem?.lines.find((item) => shortLine(item) && item.includes(char));
      if (poem && line) items.push({ poem, left: char, right: line });
    }
  }
  if (kind === "line") {
    items = items.map((item) => ({ ...item, left: optionText(item.left), right: optionText(item.right) }));
  }
  const picked = takeCards(items, count, rng);
  if (picked.length < count) return null;
  const cards = picked.map((item, index) => ({ id: `${kind}-${index}`, left: item.left, right: item.right }));
  return {
    kind,
    leftLabel: PAIR_META[kind].left,
    rightLabel: PAIR_META[kind].right,
    poem: picked[0].poem,
    lefts: shuffle(cards.map((card) => ({ id: card.id, text: card.left })), rng),
    rights: shuffle(cards.map((card) => ({ id: card.id, text: card.right })), rng),
  };
}

export type OrderRound = { poem: Poem; lines: string[] };

function collect<T>(count: number, make: () => T | null): T[] {
  const out: T[] = [];
  let guard = 0;
  while (out.length < count && guard < count * 8) {
    guard += 1;
    const item = make();
    if (item) out.push(item);
  }
  return out;
}

export function makeBlankPack(pace: Pace, count = 10): BlankQ[] {
  return collect(count, () => makeBlank(pace) ?? takeBlank(pace));
}

export function makeQuizPack(pace: Pace, count = 10): QuizQ[] {
  return collect(count, () => makeQuiz(pace) ?? takeQuiz(pace));
}

export function makeMatchPack(pace: Pace, kind: PairKind, count = 10): PairBoard[] {
  return collect(count, () => makePairs(kind, pace) ?? makePairs("line", pace));
}

export function makeOrderPack(pace: Pace, count = 10): OrderRound[] {
  return collect(count, () => makeOrder(pace));
}

const PAPER_KINDS: PairKind[] = ["line", "title", "author", "image"];

export type PaperSet = {
  blank: BlankQ[];
  quiz: QuizQ[];
  match: PairBoard[];
  order: OrderRound[];
};

export function makePaper(pace: Pace): PaperSet {
  return {
    blank: makeBlankPack(pace),
    quiz: makeQuizPack(pace),
    match: collect(5, () => {
      const kind = PAPER_KINDS[Math.floor(Math.random() * PAPER_KINDS.length)];
      return makePairs(kind, pace) ?? makePairs("line", pace);
    }),
    order: makeOrderPack(pace, 5),
  };
}

export function makeOrder(pace: Pace, rngIn?: () => number): OrderRound | null {
  const rng = rngOf(rngIn);
  const limit = pace === "base" ? 6 : 8;
  const bag = poemPool(pace).filter((poem) => poem.lines.length >= 4 && poem.lines.length <= limit && poem.lines.every(shortLine));
  const titled = bag.filter((poem) => hanCount(poem.title) <= 12);
  const pool = titled.length >= 8 ? titled : bag;
  if (!pool.length) return null;
  const poem = pick(pool, rng);
  let lines = shuffle([...poem.lines], rng);
  for (let guard = 0; guard < 8 && lines.every((line, index) => line === poem.lines[index]); guard += 1) {
    lines = shuffle([...poem.lines], rng);
  }
  return { poem, lines };
}

export function takeBlank(pace: Pace): BlankQ {
  for (let i = 0; i < 24; i += 1) {
    const blank = makeBlank(pace);
    if (blank) return blank;
  }
  const line = makeLineBlank(pace);
  if (line) return line;
  const poem = poemPool(pace)[0] ?? POEMS[0];
  return {
    kind: "line",
    poem,
    lines: poem.lines.map((text, index) => ({ text, hidden: index === 1 })),
    options: poem.lines.slice(0, 4).map((text, index) => ({ id: `f${index}`, text: optionText(text), ok: index === 1 })),
    answer: poem.lines[1] ?? poem.lines[0],
  };
}

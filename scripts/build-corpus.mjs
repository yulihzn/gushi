import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Converter } from "opencc-js";

const toCn = Converter({ from: "t", to: "cn" });
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sourceCandidates = [
  path.join(root, ".cache", "chinese-poetry"),
  path.join(root, ".cache", "chinese-poetry-master"),
];
const source = sourceCandidates.find((dir) => existsSync(path.join(dir, "全唐诗"))) ?? sourceCandidates[0];
const outDir = path.join(root, "public", "corpus");
const SHARD = 200;
const probe = process.argv.includes("--probe");

const SKIP_TOP = new Set(["御定全唐诗", "御定全唐詩", "rank", "strains", "images", "img", "loader", ".git", ".github", "error"]);
const SKIP_FILE = /author|三百首|tangshisanbaishou|README|表面结构字/i;

const TANG = { id: "tangshi", name: "唐诗", blurb: "整部唐诗。想背哪首，就搜诗名。" };
const SONG = { id: "songshi", name: "宋诗", blurb: "整部宋诗。先搜熟悉的诗名。" };
const FOLDERS = {
  宋词: { id: "ci", name: "宋词", blurb: "长短句。可以先读，再盖住背。" },
  诗经: { id: "shijing", name: "诗经", blurb: "最早的诗。句子短，适合出声读。" },
  楚辞: { id: "chuci", name: "楚辞", blurb: "屈原他们的长歌。" },
  论语: { id: "lunyu", name: "论语", blurb: "孔子和弟子的话，一句一句背。" },
  蒙学: { id: "mengxue", name: "蒙学", blurb: "三字经、千家诗这些开蒙读本。" },
  元曲: { id: "yuanqu", name: "元曲", blurb: "唱出来的诗。" },
  五代诗词: { id: "wudai", name: "五代诗词", blurb: "唐和宋之间的诗词。" },
  曹操诗集: { id: "caocao", name: "曹操诗集", blurb: "曹操写的诗。" },
  纳兰性德: { id: "nalan", name: "纳兰性德", blurb: "纳兰性德的诗词。" },
  幽梦影: { id: "youmeng", name: "幽梦影", blurb: "很短的句子，像小纸条。" },
  水墨唐诗: { id: "shuimo", name: "水墨唐诗", blurb: "另一组唐诗，可以搜着背。" },
  四书五经: { id: "sishu", name: "四书五经", blurb: "儒家的经典，篇幅会长一些。" },
};
const ORDER = ["tangshi", "ci", "mengxue", "shijing", "songshi", "chuci", "yuanqu", "wudai", "nalan", "caocao", "lunyu", "sishu", "youmeng", "shuimo"];

function loadExtra() {
  const src = readFileSync(new URL("./build-poems.mjs", import.meta.url), "utf8");
  const match = src.match(/const EXTRA = \{([\s\S]*?)\n\};/);
  if (!match) throw new Error("EXTRA map missing");
  const extra = {};
  for (const line of match[1].split("\n")) {
    const item = line.match(/^\s*(.+?):\s*"(.+)"/);
    if (item) extra[item[1]] = item[2];
  }
  return extra;
}

const EXTRA = loadExtra();

function simplify(text) {
  const converted = toCn(String(text)).replaceAll("青明时节", "清明时节");
  let out = "";
  for (const ch of converted) out += EXTRA[ch] ?? ch;
  return out;
}

function cleanNotes(text) {
  if (typeof text !== "string") return "";
  return text.replace(/[（(][^）)]*[）)]/g, "").replace(/\s+/g, "").trim();
}

function hanzi(text) {
  return (text.match(/\p{Script=Han}/gu) ?? []).join("");
}

function cleanTitle(title) {
  return [...simplify(cleanNotes(title || ""))].slice(0, 36).join("");
}

function cleanAuthor(author) {
  let text = simplify(cleanNotes(author || ""));
  text = text.replace(/^(先秦|五代|唐|宋|元|明|清|汉|晋|隋|金)代[:：·\s]*/, "");
  text = text.replace(/^(唐|宋|元|明|清|汉|晋|隋|金)[:：·]/, "");
  if (!text || text === "不详" || text === "佚名" || text === "无名氏" || text === "未知") return "无名氏";
  return [...text].slice(0, 24).join("");
}

function fnv(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

function breakLong(line) {
  if ([...line].length <= 36) return [line];
  const bits = line.split(/([，。！？；、])/).filter(Boolean);
  const chunks = [];
  let buf = "";
  const push = () => {
    if (buf) chunks.push(buf);
    buf = "";
  };
  for (const bit of bits) {
    if (/^[，。！？；、]$/.test(bit)) {
      buf += bit;
      push();
    } else if ([...bit].length > 36) {
      push();
      const chars = [...bit];
      for (let i = 0; i < chars.length; i += 18) chunks.push(chars.slice(i, i + 18).join(""));
    } else buf += bit;
  }
  push();
  return chunks.length ? chunks : [line];
}

function normalizeLines(raw) {
  const lines = [];
  for (const item of raw) {
    const cleaned = simplify(cleanNotes(item));
    if (!cleaned || !hanzi(cleaned)) continue;
    for (const piece of cleaned.split(/\n+/)) {
      for (const bit of breakLong(piece)) {
        if (hanzi(bit)) lines.push(bit);
      }
    }
  }
  return lines;
}

function asLines(value) {
  if (!Array.isArray(value) || value.length === 0) return null;
  const lines = [];
  for (const item of value) {
    if (typeof item === "string") {
      lines.push(item);
      continue;
    }
    if (Array.isArray(item)) {
      const inner = asLines(item);
      if (!inner) return null;
      lines.push(...inner);
      continue;
    }
    if (item && typeof item === "object") {
      if (item.title || item.paragraphs || item.chapter || item.author || item.rhythmic || Array.isArray(item.content)) return null;
      const text = item.content ?? item.line ?? item.text ?? item.paragraph;
      if (typeof text !== "string") return null;
      lines.push(text);
      continue;
    }
    return null;
  }
  return lines;
}

function firstString(...values) {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value;
  }
  return "";
}

function collectionFor(rel) {
  const parts = rel.split("/");
  if (parts.length < 2) return null;
  const file = parts[parts.length - 1];
  if (parts[0] === "全唐诗") return file.startsWith("poet.song") ? SONG : TANG;
  if (FOLDERS[parts[0]]) return FOLDERS[parts[0]];
  return { id: `x${fnv(parts[0])}`, name: parts[0], blurb: "诗库里的这一层。" };
}

const buckets = new Map();
const seen = new Set();
const namedHeads = new Set();
const usedIds = new Set();
const deferred = [];
let written = 0;

function bucket(meta) {
  let found = buckets.get(meta.id);
  if (!found) {
    found = { meta, shard: [], shardIndex: 0, catalog: [] };
    buckets.set(meta.id, found);
  }
  return found;
}

function flush(box) {
  if (probe || !box.shard.length) return;
  const dir = path.join(outDir, box.meta.id);
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, `${box.shardIndex}.json`), JSON.stringify(box.shard));
  box.shardIndex += 1;
  box.shard = [];
}

function uniqueId(collection, author, title, head) {
  let id = fnv(`${collection}\n${author}\n${title}\n${head}`);
  while (usedIds.has(id)) id = `${id}x`;
  usedIds.add(id);
  return id;
}

function commit(meta, title, author, lines, head) {
  const key = `${author}|${head}`;
  if (seen.has(key)) return;
  seen.add(key);
  if (author !== "无名氏") namedHeads.add(head);
  const id = uniqueId(meta.id, author, title, head);
  const box = bucket(meta);
  box.shard.push({ id, title, author, lines });
  box.catalog.push([id, title, author]);
  written += 1;
  if (box.shard.length >= SHARD) flush(box);
  if (written % 5000 === 0) console.log(`poems ${written}`);
}

function emit(meta, title, author, rawLines) {
  const lines = normalizeLines(rawLines);
  if (hanzi(lines.join("")).length < 4) return;
  const parts = lines.length > 80 ? chunk(lines, 40) : [lines];
  parts.forEach((part, index) => {
    const base = title && title !== "未题" ? title : hanzi(part[0]).slice(0, 8) || "未题";
    const partTitle = parts.length > 1 ? `${base} · ${index + 1}` : base;
    const head = hanzi(part[0]).slice(0, 24);
    if (!head) return;
    const item = { meta, title: partTitle || "未题", author: author || "无名氏", lines: part, head };
    if (item.author === "无名氏") deferred.push(item);
    else commit(item.meta, item.title, item.author, item.lines, item.head);
  });
}

function chunk(lines, size) {
  const parts = [];
  for (let i = 0; i < lines.length; i += size) parts.push(lines.slice(i, i + size));
  return parts;
}

function visit(node, ctx, meta) {
  if (Array.isArray(node)) {
    for (const item of node) visit(item, ctx, meta);
    return;
  }
  if (!node || typeof node !== "object") return;
  const sub = typeof node.subchapter === "string" && !node.subchapter.includes("/") ? node.subchapter : "";
  const ownTitle = firstString(sub, node.title, node.rhythmic, node.chapter, node.section);
  const ownAuthor = typeof node.author === "string" ? node.author : "";
  const title = cleanTitle(ownTitle) || ctx.title || "未题";
  const author = ownAuthor ? cleanAuthor(ownAuthor) : ctx.author || "无名氏";
  const lines = asLines(node.paragraphs) || asLines(node.para) || asLines(node.content);
  if (lines) {
    emit(meta, title, author, lines);
    return;
  }
  if (typeof node.content === "string") {
    const bits = [node.content];
    if (Array.isArray(node.comment)) {
      for (const note of node.comment) if (typeof note === "string") bits.push(note);
    }
    const fallback = hanzi(simplify(node.content)).slice(0, 10);
    emit(meta, cleanTitle(ownTitle) || fallback || "未题", meta.id === "youmeng" ? (author === "无名氏" ? "张潮" : author) : author, bits);
    return;
  }
  const next = {
    title: cleanTitle(ownTitle) || ctx.title,
    author: ownAuthor ? cleanAuthor(ownAuthor) : ctx.author,
  };
  for (const key of ["content", "paragraphs", "chapters", "poems", "sections", "children", "data", "volume"]) {
    if (node[key] && typeof node[key] === "object") visit(node[key], next, meta);
  }
}

function ingest(data, meta) {
  const before = written + deferred.length;
  visit(data, { title: "", author: "" }, meta);
  if (written + deferred.length === before && data && typeof data === "object" && !Array.isArray(data)) {
    for (const value of Object.values(data)) {
      if (Array.isArray(value)) visit(value, { title: "", author: "" }, meta);
    }
  }
}

function walk(dir, rel, out) {
  const entries = readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name, "zh"));
  for (const entry of entries) {
    if (entry.name.startsWith(".")) continue;
    const childRel = rel ? `${rel}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      if (!rel && SKIP_TOP.has(entry.name)) continue;
      if (entry.name === "error") continue;
      walk(path.join(dir, entry.name), childRel, out);
      continue;
    }
    if (!entry.name.endsWith(".json") || SKIP_FILE.test(entry.name)) continue;
    out.push(childRel);
  }
}

function describe(node) {
  if (Array.isArray(node)) return `array(${node.length}) ${node[0] ? describe(node[0]) : ""}`;
  if (node && typeof node === "object") return `{${Object.keys(node).slice(0, 10).join(",")}}`;
  return typeof node;
}

if (!existsSync(source)) {
  console.error("missing clone at .cache/chinese-poetry");
  process.exit(1);
}

const files = [];
walk(source, "", files);
console.log(`json files ${files.length}`);

if (probe) {
  const seenTop = new Set();
  for (const rel of files) {
    const top = rel.split("/")[0];
    if (seenTop.has(top)) continue;
    seenTop.add(top);
    const abs = path.join(source, rel);
    try {
      const data = JSON.parse(readFileSync(abs, "utf8").replace(/^\uFEFF/, ""));
      const before = written + deferred.length;
      const meta = collectionFor(rel);
      if (meta) ingest(data, meta);
      const sample = buckets.get(meta?.id)?.catalog.at(-1);
      console.log(`${top} :: ${rel} :: ${describe(data)} :: +${written + deferred.length - before} :: ${sample ? sample[1] : "-"}`);
    } catch (error) {
      console.log(`${top} :: ${rel} :: ERROR ${error.message}`);
    }
  }
  process.exit(0);
}

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

let fileIndex = 0;
for (const rel of files) {
  fileIndex += 1;
  const meta = collectionFor(rel);
  if (!meta) continue;
  const abs = path.join(source, rel);
  try {
    if (statSync(abs).size > 80 * 1024 * 1024) {
      console.warn("skip large", rel);
      continue;
    }
    const data = JSON.parse(readFileSync(abs, "utf8").replace(/^\uFEFF/, ""));
    const before = written;
    ingest(data, meta);
    if (fileIndex % 25 === 0 || written - before > 0 && fileIndex % 10 === 0) {
      console.log(`${fileIndex}/${files.length} ${rel} +${written - before}`);
    }
  } catch (error) {
    console.warn("skip", rel, error.message);
  }
}

for (const item of deferred) {
  if (namedHeads.has(item.head)) continue;
  commit(item.meta, item.title, item.author, item.lines, item.head);
}
deferred.length = 0;

const collections = [...buckets.values()]
  .filter((box) => box.catalog.length)
  .sort((a, b) => {
    const ai = ORDER.indexOf(a.meta.id);
    const bi = ORDER.indexOf(b.meta.id);
    return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
  });

for (const box of collections) flush(box);

for (const box of collections) {
  const dir = path.join(outDir, box.meta.id);
  mkdirSync(dir, { recursive: true });
  writeFileSync(path.join(dir, "catalog.json"), JSON.stringify({ shardSize: SHARD, items: box.catalog }));
  console.log(`${box.meta.name} ${box.catalog.length}`);
}

writeFileSync(
  path.join(outDir, "manifest.json"),
  JSON.stringify({
    source: "chinese-poetry",
    collections: collections.map((box) => ({
      id: box.meta.id,
      name: box.meta.name,
      blurb: box.meta.blurb,
      count: box.catalog.length,
      shardSize: SHARD,
    })),
  }),
);

console.log(`done ${written}`);

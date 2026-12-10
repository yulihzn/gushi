export const INITIALS = ["b", "p", "m", "f", "d", "t", "n", "l", "g", "k", "h", "j", "q", "x", "zh", "ch", "sh", "r", "z", "c", "s", "y", "w"];

export const FINAL_GROUPS: { name: string; items: string[] }[] = [
  { name: "单韵母", items: ["a", "o", "e", "i", "u", "ü"] },
  { name: "复韵母", items: ["ai", "ei", "ui", "ao", "ou", "iu", "ie", "üe", "er"] },
  { name: "鼻韵母", items: ["an", "en", "in", "un", "ün", "ang", "eng", "ing", "ong"] },
  { name: "带介音", items: ["ia", "iao", "ian", "iang", "iong", "ua", "uo", "uai", "uan", "uang", "ueng", "üan"] },
];

export const TONES: { id: number; label: string }[] = [
  { id: 1, label: "ā" },
  { id: 2, label: "á" },
  { id: 3, label: "ǎ" },
  { id: 4, label: "à" },
  { id: 0, label: "轻" },
];

const JQXY = new Set(["j", "q", "x", "y"]);
const MARK: Record<string, string> = {
  a: "āáǎà",
  o: "ōóǒò",
  e: "ēéěè",
  i: "īíǐì",
  u: "ūúǔù",
  ü: "ǖǘǚǜ",
};

function normalize(initial: string, final: string) {
  let fin = final;
  if (JQXY.has(initial) && fin.includes("ü")) fin = fin.replaceAll("ü", "u");
  if (initial) return initial + fin;
  if (fin.includes("ü")) return "y" + fin.replaceAll("ü", "u");
  if (fin === "i" || fin === "in" || fin === "ing") return "y" + fin;
  if (fin === "iu") return "you";
  if (fin.startsWith("i")) return "y" + fin.slice(1);
  if (fin === "u") return "wu";
  if (fin === "ui") return "wei";
  if (fin === "un") return "wen";
  if (fin === "ueng") return "weng";
  if (fin.startsWith("u")) return "w" + fin.slice(1);
  return fin;
}

function toneVowel(body: string, tone: number) {
  const mark = (vowel: string) => MARK[vowel][tone - 1];
  if (body.includes("a")) return body.replace("a", mark("a"));
  if (body.includes("o")) return body.replace("o", mark("o"));
  if (body.includes("e")) return body.replace("e", mark("e"));
  if (body.includes("iu")) return body.replace("u", mark("u"));
  if (body.includes("ui")) return body.replace("i", mark("i"));
  const index = body.search(/[iuü]/);
  if (index < 0) return body;
  const vowel = body[index];
  return body.slice(0, index) + mark(vowel) + body.slice(index + 1);
}

export function spell(initial: string, final: string, tone: number) {
  if (!final) return "";
  const plain = normalize(initial, final);
  if (tone < 1 || tone > 4) return plain;
  return toneVowel(plain, tone);
}

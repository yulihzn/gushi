import { pinyin } from "pinyin-pro";

export type PyCell = { ch: string; py: string; han: boolean; open: boolean };

const ASK = new Set("处相中尽空朝看重乐传教将应兴燕华调曲载降觉发差弹");

const HAN = /\p{Script=Han}/u;

function hit(set: string, ch: string) {
  return ch.length === 1 && set.includes(ch);
}

function beside(chars: string[], index: number, step: -1 | 1): string {
  for (let i = index + step; i >= 0 && i < chars.length; i += step) {
    if (HAN.test(chars[i])) return chars[i];
  }
  return "";
}

function settle(chars: string[], index: number, auto: string): string | null {
  const ch = chars[index];
  const prev = beside(chars, index, -1);
  const next = beside(chars, index, 1);
  const line = chars.join("");

  if (ch === "斜") return null;
  if (ch === "还") {
    if (!next || hit("乡家来旧府期镳", next) || hit("未北往先", prev)) return "huán";
    if (next === "寝" || (next === "掩" && line.includes("还掩故园"))) return "huán";
    return "hái";
  }
  if (ch === "少") {
    if (hit("小妇孤壮年", next) || prev === "年" || prev === "掾") return "shào";
    return "shǎo";
  }
  if (ch === "衰") return prev === "毛" ? "cuī" : "shuāi";
  if (ch === "骑") {
    if (next === "马" || next === "鹤") return "qí";
    if (prev === "车" || prev === "轻" || prev === "留") return "jì";
    return null;
  }
  if (ch === "长") {
    if (prev === "草" || prev === "生" || hit("大生相", next)) return "zhǎng";
    return "cháng";
  }
  if (ch === "行") {
    if (hit("一两几数千万", prev) || prev === "同" || prev === "雁") return "háng";
    return "xíng";
  }
  if (ch === "更") {
    if (hit("一二三四五初", prev) || next === "深" || next === "衣" || prev === "寒") return "gēng";
    return "gèng";
  }
  if (ch === "数") {
    if (prev === "细" || prev === "重" || hit("花问寒几", next)) return "shǔ";
    return "shù";
  }
  if (ch === "为") return prev === "无" || prev === "分" || prev === "何" ? "wéi" : null;
  if (ASK.has(ch)) return null;
  return auto;
}

export function lineCells(line: string, verified = false): PyCell[] {
  const chars = Array.from(line);
  if (!chars.length) return [];
  if (!verified) return chars.map((ch) => ({ ch, py: "", han: HAN.test(ch), open: false }));
  let reads: string[] = [];
  try {
    reads = pinyin(line, { toneType: "symbol", type: "array" });
  } catch {
    reads = [];
  }
  const aligned = reads.length === chars.length;
  return chars.map((ch, index) => {
    const han = HAN.test(ch);
    if (!han) return { ch, py: "", han: false, open: false };
    const auto = aligned ? reads[index] : pinyin(ch, { toneType: "symbol" });
    const raw = auto && auto !== ch ? auto : "";
    const decided = settle(chars, index, raw);
    if (decided === null) return { ch, py: "", han: true, open: true };
    return { ch, py: decided, han: true, open: false };
  });
}

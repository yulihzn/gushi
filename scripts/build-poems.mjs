import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { Converter } from "opencc-js";

const toCn = Converter({ from: "t", to: "cn" });

const EXTRA = {
  爲: "为",
  為: "为",
  裡: "里",
  裏: "里",
  溼: "湿",
  濕: "湿",
  峯: "峰",
  眾: "众",
  衆: "众",
  牀: "床",
  羣: "群",
  祕: "秘",
  麼: "么",
  恆: "恒",
  悅: "悦",
  恥: "耻",
  慾: "欲",
  沒: "没",
  說: "说",
  對: "对",
  會: "会",
  來: "来",
  這: "这",
  時: "时",
  過: "过",
  還: "还",
  進: "进",
  個: "个",
  門: "门",
  開: "开",
  長: "长",
  東: "东",
  車: "车",
  書: "书",
  飛: "飞",
  馬: "马",
  魚: "鱼",
  鳥: "鸟",
  雲: "云",
  電: "电",
  風: "风",
  頭: "头",
  無: "无",
  國: "国",
  發: "发",
  與: "与",
  詩: "诗",
  靜: "静",
  鶴: "鹤",
  樓: "楼",
  黃: "黄",
  愛: "爱",
  懷: "怀",
  舊: "旧",
  廣: "广",
  應: "应",
  親: "亲",
  見: "见",
  聞: "闻",
  問: "问",
  學: "学",
  讀: "读",
  經: "经",
  點: "点",
  樣: "样",
  從: "从",
  後: "后",
  獨: "独",
  歸: "归",
  鄉: "乡",
  遠: "远",
  近: "近",
  萬: "万",
  歲: "岁",
  華: "华",
  葉: "叶",
  園: "园",
  關: "关",
  開: "开",
  聲: "声",
  處: "处",
  幾: "几",
  條: "条",
  樂: "乐",
  興: "兴",
  當: "当",
  盡: "尽",
  絕: "绝",
  綠: "绿",
  紅: "红",
  藍: "蓝",
  青: "青",
  白: "白",
  兩: "两",
  個: "个",
  麗: "丽",
  鳴: "鸣",
  鷺: "鹭",
  嶺: "岭",
  吳: "吴",
  萬: "万",
  船: "船",
  窗: "窗",
  含: "含",
  西: "西",
  千: "千",
  秋: "秋",
  雪: "雪",
  閒: "闲",
  猨: "猿",
  袞: "滚",
  衮: "滚",
  桮: "杯",
  壻: "婿",
  荅: "答",
  馀: "余",
};

function simplify(text) {
  const converted = toCn(String(text)).replaceAll("青明时节", "清明时节");
  let out = "";
  for (const ch of converted) out += EXTRA[ch] ?? ch;
  return out;
}

function hanzi(text) {
  return (text.match(/\p{Script=Han}/gu) ?? []).join("");
}

function cleanNotes(text) {
  if (typeof text !== "string") return "";
  return text.replace(/[（(][^）)]*[）)]/g, "").replace(/\s+/g, "").trim();
}

function splitShiParagraph(paragraph) {
  const cleaned = cleanNotes(paragraph);
  if (!cleaned) return [];
  const bits = cleaned.split(/([，。！？；])/).filter(Boolean);
  const chunks = [];
  let buf = "";
  for (const bit of bits) {
    if (/^[，。！？；]$/.test(bit)) {
      buf += bit;
      chunks.push(buf);
      buf = "";
    } else if (buf) {
      chunks.push(buf);
      buf = bit;
    } else {
      buf = bit;
    }
  }
  if (buf) chunks.push(buf);
  const counts = chunks.map((c) => hanzi(c).length);
  const splittable =
    chunks.length > 1 && counts.every((n) => n >= 4 && n <= 8);
  if (!splittable) return [cleaned];
  const ending = cleaned.at(-1) ?? "";
  return chunks.map((chunk, i) => {
    const core = hanzi(chunk);
    const isLast = i === chunks.length - 1;
    if (!isLast) return `${core}，`;
    if (/[。！？]/.test(ending)) return `${core}${ending}`;
    if (chunks.length % 2 === 0) return `${core}。`;
    return `${core}，`;
  });
}

const TITLE_BY_START = {
  春眠不觉晓: "春晓",
  床前明月光: "静夜思",
  白日依山尽: "登鹳雀楼",
  离离原上草: "赋得古原草送别",
  两个黄鹂鸣: "绝句",
  迟日江山丽: "绝句",
  月落乌啼霜: "枫桥夜泊",
  慈母手中线: "游子吟",
  松下问童子: "寻隐者不遇",
  千山鸟飞绝: "江雪",
  独在异乡为: "九月九日忆山东兄弟",
  秦时明月汉: "出塞",
  黄河远上白: "凉州词",
  葡萄美酒夜: "凉州词",
  朝辞白帝彩: "早发白帝城",
  李白乘舟将: "赠汪伦",
  故人西辞黄: "黄鹤楼送孟浩然之广陵",
  日照香炉生: "望庐山瀑布",
  空山不见人: "鹿柴",
  独坐幽篁里: "竹里馆",
  红豆生南国: "相思",
  渭城朝雨浥: "送元二使安西",
  好雨知时节: "春夜喜雨",
  清明时节雨: "清明",
  京口瓜洲一: "泊船瓜洲",
  墙角数枝梅: "梅花",
  爆竹声中一: "元日",
  横看成岭侧: "题西林壁",
  毕竟西湖六: "晓出净慈寺送林子方",
  泉眼无声惜: "小池",
  胜日寻芳泗: "春日",
  半亩方塘一: "观书有感",
  山外青山楼: "题临安邸",
  应怜屐齿印: "游园不值",
  绿遍山原白: "乡村四月",
  梅子金黄杏: "四时田园杂兴",
  昼出耘田夜: "四时田园杂兴",
  死去元知万: "示儿",
  生当作人杰: "夏日绝句",
  茅檐低小溪: "清平乐·村居",
  明月别枝惊: "西江月·夜行黄沙道中",
  昨夜雨疏风: "如梦令",
  常记溪亭日: "如梦令",
  明月几时有: "水调歌头·明月几时有",
  怒发冲冠凭: "满江红",
  枯藤老树昏: "天净沙·秋思",
  少小离家老: "回乡偶书",
  碧玉妆成一: "咏柳",
  鹅鹅鹅曲项: "咏鹅",
  锄禾日当午: "悯农",
  春种一粒粟: "悯农",
  白毛浮绿水: "咏鹅",
  众鸟高飞尽: "独坐敬亭山",
  野火烧不尽: "赋得古原草送别",
  小时不识月: "古朗月行",
  移舟泊烟渚: "宿建德江",
  春城无处不: "春雪",
  寒雨连江夜: "芙蓉楼送辛渐",
  天门中断楚: "望天门山",
  竹外桃花三: "惠崇春江晚景",
  水光潋滟晴: "饮湖上初晴后雨",
  黑云翻墨未: "六月二十七日望湖楼醉书",
  篱落疏疏一: "宿新市徐公店",
  我家洗砚池: "墨梅",
  千锤万凿出: "石灰吟",
  九州生气恃: "己亥杂诗",
};

function familiarTitle(lines) {
  const head = hanzi(lines[0] ?? "");
  const all = hanzi(lines.join(""));
  const keys = Object.keys(TITLE_BY_START).sort((a, b) => b.length - a.length);
  const hit = keys.find((k) => head.startsWith(k) || all.startsWith(k));
  return hit ? TITLE_BY_START[hit] : "";
}

const CI_AUTHORS = new Set([
  "苏轼",
  "李清照",
  "辛弃疾",
  "岳飞",
  "陆游",
  "范仲淹",
  "晏殊",
  "晏几道",
  "欧阳修",
  "王安石",
  "李之仪",
  "秦观",
  "柳永",
  "朱淑真",
  "蒋捷",
  "纳兰性德",
  "李煜",
  "李璟",
]);

function poemKey(author, lines) {
  return `${author}|${hanzi(lines[0] ?? "").slice(0, 8)}`;
}

function hashId(text) {
  let h = 2166136261;
  for (const ch of text) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 16777619);
  }
  return `p${(h >>> 0).toString(16)}`;
}

const poems = [];
const seen = new Set();

function pushPoem(draft) {
  const lines = draft.lines.map((l) => simplify(l)).filter((l) => hanzi(l).length >= 2);
  if (lines.length < 2) return;
  const author = simplify(draft.author).replace(/\s+/g, "") || "佚名";
  const key = poemKey(author, lines);
  if (seen.has(key)) return;
  let title = simplify(draft.title).replace(/\s+/g, "") || "无题";
  title = title.split("/")[0].trim() || title;
  const familiar = familiarTitle(lines);
  if (familiar) title = familiar;

  const textbook = Boolean(familiarTitle(lines));

  const wider = draft.collection === "shijing" || draft.collection === "chuci" || draft.collection === "caocao";
  const cap = draft.collection === "ci" ? 14 : wider ? 32 : 8;
  if (lines.length > cap) return;
  const hanCount = hanzi(lines.join("")).length;
  if (draft.collection === "ci") {
    if (!CI_AUTHORS.has(author) || lines.length > 14 || hanCount < 12 || hanCount > 180) return;
  }

  seen.add(key);
  poems.push({
    id: draft.id || hashId(`${author}|${title}|${lines[0]}|${poems.length}`),
    title,
    author,
    dynasty: simplify(draft.dynasty || ""),
    collection: draft.collection,
    kind: simplify(draft.kind || ""),
    lines,
    textbook,
  });
}

function ingestNested(file, collection, defaultDynasty) {
  const data = JSON.parse(readFileSync(file, "utf8"));
  for (const group of data.content ?? []) {
    const kind = group.type || "";
    for (const item of group.content ?? []) {
      if (!Array.isArray(item.paragraphs)) continue;
      const rawAuthor = String(item.author ?? "");
      const parsed = rawAuthor.match(/^[（(]([^）)]+)[）)](.*)$/);
      const dynasty = parsed ? parsed[1].replace(/代$/, "") : defaultDynasty;
      const author = parsed ? parsed[2] : rawAuthor;
      const sub = item.subchapter && !String(item.subchapter).includes("/") ? item.subchapter : "";
      const title = sub || item.chapter || item.title || "无题";
      const lines = item.paragraphs.flatMap(splitShiParagraph);
      pushPoem({
        id: item.id,
        title,
        author,
        dynasty,
        collection,
        kind,
        lines,
      });
    }
  }
}

function ingestFlatTang(file) {
  const data = JSON.parse(readFileSync(file, "utf8"));
  for (const item of data) {
    if (!Array.isArray(item.paragraphs)) continue;
    const lines = item.paragraphs.flatMap(splitShiParagraph);
    pushPoem({
      id: item.id,
      title: item.title,
      author: item.author,
      dynasty: "唐",
      collection: "tang",
      kind: (item.tags ?? []).find((t) => /[绝律古乐]/.test(t)) || "唐诗",
      lines,
    });
  }
}

function ingestCi(file) {
  const data = JSON.parse(readFileSync(file, "utf8"));
  for (const item of data) {
    if (!Array.isArray(item.paragraphs)) continue;
    const author = item.author || "佚名";
    const dynasty = author === "李煜" || author === "李璟" ? "五代" : "宋";
    const lines = item.paragraphs.map(cleanNotes).map(simplify).filter((l) => hanzi(l).length >= 2);
    pushPoem({
      id: item.id,
      title: item.rhythmic || "宋词",
      author,
      dynasty,
      collection: "ci",
      kind: item.rhythmic || "词",
      lines,
    });
  }
}

function ingestShijing(file) {
  const data = JSON.parse(readFileSync(file, "utf8"));
  for (const item of data) {
    if (!Array.isArray(item.content)) continue;
    pushPoem({
      title: item.title,
      author: "佚名",
      dynasty: "先秦",
      collection: "shijing",
      kind: item.chapter || "诗经",
      lines: item.content.flatMap((paragraph) => splitShiParagraph(String(paragraph))),
    });
  }
}

function ingestCaocao(file) {
  const data = JSON.parse(readFileSync(file, "utf8"));
  for (const item of data) {
    if (!Array.isArray(item.paragraphs)) continue;
    pushPoem({
      title: item.title,
      author: "曹操",
      dynasty: "汉",
      collection: "caocao",
      kind: "曹操",
      lines: item.paragraphs.flatMap((paragraph) => splitShiParagraph(String(paragraph))),
    });
  }
}

function ingestChuci(file) {
  const data = JSON.parse(readFileSync(file, "utf8"));
  for (const item of data) {
    if (!Array.isArray(item.content)) continue;
    pushPoem({
      title: item.title,
      author: item.author || "屈原",
      dynasty: "先秦",
      collection: "chuci",
      kind: item.section || "楚辞",
      lines: item.content.flatMap((paragraph) => splitShiParagraph(String(paragraph))),
    });
  }
}

ingestNested("raw/tang300.json", "tang", "唐");
ingestFlatTang("raw/tang300-simp.json");
ingestNested("raw/qianjiashi.json", "qianjia", "");
ingestCi("raw/ci300.json");

const cache = ".cache/chinese-poetry-master";
if (existsSync(`${cache}/诗经/shijing.json`)) {
  ingestShijing(`${cache}/诗经/shijing.json`);
  ingestCaocao(`${cache}/曹操诗集/caocao.json`);
  ingestChuci(`${cache}/楚辞/chuci.json`);
}

const PREFER_AUTHOR = {
  白日依山: "王之涣",
  松下问童: "贾岛",
  秦时明月: "王昌龄",
  少小离家: "贺知章",
  床前明月: "李白",
};

function lineBody(poem) {
  return poem.lines.map((l) => hanzi(l)).join("");
}

function similar(a, b) {
  const x = lineBody(a);
  const y = lineBody(b);
  const n = Math.max(x.length, y.length);
  const m = Math.min(x.length, y.length);
  if (!m || n - m > 6) return false;
  let same = 0;
  for (let i = 0; i < m; i += 1) if (x[i] === y[i]) same += 1;
  const ratio = same / n;
  if (a.author === b.author && ratio >= 0.88) return true;
  const ha = hanzi(a.lines[0]);
  const hb = hanzi(b.lines[0]);
  if (ha.slice(0, 4) !== hb.slice(0, 4)) return false;
  if (a.author === "不详" || b.author === "不详" || a.author !== b.author) return ratio >= 0.9;
  return ratio >= 0.82;
}

function keepScore(poem) {
  let s = 0;
  if (poem.textbook) s += 6;
  const prefer = PREFER_AUTHOR[hanzi(poem.lines[0]).slice(0, 4)];
  if (prefer && poem.author === prefer) s += 8;
  if (poem.author === "不详" || poem.author === "佚名") s -= 6;
  if (poem.lines.some((l) => l.includes("不知愁"))) s += 2;
  if (poem.lines.some((l) => l.includes("无改"))) s += 2;
  if (poem.lines.some((l) => l.includes("长征"))) s += 2;
  if (poem.lines.some((l) => l.includes("床前明月"))) s += 3;
  if (poem.collection === "tang") s += 1;
  return s;
}

const kept = [];
const used = new Set();
for (let i = 0; i < poems.length; i += 1) {
  if (used.has(i)) continue;
  const group = [poems[i]];
  used.add(i);
  for (let j = i + 1; j < poems.length; j += 1) {
    if (used.has(j)) continue;
    if (similar(poems[i], poems[j])) {
      group.push(poems[j]);
      used.add(j);
    }
  }
  group.sort((a, b) => keepScore(b) - keepScore(a));
  kept.push(group[0]);
}

for (const poem of kept) {
  const familiar = familiarTitle(poem.lines);
  if (familiar) poem.title = familiar;
  poem.textbook = Boolean(familiar);
  if (poem.author === "不详" || poem.author === "佚名") poem.author = "无名氏";
}

const namedHeads = new Set(
  kept.filter((p) => p.author !== "无名氏").map((p) => hanzi(p.lines[0]).slice(0, 5)),
);
const selected = kept.filter(
  (p) => p.author !== "无名氏" || !namedHeads.has(hanzi(p.lines[0]).slice(0, 5)),
);

const groups = new Map();
for (const poem of selected) {
  const k = `${poem.author}||${poem.title}`;
  if (!groups.has(k)) groups.set(k, []);
  groups.get(k).push(poem);
}
for (const group of groups.values()) {
  if (group.length < 2) continue;
  const seenHints = new Set();
  for (const poem of group) {
    const head = hanzi(poem.lines[0]);
    let n = 4;
    let hint = head.slice(0, n) || "其一";
    while (seenHints.has(hint) && n < head.length) {
      n += 1;
      hint = head.slice(0, n);
    }
    seenHints.add(hint);
    poem.title = `${poem.title}·${hint}`;
  }
}

poems.length = 0;
poems.push(...selected);

const leftover = /[爲為裡裏溼濕峯衆羣恆悅恥慾沒說對會來這時過還進個門開長東車書飛馬魚鳥雲電風頭無國發與詩靜鶴樓黃愛懷舊廣應親見聞問學讀經點樣從後獨歸鄉遠萬歲華葉園關聲處幾條樂當盡絕綠紅兩麗鳴鷺嶺吳]/;
const bad = [];
for (const poem of poems) {
  const blob = `${poem.title}${poem.author}${poem.lines.join("")}`;
  const found = blob.match(leftover);
  if (found) bad.push(`${poem.title}/${poem.author}:${found[0]}`);
}

mkdirSync("src/data", { recursive: true });
writeFileSync("src/data/poems.json", JSON.stringify(poems));

const by = poems.reduce((acc, p) => {
  acc[p.collection] = (acc[p.collection] ?? 0) + 1;
  return acc;
}, {});
const textbook = poems.filter((p) => p.textbook);
const jing = poems.find((p) => p.title.includes("静夜思"));
const chun = poems.find((p) => p.title === "春晓");
const yue = poems.filter((p) => p.lines.some((l) => l.includes("月"))).length;
console.log(JSON.stringify({ total: poems.length, by, textbook: textbook.length, yuePoems: yue, bad: bad.slice(0, 20), badCount: bad.length }, null, 2));
console.log("静夜思", jing);
console.log("春晓", chun);

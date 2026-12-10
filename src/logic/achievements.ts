import { poemById } from "./poems";
import type { Profile } from "../types";

export type Achievement = {
  id: string;
  name: string;
  stamp: string;
  desc: string;
  check: (profile: Profile) => boolean;
};

export function learnedCount(profile: Profile): number {
  return Object.values(profile.learned).filter((item) => item.correct > 0).length;
}

function authorKinds(profile: Profile): number {
  return Object.values(profile.authorCorrect).filter((count) => count > 0).length;
}

function textbookLearned(profile: Profile): number {
  return Object.entries(profile.learned).filter(([id, item]) => item.correct > 0 && poemById(id)?.textbook).length;
}

function recitedAuthors(profile: Profile): number {
  return new Set(profile.recited.map((item) => item.author).filter(Boolean)).size;
}

function hasChars(profile: Profile, chars: string[]): boolean {
  return chars.every((char) => profile.feihuaChars.includes(char));
}

function usedFeihua(profile: Profile): boolean {
  return profile.feihuaCorrect > 0 || profile.feihuaChars.length > 0;
}

export const ACHIEVEMENTS: Achievement[] = [
  { id: "first", name: "开口第一句", stamp: "开口", desc: "第一次答对", check: (p) => p.stars >= 1 },
  { id: "streak3", name: "连对三题", stamp: "三连", desc: "连续答对 3 题", check: (p) => p.bestStreak >= 3 },
  { id: "streak7", name: "七步成诗", stamp: "七步", desc: "连续答对 7 题", check: (p) => p.bestStreak >= 7 },
  { id: "streak12", name: "十二连珠", stamp: "十二", desc: "连续答对 12 题", check: (p) => p.bestStreak >= 12 },
  { id: "daily5", name: "今日小诗童", stamp: "今日", desc: "同一天答对 5 题", check: (p) => p.dailyCount >= 5 },
  { id: "daily10", name: "今日小状元", stamp: "状元", desc: "同一天答对 10 题", check: (p) => p.dailyCount >= 10 },
  { id: "total10", name: "十题入门", stamp: "十题", desc: "累计答对 10 题", check: (p) => p.stars >= 10 },
  { id: "total30", name: "三十题小书童", stamp: "三十", desc: "累计答对 30 题", check: (p) => p.stars >= 30 },
  { id: "total80", name: "八十题小诗人", stamp: "八十", desc: "累计答对 80 题", check: (p) => p.stars >= 80 },
  { id: "total150", name: "诗坛小状元", stamp: "诗坛", desc: "累计答对 150 题", check: (p) => p.stars >= 150 },
  { id: "fh1", name: "飞花初绽", stamp: "飞花", desc: "在飞花令里找过一个字", check: (p) => usedFeihua(p) },
  { id: "fh5", name: "五朵飞花", stamp: "五朵", desc: "用 5 个不同的字找过诗", check: (p) => p.feihuaBestChain >= 5 || p.feihuaChars.length >= 5 },
  { id: "fh8", name: "花开满园", stamp: "满园", desc: "用 8 个不同的字找过诗", check: (p) => p.feihuaBestChain >= 8 || p.feihuaChars.length >= 8 },
  { id: "fh3c", name: "三字飞花使", stamp: "三字", desc: "用 3 个不同的字找过诗", check: (p) => p.feihuaChars.length >= 3 },
  {
    id: "huayue",
    name: "花月成双",
    stamp: "花月",
    desc: "分别用「花」和「月」找过诗",
    check: (p) => p.feihuaChars.includes("花") && p.feihuaChars.includes("月"),
  },
  { id: "blank10", name: "填空小能手", stamp: "填空", desc: "填空答对 10 题", check: (p) => p.blankCorrect >= 10 },
  { id: "quiz10", name: "选择小进士", stamp: "选择", desc: "选择题答对 10 题", check: (p) => p.quizCorrect >= 10 },
  {
    id: "all",
    name: "三园都逛过",
    stamp: "三园",
    desc: "飞花令找过诗，填空和选择题也都答对过",
    check: (p) => usedFeihua(p) && p.blankCorrect > 0 && p.quizCorrect > 0,
  },
  { id: "poem10", name: "认识十首诗", stamp: "十首", desc: "答对过 10 首不同的诗", check: (p) => learnedCount(p) >= 10 },
  { id: "poem30", name: "认识三十首", stamp: "博诗", desc: "答对过 30 首不同的诗", check: (p) => learnedCount(p) >= 30 },
  { id: "day3", name: "三日不断", stamp: "三日", desc: "连续 3 天来读诗", check: (p) => p.dayStreak >= 3 },
  { id: "day7", name: "七日诗约", stamp: "七日", desc: "连续 7 天来读诗", check: (p) => p.dayStreak >= 7 },
  { id: "libai", name: "李白小粉丝", stamp: "太白", desc: "李白的诗答对 5 次", check: (p) => (p.authorCorrect["李白"] ?? 0) >= 5 },
  { id: "dufu", name: "杜甫小访客", stamp: "少陵", desc: "杜甫的诗答对 3 次", check: (p) => (p.authorCorrect["杜甫"] ?? 0) >= 3 },
  { id: "ci5", name: "宋词小客人", stamp: "宋词", desc: "宋词答对 5 题", check: (p) => (p.collectionCorrect.ci ?? 0) >= 5 },
  { id: "peach", name: "六字飞花", stamp: "六字", desc: "在飞花令里找过 6 个不同的字", check: (p) => p.perfectFeihua || p.feihuaChars.length >= 6 },
  { id: "recite1", name: "开口成诵", stamp: "成诵", desc: "背会 1 首诗", check: (p) => p.recited.length >= 1 },
  { id: "recite5", name: "五首成诵", stamp: "五诵", desc: "背会 5 首诗", check: (p) => p.recited.length >= 5 },
  { id: "recite15", name: "十五首小书囊", stamp: "书囊", desc: "背会 15 首诗", check: (p) => p.recited.length >= 15 },
  { id: "streak20", name: "二十连珠", stamp: "二十", desc: "连续答对 20 题", check: (p) => p.bestStreak >= 20 },
  { id: "daily20", name: "今日不停", stamp: "满日", desc: "同一天答对 20 题", check: (p) => p.dailyCount >= 20 },
  { id: "total200", name: "两百题诗豪", stamp: "二百", desc: "累计答对 200 题", check: (p) => p.stars >= 200 },
  { id: "blank1", name: "填空开张", stamp: "开填", desc: "填空答对 1 题", check: (p) => p.blankCorrect >= 1 },
  { id: "blank30", name: "填空三十题", stamp: "补句", desc: "填空答对 30 题", check: (p) => p.blankCorrect >= 30 },
  { id: "quiz1", name: "选择开张", stamp: "开选", desc: "选择题答对 1 题", check: (p) => p.quizCorrect >= 1 },
  { id: "link1", name: "连线开张", stamp: "连线", desc: "完成 1 局诗词连线", check: (p) => p.matchCorrect >= 1 },
  { id: "sort1", name: "排序开张", stamp: "排序", desc: "把 1 首诗的句子排对", check: (p) => p.orderCorrect >= 1 },
  { id: "quiz30", name: "选择三十题", stamp: "点题", desc: "选择题答对 30 题", check: (p) => p.quizCorrect >= 30 },
  { id: "fh20", name: "花开二十", stamp: "花繁", desc: "用 12 个不同的字找过诗", check: (p) => p.feihuaCorrect >= 20 || p.feihuaChars.length >= 12 },
  { id: "fh8c", name: "八字飞花使", stamp: "八字", desc: "用 8 个不同的字找过诗", check: (p) => p.feihuaChars.length >= 8 },
  { id: "shanshui", name: "山水都到过", stamp: "山水", desc: "分别用「山」和「水」找过诗", check: (p) => hasChars(p, ["山", "水"]) },
  { id: "fenghua", name: "风花雪月", stamp: "风月", desc: "飞花令里「风」「花」「雪」「月」都找过", check: (p) => hasChars(p, ["风", "花", "雪", "月"]) },
  { id: "poem5", name: "认识五首诗", stamp: "五首", desc: "答对过 5 首不同的诗", check: (p) => learnedCount(p) >= 5 },
  { id: "poem60", name: "认识六十首", stamp: "六十", desc: "答对过 60 首不同的诗", check: (p) => learnedCount(p) >= 60 },
  { id: "textbook8", name: "课本里的诗", stamp: "课本", desc: "课本里的诗答对 8 首", check: (p) => textbookLearned(p) >= 8 },
  { id: "familiar", name: "熟读一首", stamp: "熟读", desc: "同一首诗答对 3 次", check: (p) => Object.values(p.learned).some((item) => item.correct >= 3) },
  { id: "authors5", name: "五位诗人", stamp: "五家", desc: "五位不同诗人的诗都答对过", check: (p) => authorKinds(p) >= 5 },
  { id: "authors12", name: "十二位诗人", stamp: "众家", desc: "十二位不同诗人的诗都答对过", check: (p) => authorKinds(p) >= 12 },
  { id: "wangwei", name: "王维小访客", stamp: "摩诘", desc: "王维的诗答对 3 次", check: (p) => (p.authorCorrect["王维"] ?? 0) >= 3 },
  { id: "baijuyi", name: "白居易小访客", stamp: "乐天", desc: "白居易的诗答对 3 次", check: (p) => (p.authorCorrect["白居易"] ?? 0) >= 3 },
  { id: "sushi", name: "苏轼小访客", stamp: "东坡", desc: "苏轼的诗答对 3 次", check: (p) => (p.authorCorrect["苏轼"] ?? 0) >= 3 },
  { id: "yishan", name: "义山小访客", stamp: "义山", desc: "李商隐的诗答对 3 次", check: (p) => (p.authorCorrect["李商隐"] ?? 0) >= 3 },
  { id: "tang10", name: "唐诗小客人", stamp: "唐诗", desc: "唐诗答对 10 题", check: (p) => (p.collectionCorrect.tang ?? 0) >= 10 },
  { id: "qianjia5", name: "千家诗客人", stamp: "千家", desc: "千家诗答对 5 题", check: (p) => (p.collectionCorrect.qianjia ?? 0) >= 5 },
  { id: "recite30", name: "三十首成诵", stamp: "盈囊", desc: "背会 30 首诗", check: (p) => p.recited.length >= 30 },
  { id: "recite3a", name: "三家成诵", stamp: "三诵", desc: "背过三位诗人的诗", check: (p) => recitedAuthors(p) >= 3 },
  { id: "reciteBai", name: "背会太白", stamp: "背白", desc: "背会一首李白的诗", check: (p) => p.recited.some((item) => item.author === "李白") },
  { id: "day14", name: "半月诗约", stamp: "半月", desc: "连续 14 天来读诗", check: (p) => p.dayStreak >= 14 },
  {
    id: "doors",
    name: "四门都到过",
    stamp: "四门",
    desc: "飞花令、填空、选择题、背诵都到过一次",
    check: (p) => usedFeihua(p) && p.blankCorrect > 0 && p.quizCorrect > 0 && p.recited.length > 0,
  },
  { id: "streak5", name: "连对五题", stamp: "五连", desc: "连续答对 5 题", check: (p) => p.bestStreak >= 5 },
  { id: "blank5", name: "填空五题", stamp: "五填", desc: "填空答对 5 题", check: (p) => p.blankCorrect >= 5 },
  { id: "quiz5", name: "选择五题", stamp: "五选", desc: "选择题答对 5 题", check: (p) => p.quizCorrect >= 5 },
  { id: "match5", name: "连线五局", stamp: "五配", desc: "完成 5 局诗词连线", check: (p) => p.matchCorrect >= 5 },
  { id: "match10", name: "连线十局", stamp: "十配", desc: "完成 10 局诗词连线", check: (p) => p.matchCorrect >= 10 },
  { id: "order5", name: "排序五首", stamp: "五排", desc: "把 5 首诗的句子排对", check: (p) => p.orderCorrect >= 5 },
  { id: "order10", name: "排序十首", stamp: "十排", desc: "把 10 首诗的句子排对", check: (p) => p.orderCorrect >= 10 },
  { id: "paper1", name: "第一场挑战", stamp: "初战", desc: "做完 1 次挑战", check: (p) => p.papers.length >= 1 },
  { id: "paper3", name: "三场挑战", stamp: "三战", desc: "做完 3 次挑战", check: (p) => p.papers.length >= 3 },
  { id: "paperA", name: "挑战甲等", stamp: "甲等", desc: "挑战拿到 A- 或更高", check: (p) => p.papers.some((item) => item.grade.startsWith("A")) },
  { id: "recite10", name: "十首成诵", stamp: "十诵", desc: "背会 10 首诗", check: (p) => p.recited.length >= 10 },
  { id: "reciteDu", name: "背会少陵", stamp: "背杜", desc: "背会一首杜甫的诗", check: (p) => p.recited.some((item) => item.author === "杜甫") },
  { id: "reciteSu", name: "背会东坡", stamp: "背坡", desc: "背会一首苏轼的诗", check: (p) => p.recited.some((item) => item.author === "苏轼") },
  { id: "meng", name: "孟浩然小访客", stamp: "浩然", desc: "孟浩然的诗答对 3 次", check: (p) => (p.authorCorrect["孟浩然"] ?? 0) >= 3 },
  { id: "dumu", name: "杜牧小访客", stamp: "牧之", desc: "杜牧的诗答对 3 次", check: (p) => (p.authorCorrect["杜牧"] ?? 0) >= 3 },
  { id: "jiaxuan", name: "稼轩小访客", stamp: "稼轩", desc: "辛弃疾的词答对 3 次", check: (p) => (p.authorCorrect["辛弃疾"] ?? 0) >= 3 },
  { id: "py1", name: "自己改过音", stamp: "改音", desc: "在背诵里改过一个拼音", check: (p) => Object.keys(p.pyEdits).length > 0 },
  { id: "yuxue", name: "雨雪都到过", stamp: "雨雪", desc: "分别用「雨」和「雪」找过诗", check: (p) => hasChars(p, ["雨", "雪"]) },
  { id: "chunqiu", name: "春秋都到过", stamp: "春秋", desc: "分别用「春」和「秋」找过诗", check: (p) => hasChars(p, ["春", "秋"]) },
  {
    id: "five",
    name: "五门都到过",
    stamp: "五门",
    desc: "飞花令、填空、选择、连线、排序都到过一次",
    check: (p) => usedFeihua(p) && p.blankCorrect > 0 && p.quizCorrect > 0 && p.matchCorrect > 0 && p.orderCorrect > 0,
  },
];

export function grantEarned(profile: Profile): string[] {
  const owned = new Set(profile.achievements);
  const extra = ACHIEVEMENTS.filter((item) => !owned.has(item.id) && item.check(profile)).map((item) => item.id);
  return extra.length ? [...profile.achievements, ...extra] : profile.achievements;
}

export function freshAchievements(before: Profile, after: Profile): Achievement[] {
  return ACHIEVEMENTS.filter((item) => item.check(after) && !before.achievements.includes(item.id));
}

export function nextGoal(profile: Profile): string {
  const owned = new Set(profile.achievements);
  const goals: { left: number; text: string }[] = [];
  const add = (id: string, left: number, text: string) => {
    if (!owned.has(id) && left > 0) goals.push({ left, text });
  };

  add("first", profile.stars >= 1 ? 0 : 1, "答对 1 题，就能拿到第一枚印章「开口第一句」。");
  add(
    "streak3",
    Math.max(0, 3 - profile.streak),
    profile.streak > 0 ? `再连对 ${3 - profile.streak} 题，就能盖上「连对三题」。` : "连对 3 题，就能盖上「连对三题」。",
  );
  add(
    "streak7",
    Math.max(0, 7 - profile.streak),
    profile.streak > 0 ? `再连对 ${7 - profile.streak} 题，就能盖上「七步成诗」。` : "连对 7 题，就能盖上「七步成诗」。",
  );
  add("daily5", Math.max(0, 5 - profile.dailyCount), `今天再答对 ${Math.max(0, 5 - profile.dailyCount)} 题，就是「今日小诗童」。`);
  add("daily10", Math.max(0, 10 - profile.dailyCount), `今天再答对 ${Math.max(0, 10 - profile.dailyCount)} 题，就能当「今日小状元」。`);
  add("total10", Math.max(0, 10 - profile.stars), `再答对 ${Math.max(0, 10 - profile.stars)} 题，就到「十题入门」啦。`);
  add("total30", Math.max(0, 30 - profile.stars), `再答对 ${Math.max(0, 30 - profile.stars)} 题，就是「三十题小书童」。`);
  add("fh1", usedFeihua(profile) ? 0 : 1, "去飞花令找一个字，印章「飞花初绽」就来了。");
  add("fh5", profile.feihuaBestChain >= 5 || profile.feihuaChars.length >= 5 ? 0 : Math.max(1, 5 - profile.feihuaChars.length), "飞花令再用几个不同的字找诗，就能拿到「五朵飞花」。");
  add("blank10", Math.max(0, 10 - profile.blankCorrect), `填空再对 ${Math.max(0, 10 - profile.blankCorrect)} 题，就是「填空小能手」。`);
  add("quiz10", Math.max(0, 10 - profile.quizCorrect), `选择题再对 ${Math.max(0, 10 - profile.quizCorrect)} 题，就是「选择小进士」。`);
  add("link1", profile.matchCorrect > 0 ? 0 : 1, "去做一局诗词连线。");
  add("sort1", profile.orderCorrect > 0 ? 0 : 1, "去把一首打乱的诗排回原位。");
  add("blank5", Math.max(0, 5 - profile.blankCorrect), `填空再对 ${Math.max(0, 5 - profile.blankCorrect)} 题，就是「填空五题」。`);
  add("quiz5", Math.max(0, 5 - profile.quizCorrect), `选择题再对 ${Math.max(0, 5 - profile.quizCorrect)} 题，就是「选择五题」。`);
  add("match5", Math.max(0, 5 - profile.matchCorrect), `连线再完成 ${Math.max(0, 5 - profile.matchCorrect)} 局，就是「连线五局」。`);
  add("order5", Math.max(0, 5 - profile.orderCorrect), `排序再排对 ${Math.max(0, 5 - profile.orderCorrect)} 首，就是「排序五首」。`);
  add("paper1", profile.papers.length > 0 ? 0 : 1, "做完一次挑战，就能盖上「第一场挑战」。");
  add("recite10", Math.max(0, 10 - profile.recited.length), `再背会 ${Math.max(0, 10 - profile.recited.length)} 首，就是「十首成诵」。`);
  add("py1", Object.keys(profile.pyEdits).length > 0 ? 0 : 1, "背诵里改一个拼音，就能盖上「自己改过音」。");
  add("five", usedFeihua(profile) && profile.blankCorrect && profile.quizCorrect && profile.matchCorrect && profile.orderCorrect ? 0 : 1, "飞花令、填空、选择、连线、排序都试一次，就有「五门都到过」。");
  add("poem10", Math.max(0, 10 - learnedCount(profile)), `再认识 ${Math.max(0, 10 - learnedCount(profile))} 首不同的诗。`);
  add("recite1", profile.recited.length >= 1 ? 0 : 1, "去背诵模式，背会 1 首，就能盖上「开口成诵」。");
  add("recite5", Math.max(0, 5 - profile.recited.length), `再背会 ${Math.max(0, 5 - profile.recited.length)} 首，就是「五首成诵」。`);
  add("recite15", Math.max(0, 15 - profile.recited.length), `再背会 ${Math.max(0, 15 - profile.recited.length)} 首，就是「十五首小书囊」。`);
  add("recite30", Math.max(0, 30 - profile.recited.length), `再背会 ${Math.max(0, 30 - profile.recited.length)} 首，就是「三十首成诵」。`);
  add("all", usedFeihua(profile) && profile.blankCorrect && profile.quizCorrect ? 0 : 1, "飞花令、填空、选择题都到过一次，就有「三园都逛过」。");
  add(
    "doors",
    [usedFeihua(profile) ? 1 : 0, profile.blankCorrect, profile.quizCorrect, profile.recited.length].filter((count) => count > 0).length >= 4 ? 0 : 1,
    "飞花令、填空、选择题、背诵都试一次，就有「四门都到过」。",
  );
  add("streak20", Math.max(0, 20 - profile.streak), profile.streak > 0 ? `再连对 ${20 - profile.streak} 题，就能盖上「二十连珠」。` : "连对 20 题，就能盖上「二十连珠」。");
  add("daily20", Math.max(0, 20 - profile.dailyCount), `今天再答对 ${Math.max(0, 20 - profile.dailyCount)} 题，就是「今日不停」。`);
  add("total200", Math.max(0, 200 - profile.stars), `再答对 ${Math.max(0, 200 - profile.stars)} 题，就到「两百题诗豪」。`);
  add("blank30", Math.max(0, 30 - profile.blankCorrect), `填空再对 ${Math.max(0, 30 - profile.blankCorrect)} 题，就是「填空三十题」。`);
  add("quiz30", Math.max(0, 30 - profile.quizCorrect), `选择题再对 ${Math.max(0, 30 - profile.quizCorrect)} 题，就是「选择三十题」。`);
  add(
    "fh20",
    profile.feihuaCorrect >= 20 || profile.feihuaChars.length >= 12 ? 0 : Math.max(1, 12 - profile.feihuaChars.length),
    "飞花令再多找几个字，就是「花开二十」。",
  );
  add("poem5", Math.max(0, 5 - learnedCount(profile)), `再认识 ${Math.max(0, 5 - learnedCount(profile))} 首不同的诗，就是「认识五首诗」。`);
  add("poem60", Math.max(0, 60 - learnedCount(profile)), `再认识 ${Math.max(0, 60 - learnedCount(profile))} 首不同的诗。`);
  add("textbook8", Math.max(0, 8 - textbookLearned(profile)), `课本里的诗再答对 ${Math.max(0, 8 - textbookLearned(profile))} 首。`);
  add("authors5", Math.max(0, 5 - authorKinds(profile)), `再认识 ${Math.max(0, 5 - authorKinds(profile))} 位不同的诗人。`);
  add("reciteBai", profile.recited.some((item) => item.author === "李白") ? 0 : 1, "背会一首李白的诗，就能盖上「背会太白」。");
  add("day14", Math.max(0, 14 - profile.dayStreak), `再连续来 ${Math.max(0, 14 - profile.dayStreak)} 天，就是「半月诗约」。`);
  if (!owned.has("huayue")) {
    if (!profile.feihuaChars.includes("花")) goals.push({ left: 1, text: "飞花令里找一个「花」，芽芽在月洞门那儿等你。" });
    else if (!profile.feihuaChars.includes("月")) goals.push({ left: 1, text: "「花」找过啦。再用「月」找一次，花月成双。" });
  }
  if (!owned.has("shanshui")) {
    if (!profile.feihuaChars.includes("山")) goals.push({ left: 1, text: "飞花令里找一个「山」。" });
    else if (!profile.feihuaChars.includes("水")) goals.push({ left: 1, text: "「山」找过啦。再用「水」找一次，山水都到过。" });
  }
  if (!owned.has("fenghua")) {
    const missing = ["风", "花", "雪", "月"].filter((char) => !profile.feihuaChars.includes(char));
    if (missing.length) goals.push({ left: missing.length, text: `飞花令再找「${missing[0]}」，风花雪月就齐了。` });
  }
  add("day3", Math.max(0, 3 - profile.dayStreak), profile.dayStreak >= 1 ? "明天再来诗芽园，连续来园就会长大。" : "明天也来，三日不断就近啦。");
  add("libai", Math.max(0, 5 - (profile.authorCorrect["李白"] ?? 0)), `李白的诗再答对 ${Math.max(0, 5 - (profile.authorCorrect["李白"] ?? 0))} 次，你就是小粉丝。`);

  if (!goals.length) return `${profile.name}，印章都集齐啦。你是诗芽园的小园长！`;
  const near = goals.filter((goal) => goal.left <= 8);
  const pool = near.length ? near : goals;
  pool.sort((a, b) => a.left - b.left);
  return pool[0].text;
}

import { dailyPoem, poemInPace, POEMS } from "../src/logic/poems.ts";
import { feihuaMenu, makeOrder, makePairs, makePaper, optionText, poemsWithChar, stripEnd, takeBlank, takeQuiz } from "../src/logic/questions.ts";
import { applyAnswer, createProfile, finishFeihuaRound, paperGrade, recordPaper } from "../src/logic/profile.ts";

const menu = feihuaMenu();
if (menu.length < 8) throw new Error(`飞花令字不够: ${menu.map((item) => item.char).join("")}`);

let profile = createProfile("小米", "ya");
const paces = ["base", "mid", "high"] as const;
const paceSizes = paces.map((pace) => POEMS.filter((poem) => poemInPace(poem, pace)).length);
if (paceSizes[0] < 12 || paceSizes[1] <= paceSizes[0] || paceSizes[2] <= paceSizes[1]) {
  throw new Error(`难度题量不对: ${paceSizes.join(",")}`);
}
for (const pace of paces) {
  const sized = paceSizes[paces.indexOf(pace)];
  if (sized < 12) throw new Error(`${pace} 题不够: ${sized}`);
  for (let i = 0; i < 10; i += 1) {
    const blank = takeBlank(pace);
    const quiz = takeQuiz(pace);
    if (blank.options.filter((item) => item.ok).length !== 1) throw new Error("填空正确答案不是 1 个");
    if (quiz.options.filter((item) => item.ok).length !== 1) throw new Error("选择题正确答案不是 1 个");
    if (blank.kind === "line" && !blank.lines.some((line) => line.hidden)) throw new Error("填空没有空");
    if (blank.kind === "line" && blank.options.some((item) => item.text !== optionText(item.text))) throw new Error("填空选项还带着标点");
    if (quiz.kind === "line" && quiz.options.some((item) => item.text !== optionText(item.text))) throw new Error("选择题选项还带着标点");
    if ((blank.kind === "word" || blank.kind === "char") && blank.options.some((item) => item.text !== optionText(item.text))) throw new Error("填词选项不干净");
    profile = applyAnswer(profile, { correct: true, poem: quiz.poem, mode: "quiz" }).profile;
  }
}

const moon = poemsWithChar("月", "base");
if (moon.length < 8 || moon.some((hit) => !hit.lines.every((line) => line.includes("月")))) {
  throw new Error("飞花令检索结果不对");
}
if (poemsWithChar("").length || poemsWithChar("月光").length) throw new Error("飞花令只按一个字检索");
for (const kind of ["line", "title", "author", "image"] as const) {
  const board = makePairs(kind, "base");
  if (!board || board.lefts.length < 3 || board.rights.length !== board.lefts.length) throw new Error(`连线出题失败 ${kind}`);
  const ids = new Set(board.lefts.map((card) => card.id));
  if (board.rights.some((card) => !ids.has(card.id))) throw new Error(`连线左右对不上 ${kind}`);
}
const order = makeOrder("base");
if (!order || order.lines.length !== order.poem.lines.length || order.lines.length < 4) throw new Error("排序出题失败");
let sawWord = false;
for (let i = 0; i < 40 && !sawWord; i += 1) {
  const blank = takeBlank("base");
  if (blank.kind === "word" && blank.answer.length === 2) sawWord = true;
}
if (!sawWord) throw new Error("初档没有选词填空");
if (optionText("床前明月光，") !== "床前明月光") throw new Error("选项标点没去掉");
if (stripEnd("床前明月光，") !== "床前明月光" || stripEnd("床前明月光") !== "床前明月光") throw new Error("排序末尾标点没去掉");
if (profile.dayTasks.quiz.done !== paces.length * 10 || profile.dayTasks.quiz.right !== paces.length * 10) throw new Error("每日选择题没记上");
for (const pace of paces) {
  const paperAtPace = makePaper(pace);
  if (paperAtPace.blank.length !== 10 || paperAtPace.quiz.length !== 10 || paperAtPace.match.length !== 5 || paperAtPace.order.length !== 5) {
    throw new Error(`${pace} 挑战题量不对`);
  }
  if (!makeOrder(pace)) throw new Error(`${pace} 排序出不来`);
}
const paper = makePaper("base");
if (paper.blank.length !== 10 || paper.quiz.length !== 10 || paper.match.length !== 5 || paper.order.length !== 5) throw new Error("挑战题量不对");
const day = dailyPoem("2026-12-10");
if (!day?.lines.length || dailyPoem("2026-12-10").id !== day.id) throw new Error("每日一诗不稳定");

if (paperGrade(40, 40) !== "A+" || paperGrade(36, 40) !== "A" || paperGrade(32, 40) !== "B+") throw new Error("试卷等级不对");
if (paperGrade(22, 40) !== "C-" || paperGrade(18, 40) !== "D" || paperGrade(0, 40) !== "D-") throw new Error("试卷低分等级不对");
profile = recordPaper(profile, { seconds: 95, right: 36, total: 40 }).profile;
if (profile.papers[0]?.grade !== "A" || profile.papers[0].wrong !== 4) throw new Error("试卷结果没保存");
profile = finishFeihuaRound(profile, { chain: 6, peaches: 3 }).profile;
if (!profile.perfectFeihua || !profile.achievements.includes("quiz10")) {
  throw new Error(`成就没有按预期解锁: ${profile.achievements.join(",")}`);
}
console.log("smoke ok", menu.map((item) => `${item.char}${item.count}`).join(" "));

import { feihuaMenu, makeFeihua, takeBlank, takeQuiz } from "../src/logic/questions.ts";
import { applyAnswer, createProfile, finishFeihuaRound } from "../src/logic/profile.ts";

const menu = feihuaMenu();
if (menu.length < 8) throw new Error(`飞花令字不够: ${menu.map((item) => item.char).join("")}`);

let profile = createProfile("小米", "ya");
for (const pace of ["sprout", "grow"] as const) {
  for (let i = 0; i < 20; i += 1) {
    const blank = takeBlank(pace);
    const quiz = takeQuiz(pace);
    if (blank.options.filter((item) => item.ok).length !== 1) throw new Error("填空正确答案不是 1 个");
    if (quiz.options.filter((item) => item.ok).length !== 1) throw new Error("选择题正确答案不是 1 个");
    if (blank.kind === "line" && !blank.lines.some((line) => line.hidden)) throw new Error("填空没有空");
    profile = applyAnswer(profile, { correct: true, poem: quiz.poem, mode: "quiz" }).profile;
  }
}

const used = new Set<string>();
let question = makeFeihua({ char: "月", used, pace: "sprout" });
if (!question || question.cards.filter((card) => card.hit).length !== 2) throw new Error("萌芽飞花令应有 2 个正确句");
question.cards.forEach((card) => used.add(card.key));
used.add(question.sample.key);
const hard = makeFeihua({ char: "月", used, pace: "grow" });
if (!hard || hard.cards.filter((card) => card.hit).length !== 1) throw new Error("进阶飞花令应有 1 个正确句");

profile = finishFeihuaRound(profile, { chain: 6, peaches: 3 }).profile;
if (!profile.perfectFeihua || !profile.achievements.includes("quiz10")) {
  throw new Error(`成就没有按预期解锁: ${profile.achievements.join(",")}`);
}
console.log("smoke ok", menu.map((item) => `${item.char}${item.count}`).join(" "));

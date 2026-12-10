export function cheer(name: string, salt: number, streak: number, levelUp: string | null): string {
  const lines = [
    `${name}，你找得真准！芽芽给你盖一枚小红章。`,
    `哇，${name}把这句记住了，诗芽又长高了一点点。`,
    `${name}，这句诗被你轻轻接住啦。`,
    `好眼力，${name}！芽芽在旁边给你鼓掌。`,
    `${name}，你的小脑袋亮晶晶的。`,
    `对啦。${name}读诗的样子，真像个小诗人。`,
  ];
  let text = lines[Math.abs(salt) % lines.length];
  if (streak === 3) text = `${name}连对 3 题了，芽芽的眼睛都亮了！`;
  if (streak === 5) text = `连对 5 题！${name}，今天的状态真好。`;
  if (streak === 7) text = `七步成诗！${name}，这可是了不起的连对。`;
  if (streak >= 10 && streak % 5 === 0) text = `${streak} 连对！${name}，诗芽园为你开花。`;
  if (levelUp) text += ` 你升级成「${levelUp}」啦！`;
  return text;
}

export function comfort(name: string, salt: number, lostStreak: number): string {
  if (lostStreak >= 3) {
    return `${name}，刚才连对了 ${lostStreak} 题呢，特别棒。这题我们重新看一看。`;
  }
  const lines = [
    `没关系，${name}。我们一起把正确的句子看清楚。`,
    `还没找对。${name}已经在认真读诗了，这就很棒。`,
    `差一点点。芽芽把答案点亮，我们再记一次。`,
    `猜错也是在学诗。${name}，下一句我们慢慢来。`,
    `${name}，看一看亮出来的这句，读出声会更容易记住。`,
  ];
  return lines[Math.abs(salt) % lines.length];
}

export function reciteCheer(name: string, title: string, levelUp: string | null): string {
  const lines = [
    `${name}，把《${title}》背下来啦。芽芽给你鼓了个掌。`,
    `好听！${name}已经能背《${title}》了。`,
    `${name}，这首诗住进你的小脑袋里啦。`,
  ];
  let text = lines[title.length % lines.length];
  if (levelUp) text += ` 你升级成「${levelUp}」啦！`;
  return text;
}

export function greeting(name: string, date = new Date()): string {
  const hour = date.getHours();
  const hello = hour < 11 ? "早上好" : hour < 14 ? "中午好" : hour < 18 ? "下午好" : "晚上好";
  return `${hello}，${name}`;
}

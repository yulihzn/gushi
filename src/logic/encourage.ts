export function hitLine(name: string, streak: number): string {
  if (streak >= 12) return `${name}，连对 ${streak} 题，太稳了。`;
  const lines = [
    `${name}，答对了。`,
    `${name}，答对了。`,
    `${name}，连对 2 题。`,
    `${name}，连对 3 题，顺起来了。`,
    `${name}，连对 4 题。`,
    `${name}，连对 5 题，很稳。`,
    `${name}，连对 6 题。`,
    `${name}，连对 7 题，停不下来。`,
    `${name}，连对 8 题。`,
    `${name}，连对 9 题。`,
    `${name}，连对 10 题。`,
    `${name}，连对 11 题，还在继续。`,
  ];
  return lines[streak] ?? `${name}，答对了。`;
}

export function cheer(name: string, salt: number, streak: number, levelUp: string | null): string {
  const first = [`${name}，答对了。`, `${name}，这句记得很准。`, `${name}，看诗句看得仔细。`];
  let text = streak > 1 ? hitLine(name, streak) : first[Math.abs(salt) % first.length];
  if (levelUp) text += ` 你升级成「${levelUp}」啦！`;
  return text;
}

export function comfort(name: string, salt: number, lostStreak: number): string {
  if (lostStreak >= 3) {
    return `${name}，刚才连对了 ${lostStreak} 题呢，特别棒。这题我们重新看一看。`;
  }
  const lines = [
    `${name}，这题还没对。看一看亮出来的答案。`,
    `不对。${name}，先把正确的一句读一遍。`,
    `${name}，答案在上面。下一题再试。`,
  ];
  return lines[Math.abs(salt) % lines.length];
}

export function reciteCheer(name: string, title: string, levelUp: string | null): string {
  const lines = [
    `${name}，把《${title}》背下来了。`,
    `${name}，这首《${title}》记在你的本子上了。`,
    `《${title}》背会了。${name}，可以再背一首。`,
  ];
  let text = lines[title.length % lines.length];
  if (levelUp) text += ` 你升级成「${levelUp}」啦！`;
  return text;
}

export function setCheer(name: string, grade: string, right: number, wrong: number): string {
  if (grade.startsWith("A")) return `${name}，这一把是 ${grade}。${right} 题都做得稳。`;
  if (grade.startsWith("B")) return `${name}，这一把是 ${grade}。大部分题都对了。`;
  if (grade.startsWith("C")) return `${name}，这一把是 ${grade}。做完了，错的 ${wrong} 题可以再看一遍。`;
  return `${name}，这一把是 ${grade}。先做完这一把，错的 ${wrong} 题回头再练就好。`;
}

export function paperCheer(name: string, grade: string, right: number, wrong: number): string {
  if (grade.startsWith("A")) return `${name}，这次挑战是 ${grade}。${right} 题都做得稳。`;
  if (grade.startsWith("B")) return `${name}，这次挑战是 ${grade}。大部分题都对了。`;
  if (grade.startsWith("C")) return `${name}，这次挑战是 ${grade}。整场做完了，错的 ${wrong} 题可以再看一遍。`;
  return `${name}，这次挑战是 ${grade}。先做完一场，错的 ${wrong} 题回头再练就好。`;
}

export function greeting(name: string, date = new Date()): string {
  const hour = date.getHours();
  const hello = hour < 11 ? "早上好" : hour < 14 ? "中午好" : hour < 18 ? "下午好" : "晚上好";
  return `${hello}，${name}`;
}

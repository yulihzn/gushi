import { ACHIEVEMENTS, learnedCount, nextGoal } from "../logic/achievements";
import { authorLine, dailyPoem } from "../logic/poems";
import { dailyTaskScore, levelState, setPace, TASK_GOAL, todayKey } from "../logic/profile";
import type { AnswerResult, GameId, Profile, TaskMode } from "../types";
import { Seal } from "../ui/bits";

const GATES: { id: GameId; kicker: string; title: string; text: string }[] = [
  { id: "blank", kicker: "填空", title: "诗词填空", text: "补出一句、一个词，或一个字。" },
  { id: "quiz", kicker: "选择", title: "选择题", text: "判断作者、诗名或诗句。" },
  { id: "match", kicker: "配对", title: "诗词连线", text: "上句下句、诗名、作者、意象。" },
  { id: "order", kicker: "排序", title: "诗句排序", text: "把打乱的句子拖回原位。" },
];

export function Home({
  profile,
  patch,
  onPlay,
  onRecite,
  onPaper,
  onGarden,
  onProfiles,
}: {
  profile: Profile;
  patch: (updater: (profile: Profile) => AnswerResult) => AnswerResult | null;
  onPlay: (game: GameId) => void;
  onRecite: (poemId: string) => void;
  onPaper: () => void;
  onGarden: () => void;
  onProfiles: () => void;
}) {
  const level = levelState(profile.xp);
  const owned = new Set(profile.achievements);
  const poem = dailyPoem(todayKey());
  const shown = poem.lines.slice(0, 4);
  const task = dailyTaskScore(profile);
  const taskDone = (task.recited ? 1 : 0) + task.modes.filter((item) => item.done >= TASK_GOAL).length;
  const labels: Record<TaskMode, string> = {
    blank: "诗词填空",
    quiz: "选择题",
    match: "诗词连线",
    order: "诗句排序",
  };
  return (
    <section className="home">
      <article className="daily">
        <p className="kicker">每日一诗</p>
        <h1>《{poem.title}》</h1>
        <p className="by">{authorLine(poem)}</p>
        {shown.map((line, index) => (
          <p key={`${poem.id}-${index}`} className="poem-line">{line}</p>
        ))}
        {poem.lines.length > shown.length ? <p className="quiet">……</p> : null}
        <div className="row">
          <button type="button" className="btn btn-primary" onClick={() => onRecite(poem.id)}>去背这首</button>
          <span className="quiet">{nextGoal(profile)}</span>
        </div>
      </article>
      <section className="tasks">
        <div className="row spread">
          <h2>每日任务</h2>
          <strong>{task.score} 分</strong>
        </div>
        <p className={task.recited ? "task done" : "task"}>背一首 <span>{task.recited ? "已背" : "未背"}</span></p>
        {task.modes.map((item) => (
          <p key={item.id} className={item.done >= TASK_GOAL ? "task done" : "task"}>
            {labels[item.id]} 10 题
            <span>{Math.min(item.done, TASK_GOAL)}/{TASK_GOAL}</span>
          </p>
        ))}
        <p className="quiet">做对 1 题记 10 分，每种最多 10 题。背诗记 20 分。</p>
        <button type="button" className="btn btn-primary" onClick={onPaper}>{task.finished ? "再来一次挑战" : "开始今日挑战"}</button>
        {profile.papers[0] ? (
          <p className="quiet">上次挑战 {profile.papers[0].grade}，答对 {profile.papers[0].right}，答错 {profile.papers[0].wrong}，用时 {Math.floor(profile.papers[0].seconds / 60)}:{(profile.papers[0].seconds % 60).toString().padStart(2, "0")}</p>
        ) : null}
      </section>
      <div className="level-row">
        <strong>{level.name}</strong>
        <div className="level-bar" aria-hidden="true">
          <span style={{ width: `${Math.round(level.ratio * 100)}%` }} />
        </div>
        <span>{taskDone}/5 项</span>
      </div>
      <p className="quiet">
        答对 {profile.stars} · 认识 {learnedCount(profile)} 首 · 背会 {profile.recited.length} 首 · 印章 {owned.size}/{ACHIEVEMENTS.length}
      </p>
      <div className="pace" role="group" aria-label="难度">
        <button type="button" className={profile.pace === "sprout" ? "on" : ""} onClick={() => patch((p) => setPace(p, "sprout"))}>
          低年级
        </button>
        <button type="button" className={profile.pace === "grow" ? "on" : ""} onClick={() => patch((p) => setPace(p, "grow"))}>
          高年级
        </button>
      </div>
      <button type="button" className="recite-banner" onClick={() => onPlay("recite")}>
        <span className="kicker">背一背</span>
        <h2>背诵</h2>
        <p>整座诗库都能打开。拼音标在字上，空着的自己填，不对的可以改。</p>
      </button>
      <div className="gates">
        {GATES.map((gate) => (
          <button key={gate.id} type="button" className="gate" onClick={() => onPlay(gate.id)}>
            <span className="kicker">{gate.kicker}</span>
            <h2>{gate.title}</h2>
            <p>{gate.text}</p>
          </button>
        ))}
      </div>
      <button type="button" className="recite-banner" onClick={() => onPlay("feihua")}>
        <span className="kicker">查找</span>
        <h2>飞花令</h2>
        <p>按一个字找出诗。</p>
      </button>
      <section className="seal-board">
        <div className="row spread">
          <h2>已解锁的印章</h2>
          <strong>{owned.size}/{ACHIEVEMENTS.length}</strong>
        </div>
        {owned.size ? (
          <div className="seal-row">
            {ACHIEVEMENTS.filter((item) => owned.has(item.id)).map((item) => (
              <Seal key={item.id} stamp={item.stamp} name={item.name} />
            ))}
          </div>
        ) : (
          <p className="quiet">答对一题，第一枚印章就会盖上来。</p>
        )}
        <div className="row">
          <button type="button" className="btn btn-ghost" onClick={onGarden}>我的诗园</button>
          <button type="button" className="btn btn-ghost" onClick={onProfiles}>换同学</button>
        </div>
      </section>
    </section>
  );
}

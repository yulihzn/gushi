import { ACHIEVEMENTS, learnedCount, nextGoal } from "../logic/achievements";
import { greeting } from "../logic/encourage";
import { levelState, setPace } from "../logic/profile";
import type { AnswerResult, GameId, Profile } from "../types";
import { Mascot } from "../ui/art";
import { Seal } from "../ui/bits";

const GATES: { id: GameId; kicker: string; title: string; text: string }[] = [
  { id: "feihua", kicker: "对诗", title: "飞花令", text: "找出带同一个字的诗句，和芽芽一句一句接下去。" },
  { id: "blank", kicker: "补句", title: "诗词填空", text: "诗里空了一处。点一点，把句子补完整。" },
  { id: "quiz", kicker: "选一选", title: "选择题", text: "读一读诗句，再点出正确的作者、题目或句子。" },
];

export function Home({
  profile,
  patch,
  onPlay,
  onGarden,
  onProfiles,
}: {
  profile: Profile;
  patch: (updater: (profile: Profile) => AnswerResult) => AnswerResult | null;
  onPlay: (game: GameId) => void;
  onGarden: () => void;
  onProfiles: () => void;
}) {
  const level = levelState(profile.xp);
  const owned = new Set(profile.achievements);
  return (
    <section className="home">
      <div className="home-hero">
        <Mascot mood={profile.streak >= 3 ? "cheer" : "idle"} />
        <div>
          <p className="kicker">{profile.dayStreak > 1 ? `连续来园 ${profile.dayStreak} 天` : "今天的诗约"}</p>
          <h1>{greeting(profile.name)}</h1>
          <p className="bubble">{nextGoal(profile)}</p>
          <div className="level-row">
            <strong>{level.name}</strong>
            <div className="level-bar" aria-hidden="true">
              <span style={{ width: `${Math.round(level.ratio * 100)}%` }} />
            </div>
            <span>{level.next ? `下一站 ${level.next}` : "已经是园长啦"}</span>
          </div>
          <p className="quiet">
            星星 {profile.stars} · 认识 {learnedCount(profile)} 首 · 背会 {profile.recited.length} 首 · 印章 {owned.size}/{ACHIEVEMENTS.length}
          </p>
          <div className="jar" aria-label={`今天答对 ${profile.dailyCount} 题，小目标 5 题`}>
            {Array.from({ length: 5 }, (_, index) => (
              <span key={index} className={index < Math.min(profile.dailyCount, 5) ? "star on" : "star"}>
                ★
              </span>
            ))}
            <span>{profile.dailyCount >= 5 ? "今天的小目标完成啦" : `今天 ${profile.dailyCount}/5`}</span>
          </div>
        </div>
      </div>
      <div className="pace" role="group" aria-label="难度">
        <button type="button" className={profile.pace === "sprout" ? "on" : ""} onClick={() => patch((p) => setPace(p, "sprout"))}>
          萌芽 · 短诗
        </button>
        <button type="button" className={profile.pace === "grow" ? "on" : ""} onClick={() => patch((p) => setPace(p, "grow"))}>
          进阶 · 多一些
        </button>
      </div>
      <div className="gates">
        {GATES.map((gate) => (
          <button key={gate.id} type="button" className="gate" onClick={() => onPlay(gate.id)}>
            <span className="kicker">{gate.kicker}</span>
            <h2>{gate.title}</h2>
            <p>{gate.text}</p>
          </button>
        ))}
      </div>
      <button type="button" className="recite-banner" onClick={() => onPlay("recite")}>
        <span className="kicker">背一背</span>
        <h2>背诵</h2>
        <p>整座诗库都能打开。拼音标在字上，空着的自己填，不对的可以改。</p>
      </button>
      <div className="seal-row">
        {ACHIEVEMENTS.slice(0, 6).map((item) => (
          <Seal key={item.id} stamp={item.stamp} name={item.name} locked={!owned.has(item.id)} />
        ))}
        <button type="button" className="btn btn-ghost" onClick={onGarden}>
          我的诗园
        </button>
        <button type="button" className="btn btn-ghost" onClick={onProfiles}>
          换小朋友
        </button>
      </div>
    </section>
  );
}

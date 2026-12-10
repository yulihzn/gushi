import { useState } from "react";
import { ACHIEVEMENTS, learnedCount } from "../logic/achievements";
import { levelState, unmarkRecited } from "../logic/profile";
import { poemById } from "../logic/poems";
import type { AnswerResult, Profile } from "../types";
import { Seal } from "../ui/bits";

export function Garden({ profile, patch, onHome }: { profile: Profile; patch: (updater: (profile: Profile) => AnswerResult) => AnswerResult | null; onHome: () => void }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const level = levelState(profile.xp);
  const learned = Object.entries(profile.learned)
    .filter(([, item]) => item.correct > 0)
    .map(([id, item]) => ({ poem: poemById(id), correct: item.correct }))
    .filter((item): item is { poem: NonNullable<typeof item.poem>; correct: number } => Boolean(item.poem))
    .sort((a, b) => b.correct - a.correct);
  const owned = new Set(profile.achievements);

  return (
    <section className="garden">
      <div className="row spread">
        <div>
          <p className="kicker">我的诗园</p>
          <h1>{profile.name}的园子</h1>
        </div>
        <button type="button" className="btn btn-ghost" onClick={onHome}>回诗园</button>
      </div>
      <div className="level-row">
        <strong>{level.name}</strong>
        <div className="level-bar" aria-hidden="true"><span style={{ width: `${Math.round(level.ratio * 100)}%` }} /></div>
        <span>{level.next ? `距离「${level.next}」还差 ${level.remain} 点诗露` : "园长就位"}</span>
      </div>
      <div className="stats">
        <article><strong>{profile.stars}</strong><span>答对</span></article>
        <article><strong>{profile.bestStreak}</strong><span>最长连对</span></article>
        <article><strong>{profile.dayStreak}</strong><span>连续来园</span></article>
        <article><strong>{learnedCount(profile)}</strong><span>认识的诗</span></article>
        <article><strong>{profile.recited.length}</strong><span>背会</span></article>
        <article><strong>{profile.feihuaChars.length}</strong><span>找过的字</span></article>
        <article><strong>{profile.dailyCount}/5</strong><span>今天</span></article>
      </div>
      <h2>印章墙</h2>
      <p className="quiet">点亮的是已经拿到的。灰掉的还可以慢慢收集。</p>
      <div className="achieve-grid">
        {ACHIEVEMENTS.map((item) => (
          <div key={item.id} className={owned.has(item.id) ? "achieve on" : "achieve"}>
            <Seal stamp={item.stamp} name={item.name} locked={!owned.has(item.id)} />
            <p>{item.desc}</p>
          </div>
        ))}
      </div>
      <h2>背会的诗</h2>
      {profile.recited.length === 0 ? <p className="paper">在背诵里点「我背会了」，诗会记在这里。</p> : null}
      <div className="poem-list">
        {[...profile.recited].sort((a, b) => b.at - a.at).slice(0, 30).map((item) => (
          <div key={item.id} className="poem-item">
            <span>《{item.title}》</span>
            <button type="button" className="btn btn-ghost" onClick={() => patch((current) => unmarkRecited(current, item.id))}>取消背会</button>
            <small>{item.author}</small>
          </div>
        ))}
      </div>
      {profile.recited.length > 30 ? <p className="quiet">还有 {profile.recited.length - 30} 首收在园子里。</p> : null}
      <h2>读过的诗</h2>
      {learned.length === 0 ? <p className="paper">答对的诗会种在这里。先去玩一局吧。</p> : null}
      <div className="poem-list">
        {learned.map(({ poem, correct }) => (
          <button key={poem.id} type="button" className="poem-item" onClick={() => setOpenId(openId === poem.id ? null : poem.id)}>
            <span>《{poem.title}》</span>
            <small>{poem.author} · 答对 {correct} 次</small>
            {openId === poem.id ? poem.lines.map((line) => <em key={line}>{line}</em>) : null}
          </button>
        ))}
      </div>
    </section>
  );
}

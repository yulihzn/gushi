import { useEffect, useState } from "react";
import { cheer, comfort } from "../logic/encourage";
import { applyAnswer, markIntro } from "../logic/profile";
import { takeBlank, type BlankQ } from "../logic/questions";
import { playTone } from "../logic/sound";
import type { AnswerResult, Profile } from "../types";
import { PoemSlip } from "../ui/bits";

type Patch = (updater: (profile: Profile) => AnswerResult) => AnswerResult | null;

export function Blank({ profile, patch, onHome }: { profile: Profile; patch: Patch; onHome: () => void }) {
  const [question, setQuestion] = useState<BlankQ>(() => takeBlank(profile.pace));
  const [picked, setPicked] = useState<string | null>(null);
  const [levelNote, setLevelNote] = useState<string | null>(null);
  const [lost, setLost] = useState(0);

  useEffect(() => {
    if (picked) return;
    const onKey = (event: KeyboardEvent) => {
      const index = Number(event.key) - 1;
      if (index >= 0 && index < question.options.length) choose(question.options[index].id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function choose(id: string) {
    if (picked) return;
    const option = question.options.find((item) => item.id === id);
    if (!option) return;
    setPicked(id);
    const result = patch((current) => applyAnswer(current, { correct: option.ok, poem: question.poem, mode: "blank" }));
    if (!result) return;
    setLost(result.lostStreak);
    setLevelNote(result.levelUp);
    playTone(option.ok ? "ok" : "no");
  }

  function next() {
    setQuestion(takeBlank(profile.pace));
    setPicked(null);
    setLevelNote(null);
    setLost(0);
  }

  if (!profile.intros.blank) {
    return (
      <section className="paper narrow">
        <p className="kicker">诗词填空</p>
        <h1>把空着的地方补上</h1>
        <p>萌芽难度是接下一句。进阶有时会空出一个字，四个字里点正确的那个。</p>
        <p>答完可以把整首短诗再读一遍。读出声，会记得更牢。</p>
        <button type="button" className="btn btn-primary" onClick={() => patch((current) => markIntro(current, "blank"))}>
          我知道啦
        </button>
      </section>
    );
  }

  const chosen = question.options.find((item) => item.id === picked);
  const ok = Boolean(chosen?.ok);
  const focus = question.kind === "line" ? question.answer : `${question.before}${question.answer}${question.after}`;

  return (
    <section>
      <div className="row spread">
        <h1>诗词填空</h1>
        <button type="button" className="btn btn-ghost" onClick={onHome}>回诗园</button>
      </div>
      <div className="paper">
        <p className="kicker">{question.kind === "char" ? "补一个字" : "接下一句"} · 《{question.poem.title}》</p>
        {question.kind === "char" ? (
          <p className="blank-line">
            {question.before}
            <span className="gap">{picked ? question.answer : "？"}</span>
            {question.after}
          </p>
        ) : (
          question.lines.map((line, index) =>
            line.hidden ? (
              <p key={`${line.text}-${index}`} className="gap-line">{picked ? line.text : "？ ？ ？"}</p>
            ) : (
              <p key={`${line.text}-${index}`} className="poem-line">{line.text}</p>
            ),
          )
        )}
      </div>
      <div className={question.kind === "char" ? "tiles" : "choices"}>
        {question.options.map((option, index) => (
          <button
            key={option.id}
            type="button"
            className={`choice${picked && option.ok ? " good" : ""}${picked === option.id && !option.ok ? " bad" : ""}`}
            disabled={Boolean(picked)}
            onClick={() => choose(option.id)}
          >
            <span className="num">{index + 1}</span>
            <span>{option.text}</span>
          </button>
        ))}
      </div>
      {picked ? (
        <>
          <p className={ok ? "feedback ok" : "feedback no"} role="status">
            {ok ? cheer(profile.name, profile.stars, profile.streak, levelNote) : comfort(profile.name, profile.stars, lost)}
          </p>
          <button type="button" className="btn btn-primary" onClick={next}>下一题</button>
          <PoemSlip poem={question.poem} focus={focus} />
        </>
      ) : null}
    </section>
  );
}

import { useEffect, useState } from "react";
import { cheer, comfort } from "../logic/encourage";
import { authorLine } from "../logic/poems";
import { applyAnswer, markIntro } from "../logic/profile";
import { takeQuiz, type QuizQ } from "../logic/questions";
import { playTone } from "../logic/sound";
import type { AnswerResult, Profile } from "../types";
import { PoemSlip } from "../ui/bits";

type Patch = (updater: (profile: Profile) => AnswerResult) => AnswerResult | null;

export function Quiz({ profile, patch, onHome }: { profile: Profile; patch: Patch; onHome: () => void }) {
  const [question, setQuestion] = useState<QuizQ>(() => takeQuiz(profile.pace));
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
    const result = patch((current) => applyAnswer(current, { correct: option.ok, poem: question.poem, mode: "quiz" }));
    if (!result) return;
    setLost(result.lostStreak);
    setLevelNote(result.levelUp);
    playTone(option.ok ? "ok" : "no");
  }

  if (!profile.intros.quiz) {
    return (
      <section className="paper narrow">
        <p className="kicker">选择题</p>
        <h1>读一读，再点一点</h1>
        <p>有的题问作者，有的题问诗的名字，有的题问哪一句属于这首诗。</p>
        <p>点错了也没关系，芽芽会把正确的亮给你看。</p>
        <button type="button" className="btn btn-primary" onClick={() => patch((current) => markIntro(current, "quiz"))}>
          我知道啦
        </button>
      </section>
    );
  }

  const chosen = question.options.find((item) => item.id === picked);
  const ok = Boolean(chosen?.ok);

  return (
    <section>
      <div className="row spread">
        <h1>选择题</h1>
        <button type="button" className="btn btn-ghost" onClick={onHome}>回诗园</button>
      </div>
      <div className="paper">
        <p className="kicker">{question.prompt}</p>
        {question.kind !== "title" ? (
          <>
            <h2 className="poem-title">《{question.poem.title}》</h2>
            {question.kind === "line" ? <p className="by">{authorLine(question.poem)}</p> : null}
          </>
        ) : null}
        {question.kind !== "line"
          ? (question.focusLine ? [question.focusLine] : question.poem.lines.slice(0, 2)).map((line) => (
              <p key={line} className="poem-line big">{line}</p>
            ))
          : null}
      </div>
      <div className="choices">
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
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setQuestion(takeQuiz(profile.pace));
              setPicked(null);
              setLevelNote(null);
              setLost(0);
            }}
          >
            下一题
          </button>
          <PoemSlip poem={question.poem} focus={question.focusLine} />
        </>
      ) : null}
    </section>
  );
}

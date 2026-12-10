import { useEffect, useState } from "react";
import { cheer, comfort, hitLine } from "../logic/encourage";
import { authorLine } from "../logic/poems";
import { applyAnswer, markIntro } from "../logic/profile";
import { makeQuizPack, takeQuiz, type QuizQ } from "../logic/questions";
import { playTone } from "../logic/sound";
import type { AnswerResult, Profile } from "../types";
import { PoemSlip } from "../ui/bits";
import { celebrate } from "../ui/cheer";
import { RoundResult, formatClock, useRoundTimer } from "../ui/round";

type Patch = (updater: (profile: Profile) => AnswerResult) => AnswerResult | null;

const ROUND = 10;

function freshPack(pace: Profile["pace"]): QuizQ[] {
  const made = makeQuizPack(pace, ROUND);
  return made.length ? made : [takeQuiz(pace)];
}

export function Quiz({ profile, patch, onHome }: { profile: Profile; patch: Patch; onHome: () => void }) {
  const [pack, setPack] = useState(() => freshPack(profile.pace));
  const [question, setQuestion] = useState<QuizQ>(() => pack[0]);
  const [picked, setPicked] = useState<string | null>(null);
  const [levelNote, setLevelNote] = useState<string | null>(null);
  const [lost, setLost] = useState(0);
  const [packIndex, setPackIndex] = useState(0);
  const [packHits, setPackHits] = useState(0);
  const [packDone, setPackDone] = useState(false);
  const { elapsed, reset } = useRoundTimer(Boolean(profile.intros.quiz) && !packDone);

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
    if (option.ok) setPackHits((value) => value + 1);
    const result = patch((current) => applyAnswer(current, { correct: option.ok, poem: question.poem, mode: "quiz" }));
    if (!result) return;
    setLost(result.lostStreak);
    setLevelNote(result.levelUp);
    playTone(option.ok ? "ok" : "no");
    if (option.ok) celebrate(hitLine(result.profile.name, result.profile.streak));
  }

  function startPack() {
    const nextPack = freshPack(profile.pace);
    setPack(nextPack);
    setPackIndex(0);
    setPackHits(0);
    setPackDone(false);
    setQuestion(nextPack[0]);
    setPicked(null);
    setLevelNote(null);
    setLost(0);
    reset();
  }

  function next() {
    if (packIndex + 1 >= pack.length) {
      setPackDone(true);
      return;
    }
    const nextIndex = packIndex + 1;
    setPackIndex(nextIndex);
    setQuestion(pack[nextIndex]);
    setPicked(null);
    setLevelNote(null);
    setLost(0);
  }

  const chosenEarly = question.options.find((item) => item.id === picked);
  useEffect(() => {
    if (!picked || !chosenEarly?.ok || packDone) return;
    const timer = window.setTimeout(() => next(), 1000);
    return () => window.clearTimeout(timer);
  }, [picked, packDone]);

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
      {packDone ? (
        <RoundResult name={profile.name} right={packHits} total={pack.length} seconds={elapsed} onAgain={startPack} onHome={onHome} />
      ) : (
      <>
      <div className="row spread">
        <p className="kicker">{packIndex + 1}/{pack.length}</p>
        <p className="timer">{formatClock(elapsed)}</p>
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
          <PoemSlip poem={question.poem} focus={question.focusLine} />
        </>
      ) : null}
      {picked && !ok ? (
        <div className="next-dock">
          <button type="button" className="btn btn-primary" onClick={next}>
            {packIndex + 1 >= pack.length ? "看成绩" : "下一题"}
          </button>
        </div>
      ) : null}
      </>
      )}
    </section>
  );
}

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { hitLine, paperCheer } from "../logic/encourage";
import { authorLine } from "../logic/poems";
import { applyAnswer, paperGrade, recordPaper } from "../logic/profile";
import { makePaper, stripEnd, type BlankQ, type Choice, type PairBoard, type PaperSet, type QuizQ } from "../logic/questions";
import { celebrate } from "../ui/cheer";
import { playTone } from "../logic/sound";
import type { AnswerResult, Poem, Profile, TaskMode } from "../types";
import { PairRound } from "../ui/pairs";

type Patch = (updater: (profile: Profile) => AnswerResult) => AnswerResult | null;

const SECTIONS: { id: TaskMode; title: string }[] = [
  { id: "blank", title: "诗词填空" },
  { id: "quiz", title: "选择题" },
  { id: "match", title: "诗词连线" },
  { id: "order", title: "诗句排序" },
];

function clock(seconds: number): string {
  const min = Math.floor(seconds / 60);
  const sec = seconds % 60;
  return `${min}:${sec.toString().padStart(2, "0")}`;
}

function listOf(paper: PaperSet, section: number): unknown[] {
  const id = SECTIONS[section]?.id;
  if (id === "blank") return paper.blank;
  if (id === "quiz") return paper.quiz;
  if (id === "match") return paper.match;
  if (id === "order") return paper.order;
  return [];
}

export function Paper({ profile, patch, onHome }: { profile: Profile; patch: Patch; onHome: () => void }) {
  const [paper, setPaper] = useState<PaperSet>(() => makePaper(profile.pace));
  const [section, setSection] = useState(0);
  const [index, setIndex] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [done, setDone] = useState(false);
  const [hits, setHits] = useState(0);
  const [answered, setAnswered] = useState<boolean | null>(null);
  const total = paper.blank.length + paper.quiz.length + paper.match.length + paper.order.length;
  const locked = useRef(false);
  const recorded = useRef(false);
  const hitsRef = useRef(0);
  const elapsedRef = useRef(0);

  useEffect(() => {
    if (done) return;
    const timer = window.setInterval(() => {
      elapsedRef.current += 1;
      setElapsed(elapsedRef.current);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [done]);

  useEffect(() => {
    if (answered !== true || done) return;
    const timer = window.setTimeout(() => next(), 1000);
    return () => window.clearTimeout(timer);
  }, [answered, done, index, section]);

  function restart() {
    setPaper(makePaper(profile.pace));
    setSection(0);
    setIndex(0);
    setElapsed(0);
    setDone(false);
    setHits(0);
    hitsRef.current = 0;
    elapsedRef.current = 0;
    setAnswered(null);
    locked.current = false;
    recorded.current = false;
  }

  function settle() {
    if (recorded.current || total <= 0) return;
    recorded.current = true;
    setDone(true);
    patch((current) => recordPaper(current, { seconds: elapsedRef.current, right: hitsRef.current, total }));
  }

  function mark(ok: boolean, mode: TaskMode, poem: Poem) {
    if (locked.current || answered !== null) return;
    locked.current = true;
    if (ok) hitsRef.current += 1;
    setHits(hitsRef.current);
    setAnswered(ok);
    const result = patch((current) => applyAnswer(current, { correct: ok, poem, mode }));
    playTone(ok ? "ok" : "no");
    if (ok && result) celebrate(hitLine(result.profile.name, result.profile.streak));
  }

  function next() {
    const list = listOf(paper, section);
    locked.current = false;
    setAnswered(null);
    if (index + 1 < list.length) {
      setIndex((value) => value + 1);
      return;
    }
    if (section + 1 < SECTIONS.length) {
      setSection((value) => value + 1);
      setIndex(0);
      return;
    }
    settle();
  }

  const meta = SECTIONS[section];
  const list = listOf(paper, section);
  const item = list[index];

  return (
    <section>
      <div className="row spread">
        <h1>挑战</h1>
        <button type="button" className="btn btn-ghost" onClick={onHome}>回诗园</button>
      </div>
      {done ? (
        <div className="paper settle">
          <p className="kicker">结算</p>
          <p className="grade">{paperGrade(hits, total)}</p>
          <p>用时 {clock(elapsed)}</p>
          <p>答对 {hits} 题</p>
          <p>答错 {Math.max(0, total - hits)} 题</p>
          <p>{paperCheer(profile.name, paperGrade(hits, total), hits, Math.max(0, total - hits))}</p>
          <div className="row">
            <button type="button" className="btn btn-primary" onClick={restart}>再来一次挑战</button>
            <button type="button" className="btn" onClick={onHome}>回到首页</button>
          </div>
          {profile.papers.length ? (
            <div className="paper-log">
              <p className="kicker">已保存的挑战</p>
              {profile.papers.slice(0, 8).map((item) => (
                <p key={item.at}>
                  <strong>{item.grade}</strong>
                  <span>答对 {item.right} · 答错 {item.wrong} · {clock(item.seconds)}</span>
                </p>
              ))}
            </div>
          ) : null}
        </div>
      ) : meta && item ? (
        <>
          <div className="row spread">
            <p className="kicker">{meta.title} {index + 1}/{list.length}</p>
            <p className="timer">{clock(elapsed)}</p>
          </div>
          <p className="quiet">这一组 {list.length} 题做完，再进入下一种。</p>
          {meta.id === "blank" ? (
            <BlankItem key={`b-${index}`} question={item as BlankQ} answered={answered} onPick={(ok) => mark(ok, "blank", (item as BlankQ).poem)} />
          ) : null}
          {meta.id === "quiz" ? (
            <QuizItem key={`q-${index}`} question={item as QuizQ} onPick={(ok) => mark(ok, "quiz", (item as QuizQ).poem)} />
          ) : null}
          {meta.id === "match" ? (
            <PairRound key={`m-${index}`} board={item as PairBoard} onResult={(ok) => mark(ok, "match", (item as PairBoard).poem)} />
          ) : null}
          {meta.id === "order" ? (
            <OrderItem key={`o-${index}`} round={item as PaperSet["order"][number]} onCheck={(ok) => mark(ok, "order", (item as PaperSet["order"][number]).poem)} />
          ) : null}
          {answered === false ? (
            <div className="next-dock">
              <button type="button" className="btn btn-primary" onClick={next}>
                {section === SECTIONS.length - 1 && index + 1 >= list.length ? "看成绩" : "下一题"}
              </button>
            </div>
          ) : null}
        </>
      ) : (
        <p className="paper">这次挑战没出好。回首页再开一次。</p>
      )}
    </section>
  );
}

function Choices({ options, picked, onPick }: { options: Choice[]; picked: string | null; onPick: (id: string) => void }) {
  return (
    <div className="choices">
      {options.map((option, optionIndex) => (
        <button
          key={option.id}
          type="button"
          className={`choice${picked && option.ok ? " good" : ""}${picked === option.id && !option.ok ? " bad" : ""}`}
          disabled={Boolean(picked)}
          onClick={() => onPick(option.id)}
        >
          <span className="num">{optionIndex + 1}</span>
          <span>{option.text}</span>
        </button>
      ))}
    </div>
  );
}

function BlankItem({ question, answered, onPick }: { question: BlankQ; answered: boolean | null; onPick: (ok: boolean) => void }) {
  const [picked, setPicked] = useState<string | null>(null);
  function choose(id: string) {
    if (picked) return;
    const option = question.options.find((item) => item.id === id);
    if (!option) return;
    setPicked(id);
    onPick(option.ok);
  }
  const shown = picked ?? (answered !== null ? question.answer : null);
  return (
    <>
      <div className="paper">
        <p className="kicker">{question.kind === "char" ? "补一个字" : question.kind === "word" ? "补一个词" : "接下一句"} · 《{question.poem.title}》</p>
        {question.kind === "line" ? (
          question.lines.map((line, lineIndex) => (
            line.hidden
              ? <p key={`${line.text}-${lineIndex}`} className="gap-line">{shown ? line.text : "？ ？ ？"}</p>
              : <p key={`${line.text}-${lineIndex}`} className="poem-line">{line.text}</p>
          ))
        ) : (
          <p className="blank-line">
            {question.before}
            <span className="gap">{shown ? question.answer : question.kind === "word" ? "？？" : "？"}</span>
            {question.after}
          </p>
        )}
      </div>
      <Choices options={question.options} picked={picked} onPick={choose} />
    </>
  );
}

function QuizItem({ question, onPick }: { question: QuizQ; onPick: (ok: boolean) => void }) {
  const [picked, setPicked] = useState<string | null>(null);
  function choose(id: string) {
    if (picked) return;
    const option = question.options.find((item) => item.id === id);
    if (!option) return;
    setPicked(id);
    onPick(option.ok);
  }
  return (
    <>
      <div className="paper">
        <p className="kicker">{question.prompt}</p>
        {question.kind !== "title" ? <h2 className="poem-title">《{question.poem.title}》</h2> : null}
        {question.kind !== "line"
          ? (question.focusLine ? [question.focusLine] : question.poem.lines.slice(0, 2)).map((line) => (
              <p key={line} className="poem-line">{line}</p>
            ))
          : null}
      </div>
      <Choices options={question.options} picked={picked} onPick={choose} />
    </>
  );
}

function OrderItem({ round, onCheck }: { round: PaperSet["order"][number]; onCheck: (ok: boolean) => void }) {
  const [lines, setLines] = useState(round.lines);
  const [drag, setDrag] = useState<number | null>(null);
  const [result, setResult] = useState<"ok" | "no" | null>(null);
  const from = useRef<number | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  function onDown(slot: number, event: PointerEvent<HTMLButtonElement>) {
    if (result) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    from.current = slot;
    setDrag(slot);
  }

  function onMove(event: PointerEvent<HTMLDivElement>) {
    if (from.current === null || !listRef.current || result) return;
    const box = listRef.current.getBoundingClientRect();
    const slot = Math.max(0, Math.min(lines.length - 1, Math.floor((event.clientY - box.top) / (box.height / lines.length))));
    const current = from.current;
    if (slot === current) return;
    setLines((prev) => {
      const next = [...prev];
      const [item] = next.splice(current, 1);
      next.splice(slot, 0, item);
      return next;
    });
    from.current = slot;
    setDrag(slot);
  }

  function onUp() {
    from.current = null;
    setDrag(null);
  }

  function check() {
    if (result) return;
    const ok = lines.every((line, lineIndex) => line === round.poem.lines[lineIndex]);
    setResult(ok ? "ok" : "no");
    onCheck(ok);
  }

  return (
    <>
      <p className="by">《{round.poem.title}》 · {authorLine(round.poem)}</p>
      <div className="order-list" ref={listRef} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
        {lines.map((line, lineIndex) => {
          const wrong = result === "no" && line !== round.poem.lines[lineIndex];
          return (
            <button
              key={line}
              type="button"
              className={`order-row${drag === lineIndex ? " drag" : ""}${wrong ? " bad" : ""}`}
              onPointerDown={(event) => onDown(lineIndex, event)}
            >
              <span className="order-handle" aria-hidden="true">≡</span>
              <span>{result ? round.poem.lines[lineIndex] : stripEnd(line)}</span>
            </button>
          );
        })}
      </div>
      {result === null ? <button type="button" className="btn btn-primary" onClick={check}>对一下</button> : null}
    </>
  );
}

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { authorLine } from "../logic/poems";
import { cheer, comfort, hitLine } from "../logic/encourage";
import { applyAnswer } from "../logic/profile";
import { makeOrder, makeOrderPack, stripEnd } from "../logic/questions";
import { celebrate } from "../ui/cheer";
import { RoundResult, formatClock, useRoundTimer } from "../ui/round";
import { playTone } from "../logic/sound";
import type { AnswerResult, Profile } from "../types";

type Patch = (updater: (profile: Profile) => AnswerResult) => AnswerResult | null;

const ROUND = 5;

function freshPack(pace: Profile["pace"]) {
  const made = makeOrderPack(pace, ROUND);
  if (made.length) return made;
  const one = makeOrder(pace);
  return one ? [one] : [];
}

export function Order({ profile, patch, onHome }: { profile: Profile; patch: Patch; onHome: () => void }) {
  const [pack, setPack] = useState(() => freshPack(profile.pace));
  const [round, setRound] = useState(() => pack[0]);
  const [lines, setLines] = useState(round.lines);
  const [drag, setDrag] = useState<number | null>(null);
  const [result, setResult] = useState<"ok" | "no" | null>(null);
  const [note, setNote] = useState("");
  const [packIndex, setPackIndex] = useState(0);
  const [packHits, setPackHits] = useState(0);
  const [packDone, setPackDone] = useState(false);
  const { elapsed, reset } = useRoundTimer(!packDone);
  const from = useRef<number | null>(null);
  const listRef = useRef<HTMLDivElement>(null);

  function load(next: { poem: typeof round.poem; lines: string[] }) {
    setRound(next);
    setLines(next.lines);
    setResult(null);
    setNote("");
    setDrag(null);
    from.current = null;
  }

  function startPack() {
    const rounds = freshPack(profile.pace);
    setPack(rounds);
    setPackIndex(0);
    setPackHits(0);
    setPackDone(false);
    reset();
    if (rounds[0]) load(rounds[0]);
  }

  function restart() {
    if (packIndex + 1 >= pack.length) {
      setPackDone(true);
      return;
    }
    const nextIndex = packIndex + 1;
    setPackIndex(nextIndex);
    load(pack[nextIndex]);
  }

  useEffect(() => {
    if (result !== "ok" || packDone) return;
    const timer = window.setTimeout(() => restart(), 1000);
    return () => window.clearTimeout(timer);
  }, [result, packDone]);

  function onDown(index: number, event: PointerEvent<HTMLButtonElement>) {
    if (result) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    from.current = index;
    setDrag(index);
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
    const ok = lines.every((line, index) => line === round.poem.lines[index]);
    setResult(ok ? "ok" : "no");
    if (ok) setPackHits((value) => value + 1);
    const answer = patch((current) => applyAnswer(current, { correct: ok, poem: round.poem, mode: "order" }));
    if (!answer) return;
    setNote(ok
      ? cheer(answer.profile.name, answer.profile.stars, answer.profile.streak, answer.levelUp)
      : comfort(answer.profile.name, answer.profile.stars, answer.lostStreak));
    playTone(ok ? "ok" : "no");
    if (ok) celebrate(hitLine(answer.profile.name, answer.profile.streak));
  }

  return (
    <section>
      <div className="row spread">
        <div>
          <h1>诗句排序</h1>
          <p className="by">《{round.poem.title}》 · {authorLine(round.poem)}</p>
        </div>
        <button type="button" className="btn btn-ghost" onClick={onHome}>回诗园</button>
      </div>
      <p className="lead">按住一句，拖回原来的位置，再点对一下。</p>
      {packDone ? (
        <RoundResult name={profile.name} right={packHits} total={pack.length} seconds={elapsed} onAgain={startPack} onHome={onHome} />
      ) : (
      <>
      <div className="row spread">
        <p className="kicker">{packIndex + 1}/{pack.length}</p>
        <p className="timer">{formatClock(elapsed)}</p>
      </div>
      <div className="order-list" ref={listRef} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
        {lines.map((line, index) => {
          const wrong = result === "no" && line !== round.poem.lines[index];
          return (
            <button
              key={line}
              type="button"
              className={`order-row${drag === index ? " drag" : ""}${wrong ? " bad" : ""}`}
              onPointerDown={(event) => onDown(index, event)}
            >
              <span className="order-handle" aria-hidden="true">≡</span>
              <span>{result ? round.poem.lines[index] : stripEnd(line)}</span>
            </button>
          );
        })}
      </div>
      {result === "no" ? <p className="quiet">红边的句子原来不在这个位置。上面已经换成正确顺序。</p> : null}
      {note ? <p className={result === "ok" ? "feedback ok" : "feedback no"} role="status">{note}</p> : null}
      {result === "no" ? (
        <div className="next-dock">
          <button type="button" className="btn btn-primary" onClick={restart}>{packIndex + 1 >= pack.length ? "看成绩" : "下一题"}</button>
        </div>
      ) : result ? null : (
        <button type="button" className="btn btn-primary" onClick={check}>对一下</button>
      )}
      </>
      )}
    </section>
  );
}

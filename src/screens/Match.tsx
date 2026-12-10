import { useEffect, useRef, useState } from "react";
import { cheer, comfort, hitLine } from "../logic/encourage";
import { applyAnswer } from "../logic/profile";
import { makeMatchPack, makePairs, type PairBoard, type PairKind } from "../logic/questions";
import { playTone } from "../logic/sound";
import type { AnswerResult, Profile } from "../types";
import { PairRound } from "../ui/pairs";
import { celebrate } from "../ui/cheer";
import { RoundResult, formatClock, useRoundTimer } from "../ui/round";

type Patch = (updater: (profile: Profile) => AnswerResult) => AnswerResult | null;

const KINDS: { id: PairKind; label: string }[] = [
  { id: "line", label: "上句—下句" },
  { id: "title", label: "诗名—名句" },
  { id: "author", label: "作者—作品" },
  { id: "image", label: "意象—诗句" },
];

const ROUND = 5;

function deal(kind: PairKind, pace: Profile["pace"]): PairBoard | null {
  return makePairs(kind, pace) ?? makePairs(kind, "grow");
}

function freshPack(kind: PairKind, pace: Profile["pace"]): PairBoard[] {
  const made = makeMatchPack(pace, kind, ROUND);
  const one = made.length ? null : deal(kind, pace);
  return made.length ? made : one ? [one] : [];
}

export function Match({ profile, patch, onHome }: { profile: Profile; patch: Patch; onHome: () => void }) {
  const [kind, setKind] = useState<PairKind>("line");
  const [pack, setPack] = useState(() => freshPack("line", profile.pace));
  const [board, setBoard] = useState<PairBoard | null>(() => pack[0] ?? null);
  const [note, setNote] = useState("");
  const [result, setResult] = useState<"ok" | "no" | null>(null);
  const [packIndex, setPackIndex] = useState(0);
  const [packHits, setPackHits] = useState(0);
  const [packDone, setPackDone] = useState(false);
  const { elapsed, reset } = useRoundTimer(!packDone);
  const settled = useRef(false);

  function load(next: PairBoard) {
    settled.current = false;
    setResult(null);
    setBoard(next);
    setNote("");
  }

  function startPack(nextKind = kind) {
    const boards = freshPack(nextKind, profile.pace);
    setKind(nextKind);
    setPack(boards);
    setPackIndex(0);
    setPackHits(0);
    setPackDone(false);
    reset();
    if (boards[0]) load(boards[0]);
    else setBoard(null);
  }

  function continuePack() {
    if (packIndex + 1 >= pack.length) {
      setPackDone(true);
      setResult(null);
      return;
    }
    const nextIndex = packIndex + 1;
    setPackIndex(nextIndex);
    load(pack[nextIndex]);
  }

  function finish(ok: boolean) {
    if (!board || settled.current) return;
    settled.current = true;
    if (ok) setPackHits((value) => value + 1);
    const answer = patch((profileNow) => applyAnswer(profileNow, { correct: ok, poem: board.poem, mode: "match" }));
    if (answer) {
      setNote(ok
        ? cheer(answer.profile.name, answer.profile.stars, answer.profile.streak, answer.levelUp)
        : comfort(answer.profile.name, answer.profile.stars, answer.lostStreak));
    }
    setResult(ok ? "ok" : "no");
    playTone(ok ? "ok" : "no");
    if (ok && answer) celebrate(hitLine(answer.profile.name, answer.profile.streak));
  }

  useEffect(() => {
    if (result !== "ok" || packDone) return;
    const timer = window.setTimeout(() => continuePack(), 1000);
    return () => window.clearTimeout(timer);
  }, [result, packDone]);

  return (
    <section>
      <div className="row spread">
        <h1>诗词连线</h1>
        <button type="button" className="btn btn-ghost" onClick={onHome}>回诗园</button>
      </div>
      <p className="lead">先点左边，再点右边，中间会连上线。全部连完再对一下，对过就不能改。</p>
      {packDone ? (
        <RoundResult name={profile.name} right={packHits} total={pack.length} seconds={elapsed} onAgain={() => startPack(kind)} onHome={onHome} />
      ) : board ? (
        <>
          <div className="row spread">
            <p className="kicker">{packIndex + 1}/{pack.length}</p>
            <p className="timer">{formatClock(elapsed)}</p>
          </div>
          <div className="mode-switch" role="group" aria-label="连线类型">
            {KINDS.map((item) => (
              <button key={item.id} type="button" className={kind === item.id ? "btn on" : "btn"} onClick={() => startPack(item.id)}>
                {item.label}
              </button>
            ))}
          </div>
          <PairRound board={board} onResult={finish} />
          {note ? <p className={result === "ok" ? "feedback ok" : "feedback no"} role="status">{note}</p> : null}
          {result === "no" ? (
            <div className="next-dock">
              <button type="button" className="btn btn-primary" onClick={continuePack}>
                {packIndex + 1 >= pack.length ? "看成绩" : "下一题"}
              </button>
            </div>
          ) : null}
        </>
      ) : (
        <p className="paper">这一类题暂时凑不齐。换一种连线。</p>
      )}
    </section>
  );
}

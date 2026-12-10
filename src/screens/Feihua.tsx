import { useState } from "react";
import { cheer, comfort } from "../logic/encourage";
import { poemById } from "../logic/poems";
import { applyAnswer, finishFeihuaRound, markIntro, noteFeihuaChar } from "../logic/profile";
import { feihuaMenu, makeFeihua, type FeihuaQ } from "../logic/questions";
import { playTone } from "../logic/sound";
import type { AnswerResult, Profile } from "../types";
import { Highlight, Mascot } from "../ui/art";
import { PoemSlip } from "../ui/bits";

type Patch = (updater: (profile: Profile) => AnswerResult) => AnswerResult | null;

export function Feihua({ profile, patch, onHome }: { profile: Profile; patch: Patch; onHome: () => void }) {
  const [phase, setPhase] = useState<"pick" | "play" | "summary">("pick");
  const [char, setChar] = useState("");
  const [used, setUsed] = useState<Set<string>>(new Set());
  const [chain, setChain] = useState(0);
  const [peaches, setPeaches] = useState(3);
  const [question, setQuestion] = useState<FeihuaQ | null>(null);
  const [misses, setMisses] = useState(0);
  const [disabled, setDisabled] = useState<string[]>([]);
  const [hint, setHint] = useState("");
  const [picked, setPicked] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [goal, setGoal] = useState(6);
  const menu = feihuaMenu();

  function deal(nextChar: string, already: Set<string>) {
    const next = makeFeihua({ char: nextChar, used: already, pace: profile.pace });
    if (!next) return false;
    const keys = new Set(already);
    keys.add(next.sample.key);
    next.cards.forEach((card) => keys.add(card.key));
    setUsed(keys);
    setQuestion(next);
    setMisses(0);
    setDisabled([]);
    setHint("");
    setPicked(null);
    return true;
  }

  function start(nextChar: string) {
    patch((current) => noteFeihuaChar(current, nextChar));
    setChar(nextChar);
    setChain(0);
    setPeaches(3);
    setGoal(6);
    setNote("");
    setPhase("play");
    if (!deal(nextChar, new Set())) setPhase("summary");
  }

  function settle(finalChain: number, finalPeaches: number) {
    patch((current) => finishFeihuaRound(current, { chain: finalChain, peaches: finalPeaches }));
  }

  function choose(card: FeihuaQ["cards"][number]) {
    if (!question || picked || disabled.includes(card.key)) return;
    if (card.hit) {
      setChain(chain + 1);
      setPicked(card.key);
      const poem = poemById(card.poemId);
      if (poem) {
        const result = patch((current) => applyAnswer(current, { correct: true, poem, mode: "feihua" }));
        if (result) setNote(cheer(result.profile.name, result.profile.stars, result.profile.streak, result.levelUp));
        playTone("ok");
      }
      return;
    }
    if (profile.pace === "sprout" && misses === 0) {
      setMisses(1);
      setDisabled((items) => [...items, card.key]);
      setHint(`这句里没有「${question.char}」，再找找看。`);
      return;
    }
    const left = peaches - 1;
    setPeaches(left);
    setPicked(card.key);
    const correct = question.cards.find((item) => item.hit);
    const poem = correct ? poemById(correct.poemId) : undefined;
    if (poem) {
      const result = patch((current) => applyAnswer(current, { correct: false, poem, mode: "feihua" }));
      if (result) setNote(comfort(result.profile.name, result.profile.stars, result.lostStreak));
      playTone("no");
    }
  }

  function continuePlay() {
    if (peaches <= 0 || chain >= goal) {
      settle(chain, peaches);
      setPhase("summary");
      return;
    }
    if (!deal(char, used)) {
      settle(chain, peaches);
      setPhase("summary");
    }
  }

  if (!profile.intros.feihua) {
    return (
      <section className="paper narrow">
        <p className="kicker">飞花令</p>
        <h1>和芽芽对一句</h1>
        <p>先选一个字，比如「花」。芽芽念一句带这个字的诗，你从四张卡片里，再找出带这个字的句子。</p>
        <p>萌芽难度里，第一次点错还可以再找。三颗桃子用完，这一局就先休息。</p>
        <button type="button" className="btn btn-primary" onClick={() => patch((current) => markIntro(current, "feihua"))}>
          我知道啦
        </button>
      </section>
    );
  }

  if (phase === "pick") {
    return (
      <section>
        <div className="row spread">
          <h1>飞花令</h1>
          <button type="button" className="btn btn-ghost" onClick={onHome}>
            回诗园
          </button>
        </div>
        <p className="lead">选一个字。芽芽会先念一句，轮到你来接。</p>
        <div className="menu-grid">
          {menu.map((item) => (
            <button key={item.char} type="button" className="char-key" onClick={() => start(item.char)}>
              <strong>{item.char}</strong>
              <span>{item.count} 句</span>
            </button>
          ))}
        </div>
      </section>
    );
  }

  if (phase === "summary" || !question) {
    const mood = chain >= 6 ? "cheer" : peaches === 0 ? "oops" : "happy";
    const canContinue = Boolean(char) && peaches > 0 && chain < 8 && makeFeihua({ char, used, pace: profile.pace }) !== null;
    return (
      <section className="paper narrow summary">
        <Mascot mood={mood} />
        <h1>{chain >= 6 ? "这一局接得很漂亮" : "这一局先停在这里"}</h1>
        <p>
          {profile.name}，你接上了 {chain} 句
          {char ? `「${char}」` : ""}。{peaches === 0 ? "桃子用完了，休息一下再来。" : "芽芽给你鼓掌。"}
        </p>
        <div className="row">
          {canContinue ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setGoal(Math.min(8, chain + 2));
                setPhase("play");
                deal(char, used);
              }}
            >
              再接两句
            </button>
          ) : null}
          <button type="button" className="btn btn-primary" onClick={() => start(char)}>
            再来一局
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => setPhase("pick")}>
            换一个字
          </button>
          <button type="button" className="btn btn-ghost" onClick={onHome}>
            回诗园
          </button>
        </div>
      </section>
    );
  }

  const answered = Boolean(picked);
  const correctCard = question.cards.find((card) => card.hit);
  const chosen = question.cards.find((card) => card.key === picked);
  const focusPoem = poemById((chosen?.hit ? chosen.poemId : correctCard?.poemId) ?? "");
  const message = answered ? note : hint;

  return (
    <section>
      <div className="row spread">
        <button type="button" className="btn btn-ghost" onClick={() => { settle(chain, peaches); onHome(); }}>
          回诗园
        </button>
        <p className="chain">已接 {chain}/6</p>
        <p className="peaches" aria-label={`还剩 ${peaches} 颗桃子`}>
          {Array.from({ length: 3 }, (_, index) => (
            <span key={index} className={index < peaches ? "peach" : "peach off"}>桃</span>
          ))}
        </p>
      </div>
      <div className="char-big" aria-hidden="true">{question.char}</div>
      <div className="paper">
        <p className="kicker">芽芽接了一句</p>
        <p className="poem-line big">
          <Highlight text={question.sample.line} mark={question.char} />
        </p>
        <p className="by">《{question.sample.title}》 · {question.sample.author}</p>
        <p className="prompt">找出也有「{question.char}」的诗句</p>
      </div>
      <div className="choices">
        {question.cards.map((card, index) => {
          const show = answered || disabled.includes(card.key);
          const good = answered && card.hit;
          const bad = (picked === card.key && !card.hit) || (disabled.includes(card.key) && !card.hit);
          return (
            <button
              key={card.key}
              type="button"
              className={`choice${good ? " good" : ""}${bad ? " bad" : ""}`}
              disabled={answered || disabled.includes(card.key)}
              onClick={() => choose(card)}
            >
              <span className="num">{index + 1}</span>
              <span>{show && answered ? <Highlight text={card.line} mark={question.char} /> : card.line}</span>
            </button>
          );
        })}
      </div>
      {message ? <p className={answered ? (chosen?.hit ? "feedback ok" : "feedback no") : "hint"} role="status">{message}</p> : null}
      {answered ? (
        <button type="button" className="btn btn-primary" onClick={continuePlay}>
          {chain >= goal || peaches <= 0 ? "看看这一局" : "下一句"}
        </button>
      ) : null}
      {answered && focusPoem ? <PoemSlip poem={focusPoem} focus={chosen?.hit ? chosen.line : correctCard?.line} /> : null}
    </section>
  );
}

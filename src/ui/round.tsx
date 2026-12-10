import { useEffect, useRef, useState } from "react";
import { setCheer } from "../logic/encourage";
import { paperGrade } from "../logic/profile";

export function formatClock(seconds: number): string {
  const min = Math.floor(seconds / 60);
  const sec = seconds % 60;
  return `${min}:${sec.toString().padStart(2, "0")}`;
}

export function useRoundTimer(running: boolean) {
  const [elapsed, setElapsed] = useState(0);
  const ref = useRef(0);
  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      ref.current += 1;
      setElapsed(ref.current);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running]);
  function reset() {
    ref.current = 0;
    setElapsed(0);
  }
  return { elapsed, reset };
}

export function RoundResult({
  name,
  right,
  total,
  seconds,
  onAgain,
  onHome,
}: {
  name: string;
  right: number;
  total: number;
  seconds: number;
  onAgain: () => void;
  onHome: () => void;
}) {
  const grade = paperGrade(right, total);
  const wrong = Math.max(0, total - right);
  return (
    <div className="paper settle">
      <p className="kicker">这一把</p>
      <p className="grade">{grade}</p>
      <p>用时 {formatClock(seconds)}</p>
      <p>答对 {right} 题</p>
      <p>答错 {wrong} 题</p>
      <p>{setCheer(name, grade, right, wrong)}</p>
      <div className="row">
        <button type="button" className="btn btn-primary" onClick={onAgain}>再来一把</button>
        <button type="button" className="btn" onClick={onHome}>回到首页</button>
      </div>
    </div>
  );
}

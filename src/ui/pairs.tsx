import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { PairBoard } from "../logic/questions";

type Link = { left: string; right: string };
type Seg = { key: string; x1: number; y1: number; x2: number; y2: number; tone: "draw" | "ok" | "no" | "fix" };

export function PairRound({ board, onResult }: { board: PairBoard; onResult: (ok: boolean) => void }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const reported = useRef(false);
  const [leftId, setLeftId] = useState<string | null>(null);
  const [links, setLinks] = useState<Link[]>([]);
  const [graded, setGraded] = useState(false);
  const [segs, setSegs] = useState<Seg[]>([]);
  const done = links.length === board.lefts.length;

  useEffect(() => {
    setLeftId(null);
    setLinks([]);
    setGraded(false);
    reported.current = false;
  }, [board]);

  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const draw = () => {
      const box = root.getBoundingClientRect();
      const edge = (side: "L" | "R", id: string) => {
        const el = root.querySelector<HTMLElement>(`[data-side="${side}"][data-id="${CSS.escape(id)}"]`);
        if (!el) return null;
        const rect = el.getBoundingClientRect();
        return {
          x: (side === "L" ? rect.right : rect.left) - box.left,
          y: rect.top + rect.height / 2 - box.top,
        };
      };
      const next: Seg[] = [];
      for (const link of links) {
        const from = edge("L", link.left);
        const to = edge("R", link.right);
        if (!from || !to) continue;
        const correct = link.left === link.right;
        next.push({
          key: `${link.left}-${link.right}`,
          x1: from.x,
          y1: from.y,
          x2: to.x,
          y2: to.y,
          tone: graded ? (correct ? "ok" : "no") : "draw",
        });
        if (graded && !correct) {
          const fix = edge("R", link.left);
          if (fix) {
            next.push({
              key: `${link.left}-fix`,
              x1: from.x,
              y1: from.y,
              x2: fix.x,
              y2: fix.y,
              tone: "fix",
            });
          }
        }
      }
      setSegs(next);
    };
    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(root);
    return () => observer.disconnect();
  }, [board, graded, links]);

  function chooseLeft(id: string) {
    if (graded) return;
    setLeftId(id);
  }

  function chooseRight(id: string) {
    if (!leftId || graded) return;
    setLinks((prev) => [...prev.filter((link) => link.left !== leftId && link.right !== id), { left: leftId, right: id }]);
    setLeftId(null);
  }

  function grade() {
    if (!done || graded || reported.current) return;
    const ok = links.every((link) => link.left === link.right);
    setGraded(true);
    reported.current = true;
    onResult(ok);
  }

  return (
    <>
      <div className="pair-board" ref={rootRef}>
        <svg className="pair-lines" aria-hidden="true">
          {segs.map((seg) => (
            <g key={seg.key} className={seg.tone}>
              <line x1={seg.x1} y1={seg.y1} x2={seg.x2} y2={seg.y2} />
              <circle cx={seg.x1} cy={seg.y1} r="4" />
              <circle cx={seg.x2} cy={seg.y2} r="4" />
            </g>
          ))}
        </svg>
        <div className="pair-col">
          <p className="kicker">{board.leftLabel}</p>
          {board.lefts.map((card) => {
            const link = links.find((item) => item.left === card.id);
            const good = graded && link?.left === link?.right;
            const bad = graded && link && link.left !== link.right;
            return (
              <button
                key={`L-${card.id}`}
                type="button"
                data-side="L"
                data-id={card.id}
                className={`pair-card${board.kind === "image" ? " image" : ""}${leftId === card.id ? " on" : ""}${link && !graded ? " linked" : ""}${good ? " good" : ""}${bad ? " bad" : ""}`}
                disabled={graded}
                onClick={() => chooseLeft(card.id)}
              >
                {card.text}
              </button>
            );
          })}
        </div>
        <div className="pair-col">
          <p className="kicker">{board.rightLabel}</p>
          {board.rights.map((card) => {
            const link = links.find((item) => item.right === card.id);
            const good = graded && link?.left === link?.right;
            const bad = graded && link && link.left !== link.right;
            return (
              <button
                key={`R-${card.id}`}
                type="button"
                data-side="R"
                data-id={card.id}
                className={`pair-card${link && !graded ? " linked" : ""}${good ? " good" : ""}${bad ? " bad" : ""}`}
                disabled={graded}
                onClick={() => chooseRight(card.id)}
              >
                {card.text}
              </button>
            );
          })}
        </div>
      </div>
      {graded ? (
        <p className="quiet">{links.every((link) => link.left === link.right) ? "全部配上了。" : "红线配错了，绿虚线才是原来的一对。"}</p>
      ) : done ? (
        <button type="button" className="btn btn-primary" onClick={grade}>对一下</button>
      ) : (
        <p className="quiet">先点左边，再点右边。线都连完，再对一下。</p>
      )}
    </>
  );
}

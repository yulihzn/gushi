import { useEffect, useRef, useState } from "react";

const COLORS = ["#e25b4a", "#f0b429", "#1f8a72", "#2f6f97", "#e9899a", "#7dcea0"];
const BITS = 16;

type BurstNote = { id: number; text: string };

let listen: ((note: BurstNote) => void) | null = null;
let seq = 0;

export function celebrate(text: string) {
  seq += 1;
  listen?.({ id: seq, text });
}

function Burst({ text }: { text: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    root.querySelectorAll("i").forEach((node, index) => {
      const angle = (index / BITS) * Math.PI * 2;
      const dist = 78 + (index % 4) * 26;
      const x = Math.round(Math.cos(angle) * dist);
      const y = Math.round(Math.sin(angle) * dist - 24);
      node.animate(
        [
          { transform: "translate(-50%, -50%) scale(0.3)", opacity: 1 },
          { transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px)) rotate(${index * 32}deg) scale(1)`, opacity: 0 },
        ],
        { duration: 1000, easing: "ease-out", fill: "forwards" },
      );
    });
  }, []);
  return (
    <div ref={ref} className="cheer-burst">
      <p className="cheer-line" role="status">{text}</p>
      {Array.from({ length: BITS }, (_, index) => (
        <i key={index} aria-hidden="true" style={{ background: COLORS[index % COLORS.length] }} />
      ))}
    </div>
  );
}

export function Cheer() {
  const [bursts, setBursts] = useState<BurstNote[]>([]);
  useEffect(() => {
    listen = (note) => {
      setBursts((items) => [...items, note]);
      window.setTimeout(() => setBursts((items) => items.filter((item) => item.id !== note.id)), 1000);
    };
    return () => {
      listen = null;
    };
  }, []);
  return (
    <>
      {bursts.map((note) => <Burst key={note.id} text={note.text} />)}
    </>
  );
}

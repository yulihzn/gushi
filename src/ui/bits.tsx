import type { CSSProperties } from "react";
import { authorLine, collectionLabel, poemExcerpt } from "../logic/poems";
import type { Poem } from "../types";

export function PoemSlip({ poem, focus }: { poem: Poem; focus?: string }) {
  const lines = poemExcerpt(poem, focus);
  return (
    <div className="poem-slip">
      <p className="kicker">{collectionLabel(poem)}</p>
      <h3>《{poem.title}》</h3>
      <p className="by">{authorLine(poem)}</p>
      {lines.map((line, index) => (
        <p key={`${poem.id}-${index}`} className={line === focus ? "poem-line hot" : "poem-line"}>
          {line}
        </p>
      ))}
    </div>
  );
}

export function SealMark({ stamp }: { stamp: string }) {
  return (
    <span className="seal-face" aria-hidden="true">
      {Array.from(stamp).map((char, index) => (
        <i key={index}>{char}</i>
      ))}
    </span>
  );
}

export function Seal({ stamp, name, locked }: { stamp: string; name: string; locked?: boolean }) {
  const tilt = ((stamp.codePointAt(0) ?? 0) % 7) - 3;
  return (
    <div className={locked ? "seal locked" : "seal"} style={{ "--tilt": `${tilt}deg` } as CSSProperties}>
      <SealMark stamp={stamp} />
      <small>{name}</small>
    </div>
  );
}

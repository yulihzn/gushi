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

export function Seal({ stamp, name, locked }: { stamp: string; name: string; locked?: boolean }) {
  return (
    <div className={locked ? "seal locked" : "seal"}>
      <span>{stamp}</span>
      <small>{name}</small>
    </div>
  );
}

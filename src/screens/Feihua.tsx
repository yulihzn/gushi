import { useMemo, useState } from "react";
import { markIntro, noteFeihuaChar } from "../logic/profile";
import { feihuaMenu, poemsWithChar } from "../logic/questions";
import type { AnswerResult, Profile } from "../types";
import { Highlight } from "../ui/art";
import { PoemSlip } from "../ui/bits";
import { authorLine } from "../logic/poems";

type Patch = (updater: (profile: Profile) => AnswerResult) => AnswerResult | null;

const PAGE = 8;

function firstHan(text: string): string {
  return text.match(/\p{Script=Han}/gu)?.at(-1) ?? "";
}

export function Feihua({ profile, patch, onHome }: { profile: Profile; patch: Patch; onHome: () => void }) {
  const menu = useMemo(() => feihuaMenu(profile.pace), [profile.pace]);
  const [char, setChar] = useState("");
  const [draft, setDraft] = useState("");
  const [shown, setShown] = useState(PAGE);
  const [openId, setOpenId] = useState<string | null>(null);
  const hits = useMemo(() => (char ? poemsWithChar(char, profile.pace) : []), [char, profile.pace]);

  function choose(next: string) {
    if (!next) return;
    setChar(next);
    setDraft(next);
    setShown(PAGE);
    setOpenId(null);
    patch((current) => noteFeihuaChar(current, next));
  }

  if (!profile.intros.feihua) {
    return (
      <section className="paper narrow">
        <p className="kicker">飞花令</p>
        <h1>找含这个字的诗</h1>
        <p>点一个字，比如「花」。下面会列出带这个字的诗，这个字会标成朱色。点开一首，可以看整首诗。</p>
        <p>这里只是查找，不答题。想做题，去诗词填空和选择题。</p>
        <button type="button" className="btn btn-primary" onClick={() => patch((current) => markIntro(current, "feihua"))}>
          我知道啦
        </button>
      </section>
    );
  }

  const visible = hits.slice(0, shown);

  return (
    <section>
      <div className="row spread">
        <h1>飞花令</h1>
        <button type="button" className="btn btn-ghost" onClick={onHome}>
          回诗园
        </button>
      </div>
      <p className="lead">点一个字，或自己写一个字。带这个字的诗会列在下面。</p>
      <label className="field">
        写一个字
        <input
          className="char-search"
          value={draft}
          placeholder="比如月"
          inputMode="text"
          autoComplete="off"
          aria-label="写一个字"
          onChange={(event) => {
            const han = firstHan(event.target.value);
            if (han) choose(han);
            else setDraft(event.target.value.slice(0, 8));
          }}
        />
      </label>
      <div className="char-scroll" role="group" aria-label="常用字">
        {menu.map((item) => (
          <button
            key={item.char}
            type="button"
            className={item.char === char ? "char-key on" : "char-key"}
            aria-pressed={item.char === char}
            onClick={() => choose(item.char)}
          >
            <strong>{item.char}</strong>
            <span>{item.count} 首</span>
          </button>
        ))}
      </div>
      {char ? (
        <>
          <p className="quiet">
            {hits.length ? `带「${char}」的诗，找到 ${hits.length} 首` : `启蒙精选里没有带「${char}」的诗，换一个字试试。`}
          </p>
          <div className="hit-list">
            {visible.map((hit) => {
              const open = openId === hit.poem.id;
              const extra = hit.lines.length - 2;
              return (
                <article key={hit.poem.id} className="hit-card">
                  <button
                    type="button"
                    className="hit-open"
                    aria-expanded={open}
                    onClick={() => setOpenId(open ? null : hit.poem.id)}
                  >
                    <strong>《{hit.poem.title}》</strong>
                    <span className="by">{authorLine(hit.poem)}</span>
                    {hit.lines.slice(0, 2).map((line, index) => (
                      <span key={`${hit.poem.id}-${index}`} className="poem-line">
                        <Highlight text={line} mark={char} />
                      </span>
                    ))}
                    {extra > 0 ? <span className="quiet">还有 {extra} 句</span> : null}
                  </button>
                  {open ? <PoemSlip poem={hit.poem} focus={hit.lines[0]} /> : null}
                </article>
              );
            })}
          </div>
          {shown < hits.length ? (
            <button type="button" className="btn btn-primary" onClick={() => setShown((count) => count + PAGE)}>
              再看一些
            </button>
          ) : null}
        </>
      ) : null}
    </section>
  );
}

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { loadCatalog, loadManifest, loadShardPoem, sliceCatalog, type CatalogRow, type CollectionInfo, type CorpusPoem } from "../logic/corpus";
import { reciteCheer } from "../logic/encourage";
import { lineCells } from "../logic/pinyin";
import { POEMS, poemById, poemInPace } from "../logic/poems";
import { PACE_LABEL } from "../types";
import { markIntro, markRecited, setPyEdit, unmarkRecited } from "../logic/profile";
import { playTone } from "../logic/sound";
import type { AnswerResult, Profile } from "../types";
import { PyTable } from "../ui/PyTable";

type Patch = (updater: (profile: Profile) => AnswerResult) => AnswerResult | null;
type Mode = "read" | "han" | "cover";

const PAGE = 18;
const MODES: { id: Mode; label: string; hint: string }[] = [
  { id: "read", label: "带拼音读", hint: "字和拼音都在，可以出声读。" },
  { id: "han", label: "只看字", hint: "先看字。点一句，拼音才出来。" },
  { id: "cover", label: "盖住背", hint: "句子盖住了。背出来再点开看。" },
];

export function Recite({ profile, patch, onHome, startId = null }: { profile: Profile; patch: Patch; onHome: () => void; startId?: string | null }) {
  const [collections, setCollections] = useState<CollectionInfo[] | null>(null);
  const [shelfNote, setShelfNote] = useState("");
  const opened = startId && profile.intros.recite ? poemById(startId) : undefined;
  const [view, setView] = useState<"shelf" | "list" | "poem">(opened ? "poem" : "shelf");
  const pacePoems = useMemo(() => POEMS.filter((poem) => poemInPace(poem, profile.pace)), [profile.pace]);
  const starterCatalog = useMemo<CatalogRow[]>(() => pacePoems.map((poem) => [poem.id, poem.title, poem.author]), [pacePoems]);
  const starter = useMemo<CollectionInfo>(() => ({
    id: "starter",
    name: `题库 · ${PACE_LABEL[profile.pace]}`,
    blurb: "填空、选择、连线、排序和飞花令都用这一档。整座诗库在下面。",
    count: pacePoems.length,
    shardSize: 0,
  }), [pacePoems.length, profile.pace]);
  const [collection, setCollection] = useState<CollectionInfo>(starter);
  const [catalog, setCatalog] = useState<CatalogRow[] | null>(null);
  const [shardSize, setShardSize] = useState(0);
  const [listLoading, setListLoading] = useState(false);
  const [listError, setListError] = useState("");
  const [query, setQuery] = useState("");
  const [applied, setApplied] = useState("");
  const [page, setPage] = useState(0);
  const [poem, setPoem] = useState<CorpusPoem | null>(opened ? { id: opened.id, title: opened.title, author: opened.author, lines: opened.lines } : null);
  const [poemLoading, setPoemLoading] = useState(false);
  const [poemError, setPoemError] = useState("");
  const [mode, setMode] = useState<Mode>("read");
  const [openLines, setOpenLines] = useState<number[]>([]);
  const [hintPy, setHintPy] = useState(false);
  const [note, setNote] = useState("");
  const [ask, setAsk] = useState<{ line: number; index: number; ch: string } | null>(null);
  const token = useRef(0);

  useEffect(() => {
    if (!startId || !profile.intros.recite) return;
    const found = poemById(startId);
    if (!found) return;
    setCollection(starter);
    setCatalog(starterCatalog);
    setShardSize(0);
    setListLoading(false);
    setView("poem");
    setPoem({ id: found.id, title: found.title, author: found.author, lines: found.lines });
    setPoemError("");
    setNote("");
    setMode("read");
  }, [startId, profile.intros.recite, starter, starterCatalog]);

  useEffect(() => {
    let live = true;
    loadManifest()
      .then((items) => {
        if (live) setCollections(items);
      })
      .catch(() => {
        if (!live) return;
        setCollections([]);
        setShelfNote("大书架还在路上。先背这一档题库也可以。");
      });
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => setApplied(query.trim()), 200);
    return () => window.clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    setPage(0);
  }, [applied, collection.id]);

  useEffect(() => {
    setOpenLines([]);
    setAsk(null);
  }, [poem?.id, mode]);

  const recitedIds = useMemo(() => new Set(profile.recited.map((item) => item.id)), [profile.recited]);
  const starterIds = useMemo(() => new Set(pacePoems.map((item) => item.id)), [pacePoems]);

  const pageData = useMemo(() => {
    if (!catalog) return { total: 0, rows: [] as { row: CatalogRow; index: number }[] };
    return sliceCatalog(catalog, applied, page, PAGE);
  }, [catalog, applied, page]);

  function openCollection(next: CollectionInfo) {
    const ticket = ++token.current;
    setCollection(next);
    setQuery("");
    setApplied("");
    setPage(0);
    setView("list");
    setListError("");
    setPoem(null);
    if (next.id === "starter") {
      setCatalog(starterCatalog);
      setShardSize(0);
      setListLoading(false);
      return;
    }
    setCatalog(null);
    setListLoading(true);
    loadCatalog(next.id)
      .then((data) => {
        if (token.current !== ticket) return;
        setCatalog(data.items);
        setShardSize(data.shardSize || next.shardSize || 200);
      })
      .catch(() => {
        if (token.current !== ticket) return;
        setListError("这层书架没搬出来，再试一次吧。");
      })
      .finally(() => {
        if (token.current === ticket) setListLoading(false);
      });
  }

  function openPoem(row: CatalogRow, index: number) {
    setView("poem");
    setPoem(null);
    setPoemError("");
    setNote("");
    setMode("read");
    setHintPy(false);
    if (collection.id === "starter") {
      const found = poemById(row[0]);
      if (!found) {
        setPoemError("这首诗走丢了。");
        return;
      }
      setPoem({ id: found.id, title: found.title, author: found.author, lines: found.lines });
      return;
    }
    const shard = Math.floor(index / (shardSize || 200));
    setPoemLoading(true);
    loadShardPoem(collection.id, shard, row[0])
      .then((found) => {
        if (!found) setPoemError("这首诗走丢了。");
        else setPoem(found);
      })
      .catch(() => setPoemError("这一页没翻开，再试一次吧。"))
      .finally(() => setPoemLoading(false));
  }

  function memorized() {
    if (!poem) return;
    const result = patch((current) => markRecited(current, { id: poem.id, title: poem.title, author: poem.author || "无名氏", collection: collection.id }));
    if (!result) return;
    const saved = result.profile.recited.some((item) => item.id === poem.id);
    if (saved) {
      setNote(reciteCheer(result.profile.name, poem.title, result.levelUp));
      playTone("ok");
    }
  }

  function forget() {
    if (!poem) return;
    const title = poem.title;
    const result = patch((current) => unmarkRecited(current, poem.id));
    if (!result) return;
    setNote(`${result.profile.name}，把《${title}》从背会里拿下来了。`);
  }

  if (!profile.intros.recite) {
    return (
      <section className="paper narrow">
        <p className="kicker">背诵</p>
        <h1>盖住，再想一想</h1>
        <p>每首诗都有拼音。拿不准的字空着，点一下从拼音表里选。觉得哪个音不对，也可以点开改掉。</p>
        <p>想背的时候，选「盖住背」。点一句，句子才露面。背不出来也没关系。</p>
        <p>点「我背会了」，这首诗会记在你的园子里。背会了也可以取消。</p>
        <button type="button" className="btn btn-primary" onClick={() => patch((current) => markIntro(current, "recite"))}>
          我知道啦
        </button>
      </section>
    );
  }

  if (view === "poem") {
    const already = poem ? profile.recited.some((item) => item.id === poem.id) : false;
    const modeHint = mode === "read"
      ? "蓝字是标好的音。空着的自己填。觉得不对，点那个音就能改。"
      : mode === "han"
        ? "先看字。点一句，拼音才出来。空着的可以填，标好的也能改。"
        : "句子盖住了。背出来再点开看。";
    return (
      <section className="recite">
        <div className="row spread">
          <div>
            <p className="kicker">{collection.name}</p>
            <h1>{poem?.title ?? "翻开一首"}</h1>
            {poem ? <p className="by">{poem.author || "无名氏"}{already ? " · 已背会" : ""}</p> : null}
          </div>
          <button type="button" className="btn btn-ghost" onClick={() => setView("list")}>返回目录</button>
        </div>
        {poemLoading ? <p className="paper">芽芽正在翻开这一页…</p> : null}
        {poemError ? <p className="paper">{poemError}</p> : null}
        {poem ? (
          <>
            <div className="mode-switch" role="group" aria-label="背诵方式">
              {MODES.map((item) => (
                <button key={item.id} type="button" className={mode === item.id ? "btn on" : "btn"} onClick={() => setMode(item.id)}>
                  {item.label}
                </button>
              ))}
              {mode === "cover" ? (
                <button type="button" className={hintPy ? "btn on" : "btn"} aria-pressed={hintPy} onClick={() => setHintPy((value) => !value)}>
                  {hintPy ? "拼音提示开" : "拼音提示关"}
                </button>
              ) : null}
            </div>
            <p className="quiet">{modeHint}</p>
            <div className="recite-board">
              {poem.lines.map((line, index) => (
                <ReciteLine
                  key={`${poem.id}-${index}`}
                  line={line}
                  mode={mode}
                  open={openLines.includes(index)}
                  hint={hintPy}
                  edits={profile.pyEdits}
                  poemId={poem.id}
                  lineIndex={index}
                  asked={ask?.line === index ? ask.index : null}
                  onAsk={(cell, ch) => setAsk({ line: index, index: cell, ch })}
                  onToggle={() => {
                    if (mode === "read") return;
                    setOpenLines((items) => (items.includes(index) ? items.filter((item) => item !== index) : [...items, index]));
                  }}
                />
              ))}
            </div>
            {ask ? (
              <PyTable
                key={`${poem.id}-${ask.line}-${ask.index}`}
                ch={ask.ch}
                onFill={(py) => {
                  patch((current) => setPyEdit(current, `${poem.id}:${ask.line}:${ask.index}`, py));
                  setAsk(null);
                  playTone("ok");
                }}
                onClear={() => {
                  patch((current) => setPyEdit(current, `${poem.id}:${ask.line}:${ask.index}`, ""));
                }}
              />
            ) : null}
            <p className="quiet note-soft">空着的是多音字、通假字，或者还没把握的读音。点任何一个音，都能从拼音表里改。改过的音会记在你的名字下。</p>
            <div className="row">
              {already ? (
                <button type="button" className="btn" onClick={forget}>取消背会</button>
              ) : (
                <button type="button" className="btn btn-primary" onClick={memorized}>我背会了</button>
              )}
              <button type="button" className="btn" onClick={() => setOpenLines([])}>再盖上</button>
              <button type="button" className="btn btn-ghost" onClick={() => setView("list")}>换一首</button>
            </div>
            {note ? <p className="bubble">{note}</p> : null}
          </>
        ) : null}
      </section>
    );
  }

  function recitedOnShelf(id: string): number {
    return profile.recited.filter((item) => {
      if (item.collection) return item.collection === id;
      return id === "starter" && starterIds.has(item.id);
    }).length;
  }

  if (view === "list") {
    const pages = Math.max(1, Math.ceil(pageData.total / PAGE));
    const recitedHere = catalog ? catalog.filter((row) => recitedIds.has(row[0])).length : 0;
    return (
      <section className="recite">
        <div className="row spread">
          <div>
            <p className="kicker">背诵</p>
            <h1>{collection.name}</h1>
            <p className="quiet">{collection.blurb}</p>
          </div>
          <button type="button" className="btn btn-ghost" onClick={() => { setCatalog(null); setView("shelf"); }}>返回书架</button>
        </div>
        <input
          className="search"
          value={query}
          placeholder="搜诗名或作者"
          aria-label="搜诗名或作者"
          onChange={(event) => setQuery(event.target.value)}
        />
        {listLoading ? <p className="paper">芽芽正在搬书架…</p> : null}
        {listError ? (
          <p className="paper">
            {listError}
            <button type="button" className="btn" onClick={() => openCollection(collection)}>再试一次</button>
          </p>
        ) : null}
        {catalog && !listLoading ? (
          <p className="quiet">共{catalog.length}首/已背诵{recitedHere}首{applied ? `，找到 ${pageData.total} 首` : ""}</p>
        ) : null}
        <div className="poem-list">
          {pageData.rows.map(({ row, index }) => (
            <button key={row[0]} type="button" className="poem-item" onClick={() => openPoem(row, index)}>
              <span>《{row[1]}》</span>
              <small>{row[2] || "无名氏"}</small>
              {recitedIds.has(row[0]) ? <i className="recited-mark" aria-label="已背诵">诵</i> : null}
            </button>
          ))}
        </div>
        {catalog && !listLoading && pageData.total === 0 ? <p className="paper">没有找到。换个字试试。</p> : null}
        {pageData.total > PAGE ? (
          <div className="pager">
            <button type="button" className="btn" disabled={page <= 0} onClick={() => setPage((value) => Math.max(0, value - 1))}>上一页</button>
            <span>第 {page + 1} / {pages} 页</span>
            <button type="button" className="btn" disabled={page + 1 >= pages} onClick={() => setPage((value) => value + 1)}>下一页</button>
          </div>
        ) : null}
      </section>
    );
  }

  const shelf = [starter, ...(collections ?? [])];
  return (
    <section className="recite">
      <div className="row spread">
        <div>
          <p className="kicker">背诵</p>
          <h1>选一层书架</h1>
          <p className="lead">已经背会 {profile.recited.length} 首。每首诗都有拼音，空着的自己填，不对的可以改。</p>
        </div>
        <button type="button" className="btn btn-ghost" onClick={onHome}>回诗园</button>
      </div>
      {shelfNote ? <p className="paper">{shelfNote}</p> : null}
      {collections === null ? <p className="quiet">大书架正在搬过来…</p> : null}
      <div className="shelf-grid">
        {shelf.map((item) => (
          <button key={item.id} type="button" className="shelf-card" onClick={() => openCollection(item)}>
            <span className="kicker">{item.count}首/已背诵{recitedOnShelf(item.id)}首</span>
            <strong>{item.name}</strong>
            <p>{item.blurb}</p>
          </button>
        ))}
      </div>
    </section>
  );
}

function ReciteLine({
  line,
  mode,
  open,
  hint,
  edits,
  poemId,
  lineIndex,
  asked,
  onAsk,
  onToggle,
}: {
  line: string;
  mode: Mode;
  open: boolean;
  hint: boolean;
  edits: Record<string, string>;
  poemId: string;
  lineIndex: number;
  asked: number | null;
  onAsk: (index: number, ch: string) => void;
  onToggle: () => void;
}) {
  const cells = useMemo(() => lineCells(line, true), [line]);
  const showHan = mode === "read" || mode === "han" || open;
  const showPy = mode === "read" || (mode === "han" && open) || (mode === "cover" && (open || hint));
  if (mode === "cover" && !open && !hint) {
    return (
      <button type="button" className="recite-line covered" onClick={onToggle}>
        点一下，看这句
      </button>
    );
  }
  const canEdit = showPy && cells.some((cell) => cell.han);
  const groups: { cell: (typeof cells)[number]; index: number }[][] = [];
  let bucket: { cell: (typeof cells)[number]; index: number }[] = [];
  cells.forEach((cell, index) => {
    bucket.push({ cell, index });
    if (!cell.han) {
      groups.push(bucket);
      bucket = [];
    }
  });
  if (bucket.length) groups.push(bucket);
  const body = groups.map((group) => {
    const han = group.filter((item) => item.cell.han).length || 1;
    const key = group[0].index;
    return (
      <span key={key} className={han > 8 ? "phrase long" : "phrase"} style={{ "--han": han } as CSSProperties}>
        {group.map(({ cell, index }) => {
          const mine = edits[`${poemId}:${lineIndex}:${index}`];
          const py = mine || (cell.open ? "" : cell.py);
          const kind = mine ? "mine" : cell.open || !py ? "gap" : "";
          return (
            <span key={index} className={cell.han ? "cell" : "cell punct"}>
              {showPy && cell.han ? (
                <button
                  type="button"
                  className={asked === index ? `py ask on ${kind}` : `py ask ${kind}`}
                  aria-label={mine ? `${cell.ch}，你改成了 ${mine}，点一下可以再改` : py ? `${cell.ch}，现在是 ${py}，点一下可以改` : `给「${cell.ch}」填拼音`}
                  onClick={(event) => {
                    event.stopPropagation();
                    onAsk(index, cell.ch);
                  }}
                >
                  {py || "·"}
                </button>
              ) : null}
              {showPy && !cell.han ? <i className="py">{"\u00a0"}</i> : null}
              <span className="hz">{showHan ? cell.ch : cell.han ? "" : cell.ch}</span>
            </span>
          );
        })}
      </span>
    );
  });
  if (!canEdit) {
    return (
      <button type="button" className={open ? "recite-line open" : "recite-line"} onClick={onToggle} aria-label={showHan ? line : "点开这句诗"}>
        {body}
      </button>
    );
  }
  return (
    <div className={open ? "recite-line open" : "recite-line"} onClick={mode === "read" ? undefined : onToggle}>
      {body}
    </div>
  );
}

import { useState } from "react";
import { AVATARS, AvatarFace, Mascot } from "../ui/art";
import { cleanName, createProfile } from "../logic/profile";
import type { AvatarId, Profile } from "../types";

const RANDOM_NAMES = ["清禾", "晚风", "南枝", "听雨", "拾光", "知秋", "望舒", "疏影", "青梧", "怀瑾", "临川", "书白", "半夏", "澄明", "栖迟", "念初", "照夜", "归鸿", "汀兰", "砚秋"];

export function Welcome({
  onCreate,
  onBack,
}: {
  onCreate: (profile: Profile) => void;
  onBack?: () => void;
}) {
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState<AvatarId>("ya");
  const cleaned = cleanName(name);

  function rollName() {
    const pool = RANDOM_NAMES.filter((item) => item !== name);
    setName(pool[Math.floor(Math.random() * pool.length)] ?? RANDOM_NAMES[0]);
  }
  return (
    <section className="welcome">
      <Mascot mood="happy" />
      <div className="welcome-card">
        <p className="kicker">读诗，做题，背下来</p>
        <h1>诗芽园</h1>
        <p className="lead">飞花令用来查带某个字的诗。填空、选择、连线和排序用来做题。每天首页有一首诗，可以直接去背。</p>
        <div className="name-row">
          <label className="field" htmlFor="poet-name">取个名字</label>
          <button type="button" className="btn btn-ghost" onClick={rollName}>随机一个</button>
        </div>
        <input
          id="poet-name"
          className="name-input"
          maxLength={8}
          value={name}
          placeholder="比如清禾"
          onChange={(event) => setName(event.target.value)}
        />
        <p className="field-label">选一个头像</p>
        <div className="avatars">
          {AVATARS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={item.id === avatar ? "avatar on" : "avatar"}
              onClick={() => setAvatar(item.id)}
              aria-pressed={item.id === avatar}
            >
              <AvatarFace id={item.id} />
              <span>{item.name}</span>
            </button>
          ))}
        </div>
        <div className="row">
          {onBack ? (
            <button type="button" className="btn btn-ghost" onClick={onBack}>
              返回
            </button>
          ) : null}
          <button
            type="button"
            className="btn btn-primary"
            disabled={!cleaned}
            onClick={() => onCreate(createProfile(cleaned, avatar))}
          >
            走进诗园
          </button>
        </div>
      </div>
    </section>
  );
}

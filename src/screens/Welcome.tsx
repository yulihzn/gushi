import { useState } from "react";
import { AVATARS, AvatarFace, Mascot } from "../ui/art";
import { cleanName, createProfile } from "../logic/profile";
import type { AvatarId, Profile } from "../types";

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
  return (
    <section className="welcome">
      <Mascot mood="happy" />
      <div className="welcome-card">
        <p className="kicker">小学生的古诗本</p>
        <h1>诗芽园</h1>
        <p className="lead">飞花令用来查带某个字的诗。填空、选择、连线和排序用来做题。每天首页有一首诗，可以直接去背。</p>
        <label className="field">
          写下你的名字
          <input
            className="name-input"
            maxLength={8}
            value={name}
            placeholder="比如小米"
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <p className="field-label">选一个小伙伴</p>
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

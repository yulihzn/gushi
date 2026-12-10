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
        <p className="kicker">小朋友的诗园</p>
        <h1>诗芽园</h1>
        <p className="lead">和芽芽一起读古诗。飞花令、填空、选择题，答对了就盖一枚小红章。</p>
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

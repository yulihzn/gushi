import { useState } from "react";
import { levelState } from "../logic/profile";
import type { Profile } from "../types";
import { AvatarFace } from "../ui/art";

export function Profiles({
  profiles,
  activeId,
  onOpen,
  onCreate,
  onDelete,
  onBack,
}: {
  profiles: Profile[];
  activeId: string | null;
  onOpen: (id: string) => void;
  onCreate: () => void;
  onDelete: (id: string) => void;
  onBack: () => void;
}) {
  const [pending, setPending] = useState<string | null>(null);
  const pendingProfile = profiles.find((item) => item.id === pending);
  return (
    <section>
      <div className="row spread">
        <h1>小朋友的存档</h1>
        {activeId ? <button type="button" className="btn btn-ghost" onClick={onBack}>返回</button> : null}
      </div>
      <div className="profile-list">
        {profiles.map((profile) => {
          const level = levelState(profile.xp);
          return (
            <article key={profile.id} className={profile.id === activeId ? "profile-card on" : "profile-card"}>
              <AvatarFace id={profile.avatar} />
              <div>
                <h2>{profile.name}</h2>
                <p>{level.name} · 星星 {profile.stars} · 印章 {profile.achievements.length}</p>
              </div>
              <button type="button" className="btn btn-primary" onClick={() => onOpen(profile.id)}>
                {profile.id === activeId ? "继续玩" : "打开"}
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => setPending(profile.id)}>
                收起来
              </button>
            </article>
          );
        })}
      </div>
      <button type="button" className="btn btn-primary" onClick={onCreate}>新的小朋友</button>
      {pendingProfile ? (
        <div className="modal-back">
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="pack-title">
            <h2 id="pack-title">把{pendingProfile.name}的诗园收起来？</h2>
            <p>星星和印章会一起收好，这个存档就找不回来了。</p>
            <div className="row">
              <button type="button" className="btn btn-ghost" onClick={() => setPending(null)}>再想想</button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  onDelete(pendingProfile.id);
                  setPending(null);
                }}
              >
                收起来
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

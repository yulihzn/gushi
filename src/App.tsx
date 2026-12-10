import { useRef, useState } from "react";
import { Blank } from "./screens/Blank";
import { Feihua } from "./screens/Feihua";
import { Garden } from "./screens/Garden";
import { Home } from "./screens/Home";
import { Profiles } from "./screens/Profiles";
import { Quiz } from "./screens/Quiz";
import { Recite } from "./screens/Recite";
import { Welcome } from "./screens/Welcome";
import type { AnswerResult, GameId, Profile, SaveFile } from "./types";
import { loadSave, refreshDay, writeSave } from "./logic/profile";
import { playTone, setSoundEnabled, soundEnabled } from "./logic/sound";
import { AvatarFace, Landscape, Mascot } from "./ui/art";

type Screen = "welcome" | "home" | "feihua" | "blank" | "quiz" | "recite" | "garden" | "profiles";

export function App() {
  const [save, setSave] = useState<SaveFile>(() => {
    const loaded = loadSave();
    if (!loaded.activeId) return loaded;
    const profiles = loaded.profiles.map((profile) => (profile.id === loaded.activeId ? refreshDay(profile) : profile));
    const next = { ...loaded, profiles };
    writeSave(next);
    return next;
  });
  const active = save.profiles.find((profile) => profile.id === save.activeId) ?? null;
  const ref = useRef<Profile | null>(active);
  ref.current = active;
  const [screen, setScreen] = useState<Screen>(active ? "home" : "welcome");
  const [queue, setQueue] = useState<AnswerResult["unlocked"]>([]);
  const [sound, setSound] = useState(soundEnabled);

  function persist(next: SaveFile, current: Profile | null) {
    ref.current = current;
    writeSave(next);
    setSave(next);
  }

  function patch(updater: (profile: Profile) => AnswerResult): AnswerResult | null {
    const current = ref.current;
    if (!current) return null;
    const result = updater(current);
    ref.current = result.profile;
    setSave((prev) => {
      const profiles = prev.profiles.some((profile) => profile.id === result.profile.id)
        ? prev.profiles.map((profile) => (profile.id === result.profile.id ? result.profile : profile))
        : [...prev.profiles, result.profile];
      const next = { activeId: result.profile.id, profiles };
      writeSave(next);
      return next;
    });
    if (result.unlocked.length) {
      setQueue((items) => [...items, ...result.unlocked]);
      playTone("seal");
    }
    return result;
  }

  function adopt(profile: Profile) {
    const profiles = [...save.profiles, profile];
    persist({ activeId: profile.id, profiles }, profile);
    setScreen("home");
  }

  function openProfile(id: string) {
    const profiles = save.profiles.map((profile) => (profile.id === id ? refreshDay(profile) : profile));
    const current = profiles.find((profile) => profile.id === id) ?? null;
    persist({ activeId: id, profiles }, current);
    setScreen("home");
  }

  function removeProfile(id: string) {
    const profiles = save.profiles.filter((profile) => profile.id !== id);
    const activeId = save.activeId === id ? (profiles[0]?.id ?? null) : save.activeId;
    const current = profiles.find((profile) => profile.id === activeId) ?? null;
    persist({ activeId, profiles }, current);
    if (!activeId) setScreen("welcome");
  }

  const seal = queue[0];

  return (
    <div className="sky">
      <div className="petals" aria-hidden="true">
        <i /><i /><i /><i /><i />
      </div>
      <header className="topbar">
        <button type="button" className="brand" onClick={() => active && setScreen("home")}>
          <span className="brand-mark">芽</span>
          诗芽园
        </button>
        {active ? (
          <button type="button" className="who" onClick={() => setScreen("profiles")}>
            <AvatarFace id={active.avatar} />
            <span>{active.name}</span>
          </button>
        ) : <span />}
        <div className="row">
          {active ? <span className="star-pill">★ {active.stars}</span> : null}
          <button
            type="button"
            className="icon-btn"
            aria-pressed={sound}
            onClick={() => {
              const next = !sound;
              setSound(next);
              setSoundEnabled(next);
              if (next) playTone("ok");
            }}
          >
            {sound ? "声音开" : "声音关"}
          </button>
        </div>
      </header>
      <main className="stage">
        {screen === "welcome" ? (
          <Welcome onCreate={adopt} onBack={save.profiles.length ? () => setScreen(active ? "home" : "profiles") : undefined} />
        ) : null}
        {screen === "home" && active ? (
          <Home
            profile={active}
            patch={patch}
            onPlay={(game: GameId) => setScreen(game)}
            onGarden={() => setScreen("garden")}
            onProfiles={() => setScreen("profiles")}
          />
        ) : null}
        {screen === "feihua" && active ? <Feihua profile={active} patch={patch} onHome={() => setScreen("home")} /> : null}
        {screen === "blank" && active ? <Blank profile={active} patch={patch} onHome={() => setScreen("home")} /> : null}
        {screen === "quiz" && active ? <Quiz profile={active} patch={patch} onHome={() => setScreen("home")} /> : null}
        {screen === "recite" && active ? <Recite profile={active} patch={patch} onHome={() => setScreen("home")} /> : null}
        {screen === "garden" && active ? <Garden profile={active} onHome={() => setScreen("home")} /> : null}
        {screen === "profiles" ? (
          <Profiles
            profiles={save.profiles}
            activeId={save.activeId}
            onOpen={openProfile}
            onCreate={() => setScreen("welcome")}
            onDelete={removeProfile}
            onBack={() => setScreen(active ? "home" : "welcome")}
          />
        ) : null}
      </main>
      <footer className="foot">
        诗词来自开源诗库 chinese-poetry，已换成简体。游戏用启蒙精选，背诵可以打开整座诗库。每首诗都有拼音，拿不准的留空，标好的也能改。
      </footer>
      <Landscape />
      {seal ? (
        <div className="modal-back">
          <div className="modal" role="dialog" aria-modal="true" aria-labelledby="seal-title">
            <Mascot mood="cheer" />
            <div className="seal stamp-in"><span>{seal.stamp}</span></div>
            <h2 id="seal-title">{active ? `${active.name}，新印章来啦` : "新印章来啦"}</h2>
            <p className="seal-name">{seal.name}</p>
            <p>{seal.desc}</p>
            <button type="button" className="btn btn-primary" onClick={() => setQueue((items) => items.slice(1))}>
              收下印章
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

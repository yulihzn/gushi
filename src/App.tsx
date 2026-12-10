import { useEffect, useRef, useState } from "react";
import { Blank } from "./screens/Blank";
import { Feihua } from "./screens/Feihua";
import { Garden } from "./screens/Garden";
import { Home } from "./screens/Home";
import { Match } from "./screens/Match";
import { Order } from "./screens/Order";
import { Profiles } from "./screens/Profiles";
import { Quiz } from "./screens/Quiz";
import { Recite } from "./screens/Recite";
import { Paper } from "./screens/Paper";
import { Welcome } from "./screens/Welcome";
import { PACE_LABEL, type AnswerResult, type GameId, type Pace, type Profile, type SaveFile } from "./types";
import { loadSave, refreshDay, setPace, writeSave } from "./logic/profile";
import { playTone, setSoundEnabled, soundEnabled } from "./logic/sound";
import { AvatarFace, Landscape } from "./ui/art";
import { SealMark } from "./ui/bits";
import { Cheer } from "./ui/cheer";

type Screen = "welcome" | "home" | "feihua" | "blank" | "quiz" | "match" | "order" | "paper" | "recite" | "garden" | "profiles";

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
  const [reciteId, setReciteId] = useState<string | null>(null);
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

  function changePace(id: string, pace: Pace) {
    const profiles = save.profiles.map((profile) => (profile.id === id ? setPace(profile, pace).profile : profile));
    const current = profiles.find((profile) => profile.id === save.activeId) ?? null;
    persist({ activeId: save.activeId, profiles }, current);
  }

  function removeProfile(id: string) {
    const profiles = save.profiles.filter((profile) => profile.id !== id);
    const activeId = save.activeId === id ? (profiles[0]?.id ?? null) : save.activeId;
    const current = profiles.find((profile) => profile.id === activeId) ?? null;
    persist({ activeId, profiles }, current);
    if (!activeId) setScreen("welcome");
  }

  const seal = queue[0];

  useEffect(() => {
    if (!seal) return;
    const timer = window.setTimeout(() => setQueue((items) => items.slice(1)), 3000);
    return () => window.clearTimeout(timer);
  }, [seal]);

  return (
    <div className="sky">
      <header className="topbar">
        <button type="button" className="brand" onClick={() => active && setScreen("home")}>
          <span className="brand-mark">芽</span>
          诗芽园
        </button>
        {active ? (
          <button type="button" className="who" onClick={() => setScreen("profiles")}>
            <AvatarFace id={active.avatar} />
            <span className="who-copy">
              <span>{active.name}</span>
              <small>{PACE_LABEL[active.pace]}</small>
            </span>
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
            onPlay={(game: GameId) => {
              setReciteId(null);
              setScreen(game);
            }}
            onRecite={(poemId) => {
              setReciteId(poemId);
              setScreen("recite");
            }}
            onPaper={() => setScreen("paper")}
            onGarden={() => setScreen("garden")}
            onProfiles={() => setScreen("profiles")}
          />
        ) : null}
        {screen === "feihua" && active ? <Feihua profile={active} patch={patch} onHome={() => setScreen("home")} /> : null}
        {screen === "blank" && active ? <Blank profile={active} patch={patch} onHome={() => setScreen("home")} /> : null}
        {screen === "quiz" && active ? <Quiz profile={active} patch={patch} onHome={() => setScreen("home")} /> : null}
        {screen === "match" && active ? <Match profile={active} patch={patch} onHome={() => setScreen("home")} /> : null}
        {screen === "order" && active ? <Order profile={active} patch={patch} onHome={() => setScreen("home")} /> : null}
        {screen === "paper" && active ? <Paper profile={active} patch={patch} onHome={() => setScreen("home")} /> : null}
        {screen === "recite" && active ? <Recite profile={active} patch={patch} onHome={() => setScreen("home")} startId={reciteId} /> : null}
        {screen === "garden" && active ? <Garden profile={active} patch={patch} onHome={() => setScreen("home")} /> : null}
        {screen === "profiles" ? (
          <Profiles
            profiles={save.profiles}
            activeId={save.activeId}
            onOpen={openProfile}
            onCreate={() => setScreen("welcome")}
            onDelete={removeProfile}
            onPace={changePace}
            onBack={() => setScreen(active ? "home" : "welcome")}
          />
        ) : null}
      </main>
      <Landscape />
      <Cheer />
      {seal ? (
        <button type="button" className="seal-toast" onClick={() => setQueue((items) => items.slice(1))}>
          <SealMark stamp={seal.stamp} />
          <span className="seal-toast-copy">
            <strong>{seal.name}</strong>
            <small>{active ? `${active.name}，${seal.desc}` : seal.desc}</small>
          </span>
        </button>
      ) : null}
    </div>
  );
}

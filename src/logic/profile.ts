import { ACHIEVEMENTS, freshAchievements, grantEarned, type Achievement } from "./achievements";
import type { AnswerResult, AvatarId, GameId, Poem, Profile, SaveFile } from "../types";

const KEY = "shiyayuan.v1";

export const LEVELS = [
  { xp: 0, name: "诗芽" },
  { xp: 20, name: "小书童" },
  { xp: 60, name: "吟诗童" },
  { xp: 140, name: "小诗人" },
  { xp: 260, name: "飞花使者" },
  { xp: 420, name: "翰林小才子" },
  { xp: 640, name: "诗坛小状元" },
  { xp: 900, name: "诗芽园园长" },
];

export function todayKey(date = new Date()): string {
  const month = `${date.getMonth() + 1}`.padStart(2, "0");
  const day = `${date.getDate()}`.padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function shiftDay(day: string, delta: number): string {
  const [year, month, date] = day.split("-").map(Number);
  const next = new Date(year, month - 1, date);
  next.setDate(next.getDate() + delta);
  return todayKey(next);
}

export function levelState(xp: number): { name: string; next: string | null; ratio: number; remain: number } {
  let index = 0;
  for (let i = 0; i < LEVELS.length; i += 1) {
    if (xp >= LEVELS[i].xp) index = i;
  }
  const current = LEVELS[index];
  const upcoming = LEVELS[index + 1];
  if (!upcoming) return { name: current.name, next: null, ratio: 1, remain: 0 };
  const span = upcoming.xp - current.xp;
  return {
    name: current.name,
    next: upcoming.name,
    ratio: Math.min(1, (xp - current.xp) / span),
    remain: upcoming.xp - xp,
  };
}

export function cleanName(input: string): string {
  return input.trim().replace(/\s+/g, "").slice(0, 8);
}

export function createProfile(name: string, avatar: AvatarId): Profile {
  const today = todayKey();
  return {
    id: crypto.randomUUID(),
    name,
    avatar,
    createdAt: Date.now(),
    xp: 0,
    stars: 0,
    streak: 0,
    bestStreak: 0,
    dayStreak: 0,
    lastPlayDate: "",
    dailyDate: today,
    dailyCount: 0,
    pace: "sprout",
    feihuaCorrect: 0,
    feihuaBestChain: 0,
    feihuaChars: [],
    blankCorrect: 0,
    quizCorrect: 0,
    perfectFeihua: false,
    authorCorrect: {},
    collectionCorrect: {},
    learned: {},
    achievements: [],
    intros: { feihua: false, blank: false, quiz: false, recite: false },
    recited: [],
    pyEdits: {},
  };
}

const AVATARS: AvatarId[] = ["ya", "he", "yu", "tu", "deng", "tao"];

function num(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

export function normalizeProfile(raw: Partial<Profile> | null | undefined): Profile | null {
  if (!raw || typeof raw.id !== "string" || typeof raw.name !== "string") return null;
  const avatar = AVATARS.includes(raw.avatar as AvatarId) ? (raw.avatar as AvatarId) : "ya";
  const recited = Array.isArray(raw.recited)
    ? raw.recited.flatMap((item) => {
        if (!item || typeof item.id !== "string" || typeof item.title !== "string") return [];
        return [{
          id: item.id,
          title: item.title.slice(0, 40),
          author: typeof item.author === "string" && item.author ? item.author : "无名氏",
          at: typeof item.at === "number" ? item.at : 0,
        }];
      })
    : [];
  const learned = raw.learned && typeof raw.learned === "object" ? raw.learned : {};
  const profile: Profile = {
    id: raw.id,
    name: raw.name.slice(0, 8),
    avatar,
    createdAt: num(raw.createdAt),
    xp: num(raw.xp),
    stars: num(raw.stars),
    streak: num(raw.streak),
    bestStreak: num(raw.bestStreak),
    dayStreak: num(raw.dayStreak),
    lastPlayDate: typeof raw.lastPlayDate === "string" ? raw.lastPlayDate : "",
    dailyDate: typeof raw.dailyDate === "string" ? raw.dailyDate : todayKey(),
    dailyCount: num(raw.dailyCount),
    pace: raw.pace === "grow" ? "grow" : "sprout",
    feihuaCorrect: num(raw.feihuaCorrect),
    feihuaBestChain: num(raw.feihuaBestChain),
    feihuaChars: Array.isArray(raw.feihuaChars) ? raw.feihuaChars.filter((item) => typeof item === "string") : [],
    blankCorrect: num(raw.blankCorrect),
    quizCorrect: num(raw.quizCorrect),
    perfectFeihua: Boolean(raw.perfectFeihua),
    authorCorrect: raw.authorCorrect && typeof raw.authorCorrect === "object" ? raw.authorCorrect : {},
    collectionCorrect: raw.collectionCorrect && typeof raw.collectionCorrect === "object" ? raw.collectionCorrect : {},
    learned,
    achievements: Array.isArray(raw.achievements) ? raw.achievements.filter((item) => typeof item === "string") : [],
    intros: {
      feihua: Boolean(raw.intros?.feihua),
      blank: Boolean(raw.intros?.blank),
      quiz: Boolean(raw.intros?.quiz),
      recite: Boolean(raw.intros?.recite),
    },
    recited,
    pyEdits: cleanEdits(raw.pyEdits),
  };
  profile.achievements = grantEarned(profile);
  return profile;
}

function cleanEdits(raw: unknown): Record<string, string> {
  if (!raw || typeof raw !== "object") return {};
  const edits: Record<string, string> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === "string" && value.length > 0 && value.length <= 16) edits[key] = value;
  }
  return edits;
}

export function loadSave(): SaveFile {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { activeId: null, profiles: [] };
    const parsed = JSON.parse(raw) as SaveFile;
    if (!parsed || !Array.isArray(parsed.profiles)) return { activeId: null, profiles: [] };
    const profiles = parsed.profiles.map((profile) => normalizeProfile(profile)).filter((profile): profile is Profile => Boolean(profile));
    const activeId = profiles.some((profile) => profile.id === parsed.activeId) ? parsed.activeId : null;
    return { activeId, profiles };
  } catch {
    return { activeId: null, profiles: [] };
  }
}

export function writeSave(save: SaveFile): void {
  localStorage.setItem(KEY, JSON.stringify(save));
}

export function refreshDay(profile: Profile): Profile {
  const today = todayKey();
  let next = profile;
  if (next.dailyDate !== today) next = { ...next, dailyDate: today, dailyCount: 0 };
  if (next.lastPlayDate && next.lastPlayDate !== today && next.lastPlayDate !== shiftDay(today, -1)) {
    next = { ...next, dayStreak: 0 };
  }
  return next;
}

function clone(profile: Profile): Profile {
  return {
    ...profile,
    feihuaChars: [...profile.feihuaChars],
    authorCorrect: { ...profile.authorCorrect },
    collectionCorrect: { ...profile.collectionCorrect },
    learned: { ...profile.learned },
    achievements: [...profile.achievements],
    intros: { ...profile.intros },
    recited: profile.recited.map((item) => ({ ...item })),
    pyEdits: { ...profile.pyEdits },
  };
}

function finish(before: Profile, next: Profile, lostStreak: number, levelUp: string | null): AnswerResult {
  const unlocked = freshAchievements(before, next);
  if (unlocked.length) next.achievements.push(...unlocked.map((item) => item.id));
  return { profile: next, unlocked, lostStreak, levelUp };
}

export function just(profile: Profile): AnswerResult {
  return { profile, unlocked: [], lostStreak: 0, levelUp: null };
}

function rollDay(next: Profile, today: string): void {
  if (next.lastPlayDate === today) return;
  if (next.lastPlayDate && next.lastPlayDate === shiftDay(today, -1)) next.dayStreak += 1;
  else next.dayStreak = 1;
  next.lastPlayDate = today;
  if (next.dailyDate !== today) {
    next.dailyDate = today;
    next.dailyCount = 0;
  }
}

export function applyAnswer(profile: Profile, input: { correct: boolean; poem: Poem; mode: GameId }): AnswerResult {
  const beforeLevel = levelState(profile.xp).name;
  const next = clone(profile);
  const today = todayKey();
  rollDay(next, today);
  let lostStreak = 0;
  const learned = next.learned[input.poem.id] ?? { correct: 0, wrong: 0 };
  if (input.correct) {
    next.streak += 1;
    next.bestStreak = Math.max(next.bestStreak, next.streak);
    next.stars += 1;
    next.dailyCount += 1;
    next.xp += 10 + Math.min(next.streak, 6);
    if (input.mode === "feihua") next.feihuaCorrect += 1;
    if (input.mode === "blank") next.blankCorrect += 1;
    if (input.mode === "quiz") next.quizCorrect += 1;
    next.authorCorrect[input.poem.author] = (next.authorCorrect[input.poem.author] ?? 0) + 1;
    next.collectionCorrect[input.poem.collection] = (next.collectionCorrect[input.poem.collection] ?? 0) + 1;
    next.learned[input.poem.id] = { correct: learned.correct + 1, wrong: learned.wrong };
  } else {
    lostStreak = next.streak;
    next.streak = 0;
    next.learned[input.poem.id] = { correct: learned.correct, wrong: learned.wrong + 1 };
  }
  const levelUpName = levelState(next.xp).name;
  return finish(profile, next, lostStreak, levelUpName === beforeLevel ? null : levelUpName);
}

export function noteFeihuaChar(profile: Profile, char: string): AnswerResult {
  if (profile.feihuaChars.includes(char)) return just(profile);
  const next = clone(profile);
  next.feihuaChars.push(char);
  return finish(profile, next, 0, null);
}

export function finishFeihuaRound(profile: Profile, input: { chain: number; peaches: number }): AnswerResult {
  const next = clone(profile);
  next.feihuaBestChain = Math.max(next.feihuaBestChain, input.chain);
  if (input.chain >= 6 && input.peaches >= 3) next.perfectFeihua = true;
  return finish(profile, next, 0, null);
}

export function markRecited(profile: Profile, poem: { id: string; title: string; author: string }): AnswerResult {
  const today = todayKey();
  const already = profile.recited.some((item) => item.id === poem.id);
  if (already && profile.lastPlayDate === today) return just(profile);
  const beforeLevel = levelState(profile.xp).name;
  const next = clone(profile);
  rollDay(next, today);
  if (!already) {
    next.recited.push({
      id: poem.id,
      title: poem.title.slice(0, 40),
      author: poem.author || "无名氏",
      at: Date.now(),
    });
    next.xp += 15;
  }
  const levelUpName = levelState(next.xp).name;
  return finish(profile, next, 0, levelUpName === beforeLevel ? null : levelUpName);
}

export function setPyEdit(profile: Profile, key: string, py: string): AnswerResult {
  const next = clone(profile);
  if (!py) delete next.pyEdits[key];
  else next.pyEdits[key] = py.slice(0, 16);
  return just(next);
}

export function markIntro(profile: Profile, mode: GameId): AnswerResult {
  const next = clone(profile);
  next.intros[mode] = true;
  return just(next);
}

export function setPace(profile: Profile, pace: Profile["pace"]): AnswerResult {
  return just({ ...profile, pace });
}

export const ACHIEVEMENT_COUNT = ACHIEVEMENTS.length;

export type { Achievement };

export type Pace = "base" | "mid" | "high";

export const PACE_LABEL: Record<Pace, string> = {
  base: "初",
  mid: "中",
  high: "高",
};

export const PACE_RANK: Record<Pace, number> = {
  base: 0,
  mid: 1,
  high: 2,
};
export type AvatarId = "ya" | "he" | "yu" | "tu" | "deng" | "tao";
export type GameId = "feihua" | "blank" | "quiz" | "recite" | "match" | "order";
export type TaskMode = "blank" | "quiz" | "match" | "order";
export type DayTask = { done: number; right: number };

export type RecitedItem = {
  id: string;
  title: string;
  author: string;
  at: number;
  collection?: string;
};

export type PaperGrade = "A+" | "A" | "A-" | "B+" | "B" | "B-" | "C+" | "C" | "C-" | "D+" | "D" | "D-";

export type PaperRecord = {
  at: number;
  seconds: number;
  right: number;
  wrong: number;
  total: number;
  grade: PaperGrade;
};

export type Poem = {
  id: string;
  title: string;
  author: string;
  dynasty: string;
  collection: "tang" | "qianjia" | "ci" | "shijing" | "chuci" | "caocao";
  kind: string;
  lines: string[];
  textbook: boolean;
};

export type Profile = {
  id: string;
  name: string;
  avatar: AvatarId;
  createdAt: number;
  xp: number;
  stars: number;
  streak: number;
  bestStreak: number;
  dayStreak: number;
  lastPlayDate: string;
  dailyDate: string;
  dailyCount: number;
  pace: Pace;
  feihuaCorrect: number;
  feihuaBestChain: number;
  feihuaChars: string[];
  blankCorrect: number;
  quizCorrect: number;
  matchCorrect: number;
  orderCorrect: number;
  dayTasks: Record<TaskMode, DayTask>;
  perfectFeihua: boolean;
  authorCorrect: Record<string, number>;
  collectionCorrect: Record<string, number>;
  learned: Record<string, { correct: number; wrong: number }>;
  achievements: string[];
  intros: Record<GameId, boolean>;
  recited: RecitedItem[];
  papers: PaperRecord[];
  pyEdits: Record<string, string>;
};

export type SaveFile = {
  activeId: string | null;
  profiles: Profile[];
};

export type AnswerResult = {
  profile: Profile;
  unlocked: { id: string; name: string; stamp: string; desc: string }[];
  lostStreak: number;
  levelUp: string | null;
};

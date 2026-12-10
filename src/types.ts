export type Pace = "sprout" | "grow";
export type AvatarId = "ya" | "he" | "yu" | "tu" | "deng" | "tao";
export type GameId = "feihua" | "blank" | "quiz" | "recite";

export type RecitedItem = {
  id: string;
  title: string;
  author: string;
  at: number;
};

export type Poem = {
  id: string;
  title: string;
  author: string;
  dynasty: string;
  collection: "tang" | "qianjia" | "ci";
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
  perfectFeihua: boolean;
  authorCorrect: Record<string, number>;
  collectionCorrect: Record<string, number>;
  learned: Record<string, { correct: number; wrong: number }>;
  achievements: string[];
  intros: Record<GameId, boolean>;
  recited: RecitedItem[];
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

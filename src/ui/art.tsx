import type { AvatarId } from "../types";

export const AVATARS: { id: AvatarId; name: string }[] = [
  { id: "ya", name: "芽芽" },
  { id: "he", name: "小鹤" },
  { id: "yu", name: "锦鲤" },
  { id: "tu", name: "玉兔" },
  { id: "deng", name: "灯笼" },
  { id: "tao", name: "桃子" },
];

export function AvatarFace({ id }: { id: AvatarId }) {
  if (id === "he") {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <ellipse cx="32" cy="40" rx="16" ry="12" fill="#fffdf8" stroke="#243044" strokeWidth="2" />
        <path d="M18 36c-8-2-12-10-8-14 6 2 10 8 8 14zM46 36c8-2 12-10 8-14-6 2-10 8-8 14z" fill="#fffdf8" stroke="#243044" strokeWidth="2" />
        <circle cx="26" cy="40" r="2" fill="#243044" />
        <circle cx="38" cy="40" r="2" fill="#243044" />
        <path d="M28 46h8" stroke="#e25b4a" strokeWidth="2" strokeLinecap="round" />
        <path d="M32 28v8" stroke="#f0b429" strokeWidth="2" />
      </svg>
    );
  }
  if (id === "yu") {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <ellipse cx="30" cy="34" rx="16" ry="10" fill="#e25b4a" stroke="#243044" strokeWidth="2" />
        <path d="M46 34l12-8v16z" fill="#f0b429" stroke="#243044" strokeWidth="2" />
        <circle cx="22" cy="32" r="2" fill="#243044" />
        <path d="M14 28c6-8 14-6 16 0" fill="none" stroke="#243044" strokeWidth="2" />
      </svg>
    );
  }
  if (id === "tu") {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <ellipse cx="22" cy="20" rx="6" ry="12" fill="#fffdf8" stroke="#243044" strokeWidth="2" />
        <ellipse cx="42" cy="20" rx="6" ry="12" fill="#fffdf8" stroke="#243044" strokeWidth="2" />
        <circle cx="32" cy="38" r="14" fill="#fffdf8" stroke="#243044" strokeWidth="2" />
        <circle cx="27" cy="36" r="2" fill="#243044" />
        <circle cx="37" cy="36" r="2" fill="#243044" />
        <path d="M29 42c2 2 4 2 6 0" fill="none" stroke="#e25b4a" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (id === "deng") {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M32 10v6" stroke="#243044" strokeWidth="2" />
        <rect x="20" y="16" width="24" height="28" rx="10" fill="#e25b4a" stroke="#243044" strokeWidth="2" />
        <path d="M20 30h24" stroke="#f0b429" strokeWidth="2" />
        <path d="M32 44v8" stroke="#243044" strokeWidth="2" />
      </svg>
    );
  }
  if (id === "tao") {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path d="M32 16c6-8 14-4 10 2" fill="none" stroke="#1f8a72" strokeWidth="2" />
        <circle cx="26" cy="36" r="12" fill="#f6b3c0" stroke="#243044" strokeWidth="2" />
        <circle cx="38" cy="36" r="12" fill="#e9899a" stroke="#243044" strokeWidth="2" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <ellipse cx="40" cy="16" rx="10" ry="5" fill="#1f8a72" transform="rotate(-30 40 16)" />
      <circle cx="32" cy="36" r="16" fill="#ffe0c2" stroke="#243044" strokeWidth="2" />
      <ellipse cx="24" cy="40" rx="3" ry="2" fill="#f6b3c0" />
      <ellipse cx="40" cy="40" rx="3" ry="2" fill="#f6b3c0" />
      <circle cx="27" cy="34" r="1.6" fill="#243044" />
      <circle cx="37" cy="34" r="1.6" fill="#243044" />
      <path d="M28 42c1.6 2 6.4 2 8 0" fill="none" stroke="#243044" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function Mascot({ mood = "idle" }: { mood?: "idle" | "happy" | "oops" | "cheer" }) {
  const happy = mood === "happy" || mood === "cheer";
  return (
    <svg className="mascot" viewBox="0 0 160 180" role="img" aria-label="芽芽">
      <ellipse cx="80" cy="168" rx="36" ry="8" fill="#1f8a72" opacity="0.25" />
      <ellipse cx="108" cy="46" rx="22" ry="10" fill="#3cba8e" transform="rotate(-28 108 46)" />
      <circle cx="112" cy="34" r="7" fill="#e25b4a" />
      <ellipse cx="80" cy="132" rx="34" ry="28" fill="#1f8a72" stroke="#243044" strokeWidth="3" />
      <path d="M62 118h36" stroke="#fffdf8" strokeWidth="4" strokeLinecap="round" />
      <circle cx="80" cy="78" r="36" fill="#ffe0c2" stroke="#243044" strokeWidth="3" />
      <ellipse cx="58" cy="86" rx="7" ry="4" fill="#f6b3c0" />
      <ellipse cx="102" cy="86" rx="7" ry="4" fill="#f6b3c0" />
      {happy ? (
        <>
          <path d="M62 74c4-6 10-6 12 0" fill="none" stroke="#243044" strokeWidth="3" strokeLinecap="round" />
          <path d="M86 74c4-6 10-6 12 0" fill="none" stroke="#243044" strokeWidth="3" strokeLinecap="round" />
        </>
      ) : mood === "oops" ? (
        <>
          <circle cx="68" cy="76" r="3" fill="#243044" />
          <circle cx="92" cy="76" r="3" fill="#243044" />
        </>
      ) : (
        <>
          <circle cx="68" cy="76" r="3.2" fill="#243044" />
          <circle cx="92" cy="76" r="3.2" fill="#243044" />
        </>
      )}
      {mood === "oops" ? (
        <circle cx="80" cy="96" r="4" fill="none" stroke="#243044" strokeWidth="3" />
      ) : (
        <path d="M68 94c6 8 18 8 24 0" fill="none" stroke="#243044" strokeWidth="3" strokeLinecap="round" />
      )}
      {mood === "cheer" ? <path d="M24 70l8 4-8 4 4-8zM136 64l8 4-8 4" fill="#f0b429" /> : null}
    </svg>
  );
}

export function Landscape() {
  const night = new Date().getHours() >= 18 || new Date().getHours() < 6;
  return (
    <svg className="landscape" viewBox="0 0 1200 180" preserveAspectRatio="none" aria-hidden="true">
      <path d="M0 120c80-40 140-30 220-10 90 24 140-30 230-20 80 8 120 36 200 20 90-18 150-50 250-20 70 20 120 10 180 16 40 4 80 18 120 18v56H0z" fill="#7dcea0" />
      <path d="M0 146c120-28 180-8 280 6 110 16 160-24 270-8 90 12 150 28 250 8 80-16 140-8 220 10 50 8 90 18 180 8v20H0z" fill="#1f8a72" />
      <circle cx={night ? 180 : 980} cy="42" r="22" fill={night ? "#fff6d8" : "#f0b429"} />
      <path d="M620 150c30-28 70-28 100 0" fill="none" stroke="#c44738" strokeWidth="6" />
      <ellipse cx="250" cy="158" rx="46" ry="10" fill="#2f6f97" opacity="0.35" />
    </svg>
  );
}

export function Highlight({ text, mark }: { text: string; mark: string }) {
  const parts = text.split(mark);
  return (
    <>
      {parts.map((part, index) => (
        <span key={`${part}-${index}`}>
          {part}
          {index < parts.length - 1 ? <em className="mark">{mark}</em> : null}
        </span>
      ))}
    </>
  );
}

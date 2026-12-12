export const beats = [
  { name: "Midnight Run", style: "Boom bap", bpm: 88, color: "#bc9aff" },
  { name: "Heat Check", style: "Trap", bpm: 104, color: "#ff8768" },
  { name: "After Hours", style: "UK garage", bpm: 120, color: "#68dbe7" },
  { name: "Acid Circuit", style: "Acid house", bpm: 128, color: "#caff46" },
  { name: "Neon Relay", style: "Electronic", bpm: 112, color: "#fa91cf" },
];
export const handle = /^[a-zA-Z0-9_]{3,18}$/;
export function lineCount({ beat, unit, length }) {
  if (!Number.isInteger(beat) || !beats[beat]) return 0;
  if (unit === "lines" && [4, 8, 16, 32].includes(length)) return length;
  if (unit === "minutes" && [1, 2, 3, 5].includes(length))
    return (length * beats[beat].bpm) / 8;
  return 0;
}
export function validRound(r) {
  const n = lineCount(r);
  return (
    n > 0 &&
    validSettings(r) &&
    ["solo", "duel"].includes(r.mode) &&
    Array.isArray(r.scores) &&
    r.scores.length === (r.mode === "solo" ? 1 : 2) &&
    r.scores.every((s) => Number.isInteger(s) && s >= 0 && s <= n) &&
    ((r.points === undefined && r.combos === undefined) ||
      (Array.isArray(r.points) &&
        Array.isArray(r.combos) &&
        r.points.length === r.scores.length &&
        r.combos.length === r.scores.length &&
        r.points.every(
          (value, j) =>
            Number.isInteger(value) &&
            value >= r.scores[j] &&
            value <= r.scores[j] * 25 &&
            [1, 2, 3, 5].includes(r.combos[j]),
        )))
  );
}
export const levels = {
  easy: "Easy",
  medium: "Medium",
  hard: "Hard",
  extreme: "Super Hard",
};
export const patterns = {
  auto: "Auto mix",
  mono: "Rhyme run",
  near: "Near rhymes",
  repeat: "Double take",
  theme: "Related words",
  pairs: "Pairs · AABB",
  alternate: "Alternating · ABAB",
  mirror: "Mirror · ABBA",
  chaos: "Chaos",
  custom: "My selection",
};
export function validSettings({ difficulty = "medium", pattern = "pairs" }) {
  return (
    typeof difficulty === "string" &&
    Object.hasOwn(levels, difficulty) &&
    typeof pattern === "string" &&
    Object.hasOwn(patterns, pattern) &&
    (difficulty !== "extreme" || pattern === "chaos")
  );
}

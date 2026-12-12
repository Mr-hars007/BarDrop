import english from "./english.json" with { type: "json" };
const roots = new Map(
  english.flatMap((group) => group.map((word) => [word, group[0]])),
);
export const baseCount = roots.size;
export function buildBank(personal = []) {
  const keyed = new Map(roots);
  for (const { word, rhyme } of personal) {
    // A known example anchors the group. New labels are private to this account.
    keyed.set(
      word,
      roots.get(rhyme) ??
        (rhyme ? "#" + rhyme : (roots.get(word) ?? "#" + word.slice(-3))),
    );
  }
  const map = new Map();
  for (const [word, id] of keyed) {
    if (!map.has(id)) map.set(id, []);
    map.get(id).push(word);
  }
  const groups = [...map.values()];
  return {
    groups,
    count: keyed.size,
    personal: personal.map((row) => row.word),
    lookup: (w) => map.get(keyed.get(w)),
  };
}
export function gameBank(bank, difficulty) {
  const max = { easy: 6, medium: 9, hard: 14, extreme: 14 }[difficulty];
  const groups = bank.groups.map((g) => g.filter((w) => w.length <= max));
  return {
    all: groups.flat(),
    pairs: groups.filter((g) => g.length >= 2),
    runs: groups.filter((g) => g.length >= 4),
  };
}
export function deal(source, count) {
  if (!source.length) throw new Error("Choose a non-empty group.");
  const result = [];
  while (result.length < count) {
    const copy = source.slice();
    while (copy.length && result.length < count) {
      let k = Math.floor(Math.random() * copy.length);
      if (copy.length === source.length && copy[k] === result.at(-1))
        k = (k + 1) % copy.length;
      result.push(copy[k]);
      copy[k] = copy.at(-1);
      copy.pop();
    }
  }
  return result;
}

import { buildBank, gameBank, deal } from "./bank.js";
const defaults = buildBank();
function shuffle(items) {
  const list = [...items];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
const themes = [
  "red yellow blue orange green violet black gold",
  "snare kick bass vinyl tempo sample chorus track",
  "storm thunder rain lightning mist cloud flood hail",
  "moon comet star planet orbit rocket sun space",
  "lion tiger wolf shark eagle fox bear whale",
  "train taxi bus bike jet boat truck van",
  "crown throne castle king knight queen guard tower",
  "pixel screen chip code wire glitch game byte",
  "sand tide reef wave shell ocean beach pearl",
  "goal race ball team score whistle coach crowd",
  "mango apple peach grape cherry melon plum lime",
  "street bridge block corner subway sign alley lights",
].map((row) => row.split(" "));
const near = [
  "cat map hand clap man back flag jam",
  "bell step red chest breath head flex ten",
  "cut rush drum flood jump sun love touch",
  "dream beat lean street feel speed key breeze",
  "sky rhyme line wild drive time eyes night",
  "flow road stone gold home show coast low",
  "rain brave stage game tape train face flame",
  "cool groove blue loose room moon shoes tune",
].map((row) => row.split(" "));
const pools = {
  easy: ["mono", "repeat", "theme", "pairs"],
  medium: ["pairs", "mono", "near", "theme", "alternate", "repeat"],
  hard: ["alternate", "mirror", "chaos", "near", "theme", "pairs"],
};
function choose(items) {
  return items[Math.floor(Math.random() * items.length)];
}
export function block(kind, bank = gameBank(defaults, "hard")) {
  const { pairs, runs } = bank;
  const index = Math.floor(Math.random() * pairs.length);
  const a = shuffle(pairs[index]);
  const b = shuffle(
    pairs[
      (index + 1 + Math.floor(Math.random() * (pairs.length - 1))) %
        pairs.length
    ],
  );
  switch (kind) {
    case "mono":
      return shuffle(choose(runs)).slice(0, 4);
    case "near":
      return shuffle(choose(near)).slice(0, 4);
    case "repeat":
      return [a[0], a[0], a[1], a[1]];
    case "theme":
      return shuffle(choose(themes)).slice(0, 4);
    case "alternate":
      return [a[0], b[0], a[1], b[1]];
    case "mirror":
      return [a[0], b[0], b[1], a[1]];
    case "pairs":
      return [a[0], a[1], b[0], b[1]];
    case "chaos":
      return deal(bank.all, 4);
    default:
      throw new Error("Unknown pattern");
  }
}
export function prompts(
  count,
  pattern = "pairs",
  difficulty = "medium",
  source = defaults,
) {
  let bank = gameBank(source, difficulty);
  if (bank.pairs.length < 2 || !bank.runs.length)
    bank = gameBank(defaults, difficulty);
  if (pattern === "chaos") return deal(bank.all, count);
  const words = [];
  let previous;
  while (words.length < count) {
    const kind =
      pattern === "auto"
        ? choose(pools[difficulty].filter((x) => x !== previous))
        : pattern;
    const group = block(kind, bank);
    if (group[0] === words.at(-1)) group.reverse();
    words.push(...group);
    previous = kind;
  }
  return words.slice(0, count);
}
// Generate one pair at a time. A normal 80-line set uses at most 160 words.
export function chaosDraw(source = defaults) {
  const chaos = gameBank(source, "extreme").all;
  let bag = [];
  return () => {
    if (bag.length < 2) bag = shuffle(chaos);
    return { first: bag.pop(), last: bag.pop() };
  };
}
export function matches(text, word, first) {
  const tokens = text.toLowerCase().match(/[a-z]+/g) ?? [];
  return tokens.at(-1) === word && (!first || tokens[0] === first);
}

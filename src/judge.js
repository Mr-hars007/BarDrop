// Inference only. Google BERT-Tiny supplies masked-word and sentence-pair scores.
export function createJudge(ort, session, vocab) {
  const dictionary = new Map(
    vocab
      .trimEnd()
      .split(/\r?\n/)
      .map((token, i) => [token, i]),
  );
  const cache = new Map();
  function tokenize(word) {
    const ids = [];
    for (let start = 0; start < word.length;) {
      let end = word.length;
      while (
        end > start &&
        !dictionary.has((start ? "##" : "") + word.slice(start, end))
      )
        end--;
      if (end === start) return [100];
      ids.push(dictionary.get((start ? "##" : "") + word.slice(start, end)));
      start = end;
    }
    return ids;
  }
  const tensor = (values, dims) =>
    new ort.Tensor("int64", BigInt64Array.from(values, BigInt), dims);
  async function inspect(words, history) {
    const key = history.join(" ") + "|" + words.join(" ");
    if (cache.has(key)) return cache.get(key);
    const previous = history.flatMap(tokenize).slice(-24);
    const prefix = previous.length ? [101, ...previous, 102] : [101];
    const groups = words.map(tokenize);
    const ids = [...prefix, ...groups.flat(), 102];
    const batch = [],
      select = [],
      targets = [],
      types = [];
    const segments = ids.map((_, i) =>
      previous.length && i >= prefix.length ? 1 : 0,
    );
    // Mask whole words so the remaining pieces cannot give the word away.
    let start = prefix.length;
    for (const piece of groups) {
      const masked = ids.slice();
      masked.fill(103, start, start + piece.length);
      batch.push(...masked);
      types.push(...segments);
      select.push(targets.length, start);
      targets.push(piece[0]);
      start += piece.length;
    }
    if (previous.length) {
      batch.push(...ids);
      types.push(...segments);
      select.push(targets.length, 0);
    }
    const dims = [select.length / 2, ids.length];
    const { logits, relation } = await session.run({
      ids: tensor(batch, dims),
      types: tensor(types, dims),
      positions: tensor(ids.keys(), [ids.length]),
      select: tensor(select, [dims[0], 2]),
    });
    let loss = 0;
    for (let i = 0; i < targets.length; i++) {
      const row = logits.data.subarray(
        i * dictionary.size,
        (i + 1) * dictionary.size,
      );
      let total = 0;
      for (const x of row) total += Math.exp(x);
      loss += Math.log(total) - row[targets[i]];
    }
    const result = {
      loss: loss / targets.length,
      relation: previous.length
        ? relation.data.at(-2) - relation.data.at(-1)
        : 0,
    };
    if (cache.size >= 200) cache.delete(cache.keys().next().value);
    cache.set(key, result);
    return result;
  }
  return inspect;
}
const stop = new Set(
  "a an the he she me you my our her his him it we i us to do did on with under from of for in at by and but or into is so be had has have got also then now this that there was are were more your their they them like as just all very".split(
    " ",
  ),
);
function frame(words) {
  return words
    .filter((w) => !["also", "then", "now", "just", "and", "too"].includes(w))
    .slice(0, -1)
    .join(" ");
}
export async function evaluate(lines, hits, inspect, cancelled = () => false) {
  const rows = [];
  let history = [],
    chain = 0;
  for (let i = 0; i < lines.length; i++) {
    if (cancelled()) return null;
    const words = (lines[i].toLowerCase().match(/[a-z]+/g) ?? [])
      .slice(0, 20)
      .map((w) => w.slice(0, 30));
    if (!hits[i] || words.length < 2) {
      rows.push({
        points: hits[i] ? 1 : 0,
        combo: 1,
        reason: hits[i] ? "Cue only" : "Missed cue",
      });
      history = [];
      chain = 0;
      continue;
    }
    const context = history.flat();
    let { loss, relation } = await inspect(words, context);
    const repeated = history.some(
      (old) =>
        words.join(" ") === old.join(" ") ||
        (frame(words) && frame(words) === frame(old)),
    );
    const callback = words.some((w) => !stop.has(w) && context.includes(w));
    const fragment =
      /^(on|with|under|in|above|beside|through|into|while|where|until|as|then|it|she|he|they|that)$/.test(
        words[0],
      );
    // Short dependent phrases attach to the immediately preceding line.
    if (fragment && history.length > 1)
      ({ loss, relation } = await inspect(words, history.at(-1)));
    const connected =
      history.length > 0 &&
      !repeated &&
      ((callback && relation > -0.9 && loss < 11.5) ||
        (fragment && relation > -0.9 && loss < 8.5) ||
        (relation > 1.65 && loss < 6.3 && words.length >= 4));
    chain = connected ? chain + 1 : 1;
    // A sustained sequence of four lines reaches the top multiplier.
    const combo = [1, 1, 2, 3, 5][Math.min(chain, 4)];
    const sense = Math.max(0, Math.min(4, Math.round((9.1 - loss) * 0.86)));
    const bonus = repeated ? 0 : Math.max(sense, connected ? 1 : 0);
    const reason = repeated
      ? "Repeated frame"
      : connected
        ? callback
          ? "Callback"
          : fragment
            ? "Continuation"
            : "Related idea"
        : bonus
          ? "New idea"
          : "Cue only";
    rows.push({ points: (1 + bonus) * combo, combo, reason, bonus });
    if (!connected && !repeated) history = [];
    history = [...history, words].slice(-4);
  }
  return {
    rows,
    total: rows.reduce((sum, row) => sum + row.points, 0),
    best: Math.max(1, ...rows.map((row) => row.combo)),
  };
}

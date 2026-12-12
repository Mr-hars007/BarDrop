import test from "node:test";
import assert from "node:assert/strict";
import { beats, lineCount, validRound } from "../rules.js";
import { prompts, matches } from "../src/lyrics.js";
test("minute choices keep complete lines for every tempo", () => {
  beats.forEach(({ bpm }, beat) => {
    for (const length of [1, 2, 3, 5]) {
      const n = lineCount({ beat, length, unit: "minutes" });
      assert.ok(Number.isInteger(n));
      assert.equal((n * 480) / bpm, length * 60);
      assert.equal(prompts(n).length, n);
    }
  });
});
test("prompt pairs use distinct words and only the last word matches", () => {
  const list = prompts(80);
  for (let j = 0; j < 80; j += 2) assert.notEqual(list[j], list[j + 1]);
  assert.equal(matches("On the MAT!", "mat"), true);
  assert.equal(matches("mat today", "mat"), false);
  assert.equal(matches("wildcat", "cat"), false);
});
test("a duel needs two scores within the selected length", () => {
  const r = { mode: "duel", unit: "lines", beat: 1, length: 8 };
  for (const scores of [[9, 0], [0], [-1, 3], [2, 2.5], ["1", 2]])
    assert.equal(validRound({ ...r, scores }), false);
  assert.ok(validRound({ ...r, scores: [8, 0] }));
});

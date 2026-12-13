import test from "node:test";
import assert from "node:assert/strict";
import { statSync } from "node:fs";
import { reaction, verdict, pickClip, lines } from "../src/dj.js";
test("DJ reactions follow confirmed results and respect the roast switch", () => {
  assert.equal(reaction(0, 4, true), "roast");
  assert.equal(reaction(0, 4, false), "push");
  assert.equal(reaction(2, 4, true), "push");
  assert.equal(reaction(3, 4, true), "close");
  assert.equal(reaction(4, 4, true), "clean");
  assert.deepEqual(
    [verdict(1, 0), verdict(1, 1), verdict(0, 1)],
    ["host", "tie", "guest"],
  );
});
test("DJ clips exist and consecutive cues in a category vary", () => {
  for (const [group, texts] of Object.entries(lines)) {
    texts.forEach((_, i) => {
      const url = "/host/" + group + i + ".mp3";
      assert.ok(statSync("public" + url).size > 1000);
      assert.notEqual(pickClip(group).url, pickClip(group).url);
    });
  }
});
import { pattern } from "../src/patterns.js";
import { splitTranscript } from "../src/recognition.js";
import { validSettings, levels } from "../rules.js";
test("transcript uses actual line boundaries, including a pause", () => {
  assert.deepEqual(
    splitTranscript(
      [
        { word: "cat", start: 3, end: 3.2 },
        { word: "mat", start: 8, end: 8.3 },
      ],
      [0, 3.7, 7.6],
      3,
    ),
    ["cat", "", "mat"],
  );
});
test("64 distinct grooves in every style and over 3000 result combinations", () => {
  for (let i = 0; i < 5; i++)
    assert.equal(
      new Set(
        Array.from({ length: 64 }, (_, seed) => {
          const { kick, hat } = pattern(i, seed);
          return JSON.stringify([kick, hat]);
        }),
      ).size,
      64,
    );
  assert.ok(
    [
      "clean",
      "combo",
      "close",
      "good",
      "roast",
      "push",
      "host",
      "guest",
      "tie",
    ].reduce((n, k) => n + lines[k].length, 0) *
      lines.tail.length >=
      3000,
  );
  for (const difficulty of Object.keys(levels))
    assert.ok(validSettings({ difficulty, pattern: "chaos" }));
});

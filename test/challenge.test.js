import test from "node:test";
import assert from "node:assert/strict";
import { patterns, validSettings } from "../rules.js";
import { prompts, chaosDraw, matches, block } from "../src/lyrics.js";

test("all pattern choices support short, odd and long rounds", () => {
  for (const difficulty of ["easy", "medium", "hard"])
    for (const pattern of Object.keys(patterns).filter((k) => k !== "custom"))
      for (const n of [4, 11, 13, 80]) {
        const cues = prompts(n, pattern, difficulty);
        assert.equal(cues.length, n);
        assert.ok(cues.every((w) => /^[a-z]+$/.test(w)));
      }
});
test("repeated endings are paired while other schemes use distinct words", () => {
  for (let i = 0; i < 100; i++) {
    const [a, b, c, d] = block("repeat");
    assert.equal(a, b);
    assert.equal(c, d);
    assert.notEqual(a, c);
    for (const kind of [
      "mono",
      "near",
      "theme",
      "alternate",
      "mirror",
      "pairs",
      "chaos",
    ])
      assert.equal(new Set(block(kind)).size, 4);
  }
});
test("live chaos provides two distinct cues and requires both ends in order", () => {
  const draw = chaosDraw();
  const used = new Set();
  for (let i = 0; i < 80; i++) {
    const { first, last } = draw();
    assert.ok(matches(first + " in the middle " + last + "!", last, first));
    assert.ok(!matches("oops " + first + " " + last, last, first));
    assert.ok(!matches(last + " " + first, last, first));
    used.add(first);
    used.add(last);
  }
  assert.equal(used.size, 160);
});
test("invalid combinations cannot enter history", () => {
  assert.ok(validSettings({ difficulty: "extreme", pattern: "chaos" }));
  assert.ok(!validSettings({ difficulty: "extreme", pattern: "pairs" }));
  assert.ok(!validSettings({ difficulty: "invalid" }));
  assert.ok(!validSettings({ pattern: "constructor" }));
});

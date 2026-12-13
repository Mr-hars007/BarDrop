import test from "node:test";
import assert from "node:assert/strict";
import { displayClock } from "../src/displayClock.js";
test("the display follows audio blocks and recovers after a frame stall", () => {
  const now = displayClock();
  let previous = 0;
  for (let i = 0; i < 600; i++) {
    const ms = (i * 1000) / 120;
    const shown = now(ms, Math.floor(ms / 20) * 0.04, 120);
    assert.ok(shown >= previous);
    assert.ok(Math.abs(shown - ms / 500) < 0.05);
    previous = shown;
  }
  assert.equal(now(7000, 14, 120), 14);
});

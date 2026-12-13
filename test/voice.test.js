import test from "node:test";
import assert from "node:assert/strict";
import { tracker, measure, response } from "../src/voice.js";
test("pitch estimator follows test tones and ignores silence", () => {
  for (const rate of [44100, 48000])
    for (const hz of [90, 130, 190, 250, 365]) {
      const samples = Float32Array.from(
        { length: 2048 },
        (_, i) => 0.15 * Math.sin((i * 2 * Math.PI * hz) / rate),
      );
      const reading = measure(samples, rate);
      assert.ok(
        Math.abs(reading.hz - hz) < hz * 0.025,
        JSON.stringify(reading),
      );
    }
  assert.equal(measure(new Float32Array(2048), 48000).hz, 0);
});
test("cadence, register and gaps control the backing", () => {
  const rap = tracker();
  let reading;
  for (let i = 0; i < 100; i++)
    reading = rap(i * 0.04, { rms: i % 4 < 2 ? 0.22 : 0, hz: 260 });
  const high = response(reading, 6, "star");
  assert.ok(
    high.busy && high.rate > 1 && high.duck < 1 && high.brightness > 0.6,
  );
  assert.ok(response(reading, 24, "behind").space);
  assert.equal(response(reading, 24, "star").space, false);
  reading = rap(4.5, { rms: 0, hz: 0 });
  assert.ok(response(reading, 10, "mat").answer);
  assert.equal(response(reading, 29, "mat").answer, false);
  reading = rap(6, { rms: 0, hz: 0 });
  assert.equal(response(reading, 0, "mat").rate, 1);
});
test("a regular cadence reserves space before the expected next accent", () => {
  const read = tracker();
  let r;
  for (let i = 0; i < 38; i++)
    r = read(i * 0.04, { rms: i % 10 === 0 ? 0.2 : 0, hz: 175 });
  assert.ok(Math.abs(r.untilAccent - 0.12) < 0.01);
  assert.ok(response(r, 4, "cat", 0.12).duck < response(r, 4, "cat", 0.3).duck);
});

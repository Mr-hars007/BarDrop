import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import * as ort from "onnxruntime-web";
import { createJudge, evaluate } from "../src/judge.js";
test("pretrained BERT-Tiny scores meaning and distinguishes callbacks from lists", async () => {
  ort.env.wasm.numThreads = 1;
  const model = await ort.InferenceSession.create(
    await readFile("public/model/bert-tiny.onnx"),
    { executionProviders: ["wasm"] },
  );
  try {
    const inspect = createJudge(
      ort,
      model,
      await readFile("public/model/vocab.txt", "utf8"),
    );
    const score = (lines) =>
      evaluate(
        lines,
        lines.map(() => true),
        inspect,
      );
    const story = await score([
      "I had a cat",
      "cat sat",
      "on a mat",
      "with a hat",
    ]);
    const list = await score([
      "I had a cat",
      "I had a mat",
      "I also had a hat",
    ]);
    const noise = await score(["aeroplane by cat"]);
    assert.ok(story.rows[0].points > noise.total);
    assert.equal(story.best, 5);
    assert.equal(list.best, 1);
    assert.equal(noise.total, 1);
    assert.equal(story.rows[0].points, 4);
    assert.equal(story.total, 37);
    assert.equal(list.total, 6);
    assert.deepEqual(
      story.rows.map((row) => row.combo),
      [1, 2, 3, 5],
    );
    const repeat = await score([
      "We found a boat",
      "We found a road",
      "We found a code",
    ]);
    assert.equal(repeat.best, 1);
    const manual = await score(["", "", "", ""]);
    assert.equal(manual.total, 4);
    assert.equal(manual.best, 1);
    assert.equal(
      (await evaluate(["I had a cat", "cat sat"], [false, true], inspect)).best,
      1,
    );
  } finally {
    await model.release();
  }
});

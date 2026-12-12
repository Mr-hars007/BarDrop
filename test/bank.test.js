import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildBank, baseCount, deal } from "../src/bank.js";
import { readWords } from "../server/words.js";
test("all English words are distinct, grouped by sound and available in the CSV", () => {
  const bank = buildBank();
  const rows = readWords(readFileSync("public/english-rhymes.csv", "utf8"));
  assert.ok(baseCount >= 10000);
  assert.equal(baseCount, rows.length);
  assert.deepEqual(
    rows.map((r) => r.word),
    bank.groups.flat(),
  );
  assert.deepEqual(bank.lookup("cat").slice(0, 5), [
    "cat",
    "mat",
    "sat",
    "rat",
    "hat",
  ]);
  assert.ok(bank.lookup("blue").includes("shoe"));
  assert.ok(bank.groups.every((g) => g.length > 1));
  assert.ok(bank.groups.flat().every((w) => /^[a-z]{3,14}$/.test(w)));
});
test("quoted values, anchors, new groups and repeated draws", () => {
  const items = readWords(
    '\uFEFFword,rhyme\r\n"Zat",cat\r\nzat,mat\r\nflim,zooz\r\nblim,zooz',
  );
  const bank = buildBank(items);
  assert.equal(items.length, 3);
  assert.ok(bank.lookup("cat").includes("zat"));
  assert.ok(bank.lookup("flim").includes("blim"));
  assert.deepEqual(deal(["test"], 3), ["test", "test", "test"]);
  assert.equal(readWords("one\ntwo").length, 2);
  for (const invalid of [
    "",
    "word",
    "word,rhyme\ncat,=1",
    "a,b,c",
    "word\nok\n!bad",
  ])
    assert.throws(() => readWords(invalid));
});

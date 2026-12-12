import { parse } from "csv-parse/sync";
import express from "express";

const limit = 20000;
function invalid(message) {
  throw Object.assign(new Error(message), { status: 400 });
}
export function readWords(text) {
  let rows;
  try {
    rows = parse(text, {
      bom: true,
      trim: true,
      skip_empty_lines: true,
      max_record_size: 256,
    });
  } catch (err) {
    invalid(
      "Check CSV quotes and column counts near row " + (err.lines || 1) + ".",
    );
  }
  if (!rows.length) invalid("The CSV is empty.");
  if (rows[0].length > 2) invalid("Use the columns word and optional rhyme.");
  const header = rows[0][0].toLowerCase() === "word";
  if (header) {
    if (
      rows[0].length === 2 &&
      !["rhyme", "group", "rhyme_group"].includes(rows[0][1].toLowerCase())
    )
      invalid("Name the second column rhyme.");
    rows.shift();
  }
  if (!rows.length || rows.length > limit)
    invalid("Use 1 to 20,000 data rows.");
  const unique = new Map();
  rows.forEach(([value, anchor = ""], index) => {
    const word = value.trim().toLowerCase(),
      rhyme = anchor.trim().toLowerCase();
    const number = index + (header ? 2 : 1);
    if (!/^[a-z]{1,20}$/.test(word))
      invalid("Row " + number + " needs one word with 1–20 English letters.");
    if (rhyme && !/^[a-z][a-z0-9_-]{0,23}$/.test(rhyme))
      invalid(
        "Invalid rhyme on row " +
          number +
          ". Start with a letter and use up to 24 letters, digits, hyphens or underscores.",
      );
    unique.set(word, { word, rhyme });
  });
  return [...unique.values()];
}
export function wordsApi(api, db) {
  const bank = db.collection("wordBanks");
  api.get("/words", async (req, res) => {
    const doc = await bank.findOne({ _id: req.session.user });
    res.json(doc?.items ?? []);
  });
  api.post(
    "/words",
    express.text({ type: "text/csv", limit: "2mb" }),
    async (req, res) => {
      if (!req.is("text/csv"))
        return res.status(400).json({ error: "Upload a CSV file." });
      let batch;
      try {
        batch = readWords(req.body);
      } catch (e) {
        if (e.status === 400) return res.status(400).json({ error: e.message });
        throw e;
      }
      const _id = req.session.user;
      const current = await bank.findOne({ _id });
      const merged = new Map(current?.items.map((item) => [item.word, item]));
      const old = merged.size;
      for (const row of batch) merged.set(row.word, row);
      if (merged.size > limit)
        return res
          .status(400)
          .json({ error: "Your personal list can hold up to 20,000 words." });
      const items = [...merged.values()];
      // A revision check prevents simultaneous uploads from overwriting each other.
      try {
        const result = await bank.updateOne(
          { _id, revision: current?.revision ?? 0 },
          { $set: { items }, $inc: { revision: 1 } },
          { upsert: !current },
        );
        if (!result.matchedCount && !result.upsertedCount)
          return res
            .status(409)
            .json({ error: "Another import finished. Try again." });
      } catch (e) {
        if (e.code === 11000)
          return res
            .status(409)
            .json({ error: "Another import finished. Try again." });
        throw e;
      }
      res.json({
        items,
        added: merged.size - old,
        updated: batch.length - (merged.size - old),
      });
    },
  );
}

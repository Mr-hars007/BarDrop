import React, { useState, useEffect } from "react";
import { Check, ArrowRight } from "lucide-react";
import { evaluate } from "./judge.js";
import { matches } from "./lyrics.js";

export function Review({ words, openers, lines, edit, hits, mark, confirm }) {
  const [expanded, expand] = useState(lines.some(Boolean));
  const [rating, rate] = useState(null);
  const [failed, fail] = useState(false);
  const hasLyrics = lines.some((line) => line.trim());
  useEffect(() => {
    let cancelled = false;
    rate(null);
    fail(false);
    if (!hasLyrics) return;
    const timer = setTimeout(async () => {
      try {
        const { getJudge } = await import("./model.js");
        const inspect = await getJudge();
        const result = await evaluate(lines, hits, inspect, () => cancelled);
        if (!cancelled) rate(result);
      } catch (error) {
        if (!cancelled) {
          fail(true);
          console.error(error);
        }
      }
    }, 380);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [lines, hits]);
  const pending = hasLyrics && !rating && !failed;
  function update(j, text) {
    edit(lines.map((line, k) => (k === j ? text : line)));
    mark(
      hits.map((v, k) => (k === j ? matches(text, words[j], openers[j]) : v)),
    );
  }
  const cue = (j) => (openers[j] ? openers[j] + " → " : "") + words[j];
  return (
    <>
      <div className="choices">
        {words.map((w, j) => (
          <button
            key={j}
            aria-pressed={hits[j]}
            disabled={Boolean(lines[j].trim())}
            onClick={() => mark(hits.map((v, k) => (j === k ? !v : v)))}
          >
            {j + 1}. {cue(j)}
            {hits[j] && <Check />}
          </button>
        ))}
      </div>
      <div className="judge">
        <button
          className="judgeToggle"
          aria-expanded={expanded}
          onClick={() => expand(!expanded)}
        >
          Score my lyrics <span>{expanded ? "−" : "+"}</span>
        </button>
        {expanded && (
          <>
            <p>
              Enter or correct each line. The cue must match. Connected ideas
              can earn up to 5×. Repeated sentence frames reset the combo.
            </p>
            {words.map((_, j) => {
              const row = rating?.rows[j];
              return (
                <label className="verse" key={j}>
                  <span>
                    {j + 1}. {cue(j)}
                  </span>
                  <input
                    value={lines[j]}
                    maxLength={200}
                    placeholder="Your line"
                    autoComplete="off"
                    onChange={(e) => update(j, e.target.value)}
                  />
                  <small>
                    {row
                      ? row.reason +
                        " · " +
                        row.combo +
                        "× · " +
                        row.points +
                        " pt"
                      : lines[j]
                        ? "Checking…"
                        : "—"}
                  </small>
                </label>
              );
            })}
            <p>
              BERT-Tiny estimates word fit locally. It checks up to 20 words per
              line. It can miss slang or metaphors. Clear a line to score its
              cue by hand.
            </p>
          </>
        )}
        <div role="status">
          {pending
            ? "Checking your verse…"
            : failed
              ? "Model unavailable. Only cue points count."
              : rating
                ? rating.total +
                  (rating.total === 1 ? " point" : " points") +
                  " · Best combo " +
                  rating.best +
                  "×"
                : "One point per correct cue without lyrics."}
        </div>
      </div>
      <button className="go" disabled={pending} onClick={() => confirm(rating)}>
        Confirm score <ArrowRight />
      </button>
    </>
  );
}

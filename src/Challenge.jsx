import React, { memo, useLayoutEffect, useRef } from "react";
export const hints = {
  easy: "Scroll through every ending. Rap to the highlighted word.",
  medium: "See the current ending and one word ahead.",
  hard: "Only the current ending appears. No preview.",
  extreme: "Start and end with two surprise words. No preview.",
};
export const Sheet = memo(function Sheet({ words, index }) {
  const box = useRef(null);
  useLayoutEffect(() => {
    const panel = box.current;
    const row = panel.children[index];
    if (!row) return;
    function center(instant) {
      panel.scrollTo({
        top: row.offsetTop - (panel.clientHeight - row.clientHeight) / 2,
        behavior:
          instant || matchMedia("(prefers-reduced-motion: reduce)").matches
            ? "instant"
            : "smooth",
      });
    }
    center(false);
    let width = panel.clientWidth,
      height = panel.clientHeight;
    const observer = new ResizeObserver(() => {
      if (width !== panel.clientWidth || height !== panel.clientHeight) {
        width = panel.clientWidth;
        height = panel.clientHeight;
        center(true);
      }
    });
    observer.observe(panel);
    return () => observer.disconnect();
  }, [index]);
  return (
    <div
      className="sheet"
      tabIndex={0}
      ref={box}
      role="region"
      aria-label="All line endings"
    >
      {words.map((word, j) => (
        <div
          className="lyric"
          key={j}
          aria-current={j === index ? "step" : undefined}
        >
          <b style={{ "--letters": word?.length || 1 }}>{word}</b>
        </div>
      ))}
    </div>
  );
});
export function Pair({ first, last, index }) {
  return (
    <div key={index} className="pair">
      <div>
        <small>Start with</small>
        <strong style={{ "--letters": first?.length || 1 }}>{first}</strong>
      </div>

      <div>
        <small>End with</small>
        <strong style={{ "--letters": last?.length || 1 }}>{last}</strong>
      </div>
    </div>
  );
}

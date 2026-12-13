import { displayClock } from "./displayClock.js";
import { drawScene } from "./visuals.js";
import React, { useRef, useLayoutEffect } from "react";

function surface(canvas) {
  const c = canvas.getContext("2d");
  let w = 0,
    h = 0;
  const observer = new ResizeObserver(([entry]) => {
    w = entry.contentRect.width;
    h = entry.contentRect.height;
    const stage = canvas.parentElement;
    stage.style.setProperty("--cw", w / 100 + "px");
    stage.style.setProperty("--ch", h / 100 + "px");
    stage.classList.toggle("portrait", h > w);
    const scale = Math.min(
      2,
      devicePixelRatio,
      Math.sqrt(4000000 / Math.max(1, w * h)),
    );
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    c.setTransform(scale, 0, 0, scale, 0, 0);
  });
  observer.observe(canvas);
  return {
    clear() {
      c.clearRect(0, 0, w, h);
      return [c, w, h];
    },
    stop() {
      observer.disconnect();
    },
  };
}
export function Stage({ position, word, color, track, children, count }) {
  const scene = useRef(),
    progress = useRef();
  useLayoutEffect(() => {
    const backdrop = surface(scene.current);
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const clock = displayClock();
    let id;
    const silent = new Uint8Array(64);
    function draw(time) {
      id = requestAnimationFrame(draw);
      const bpm = track.bpm(),
        p = clock(time, track.position(), bpm);
      progress.current.style.transform =
        "scaleX(" + Math.min(1, Math.max(0, p / (count * 8))) + ")";
      const { spectrum, energy } = track.read();
      drawScene(
        ...backdrop.clear(),
        motion.matches ? 0 : p,
        track.seed,
        color,
        motion.matches ? silent : spectrum,
        motion.matches ? 0 : energy,
      );
    }
    id = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(id);
      backdrop.stop();
    };
  }, [track, color, count]);
  const cue =
    position < 0
      ? track.handoff
        ? Math.max(
            1,
            Math.min(3, Math.ceil(track.start - track.ctx.currentTime)),
          )
        : Math.min(4, Math.ceil(-position))
      : word;
  return (
    <>
      <div className="duration" aria-hidden="true">
        <i ref={progress} />
      </div>
      <div className="stage" style={{ "--ink": color }}>
        <canvas aria-hidden="true" ref={scene} />
        {position >= 0 && children ? (
          children
        ) : (
          <h1
            style={{ "--letters": String(cue ?? "").length || 1 }}
            key={position < 0 ? "count" + cue : Math.floor(position / 8)}
          >
            {cue}
          </h1>
        )}
      </div>
    </>
  );
}

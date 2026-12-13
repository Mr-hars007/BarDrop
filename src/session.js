import { loadListener, createTurn } from "./recognition.js";
import { intro, pickClip, decode, reaction, verdict } from "./dj.js";
import { play } from "./music.js";
import { matches } from "./lyrics.js";
import { evaluate } from "./judge.js";
import { beats } from "../rules.js";

const judge = () =>
  import("./model.js").then((m) => m.getJudge()).catch(() => null);
export function warmUp() {
  loadListener().catch(() => {});
  judge();
}
export function score(lines, hits, rating) {
  const count = hits.filter(Boolean).length;
  return {
    lines,
    hits,
    count,
    points: rating?.total ?? count,
    best: rating?.best ?? 1,
    rows: rating?.rows,
    heard: lines.some(Boolean) || !!count,
  };
}
async function assess(pending, words, openers, inspect) {
  const lines = await pending;
  const hits = lines.map((text, i) => matches(text, words[i], openers[i]));
  const rating =
    inspect && (await evaluate(lines, hits, inspect).catch(() => null));
  return score(lines, hits, rating);
}
export function session(opts, events) {
  const { beat, mode, unit, adapt, host, roasts, words, openers, draw, n } =
    opts;
  const ctx = new AudioContext();
  ctx.resume();
  const seed = Math.floor(Math.random() * 15360);
  const pulse = 60 / beats[beat].bpm;
  let closed = false,
    stream,
    track,
    rec,
    frame,
    timer,
    volume = opts.volume;
  function release() {
    stream?.getTracks().forEach((t) => t.stop());
  }
  function stop() {
    if (closed) return;
    closed = true;
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    rec?.cancel();
    track?.stop();
    release();
    ctx.close();
  }
  const clip = (info) => (host ? decode(ctx, info).catch(() => null) : null);
  async function mic() {
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: false,
        },
      });
      if (closed) return release();
      await ctx.audioWorklet.addModule("/verse-input.js");
      return await loadListener();
    } catch {
      return null;
    }
  }
  async function outro(results) {
    if (!host || !results.every((r) => r.heard)) return stop();
    const [a, b] = results;
    const group = b
      ? verdict(a.points, b.points)
      : reaction(a.count, n, roasts, a.best);
    const [one, two] = await Promise.all([
      clip(pickClip(group)),
      clip(pickClip("tail")),
    ]);
    if (closed || !one || !two) return stop();
    const span = (c) => 2 * Math.ceil((c.buffer.duration + 0.3) / (2 * pulse));
    const offset = span(one),
      end = offset + span(two);
    track = play(beat, Infinity, 0.38 * volume, {
      ctx,
      seed,
      calls: [
        { clip: one, offset: 0, span: offset },
        { clip: two, offset, span: span(two) },
      ],
    });
    timer = setTimeout(
      () => {
        track.volume(0);
        timer = setTimeout(stop, 200);
      },
      end * pulse * 1000,
    );
  }
  async function run() {
    const [model, inspect, first, next] = await Promise.all([
      mic(),
      judge(),
      clip(intro(beat)),
      mode === "duel" ? clip(pickClip("next")) : null,
    ]);
    if (closed) return;
    const pending = [];
    function turn(index) {
      const handoff = index === 1;
      track = play(beat, n, volume, {
        ctx,
        seed,
        handoff,
        words,
        stream: adapt ? stream : null,
        flex: adapt && unit === "lines",
        calls: [{ clip: handoff ? next : first, offset: 0, span: 4 }],
      });
      if (model)
        rec = createTurn(model, ctx, stream, track.start, track.starts, n);
      let previousCue;
      function update() {
        if (closed) return;
        const pos = track.position();
        if (pos >= 8 * n) {
          track.stop();
          const text = rec ? rec.finish() : Promise.resolve(Array(n).fill(""));
          rec = null;
          pending.push(assess(text, words, openers, inspect));
          if (!handoff && mode === "duel") return turn(1);
          release();
          events.wait();
          Promise.all(pending)
            .then((results) => {
              if (closed) return;
              events.finish(results);
              outro(results).catch(stop);
            })
            .catch(events.error);
          return;
        }
        const line = Math.floor(pos / 8);
        if (draw && !handoff && line >= 0) {
          while (words.length <= line) {
            const pair = draw();
            words.push(pair.last);
            openers.push(pair.first);
          }
        }
        const cue =
          pos < 0
            ? handoff
              ? -Math.ceil(track.start - ctx.currentTime)
              : Math.floor(pos)
            : line;
        const state = cue + "/" + Math.round(track.bpm());
        if (previousCue !== state) {
          previousCue = state;
          events.live({
            track,
            index,
            pos,
            words,
            openers,
            automatic: !!model,
          });
        }
        frame = requestAnimationFrame(update);
      }
      update();
    }
    turn(0);
  }
  run().catch((e) => {
    if (!closed) events.error(e);
  });
  return {
    stop,
    volume(v) {
      volume = v;
      track?.volume(v);
    },
  };
}

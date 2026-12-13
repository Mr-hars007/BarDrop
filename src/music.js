import { pattern as arrangement } from "./patterns.js";
import { playCall } from "./dj.js";
import { connectVoice, response } from "./voice.js";
import { synth } from "./synth.js";
import { beats } from "../rules.js";
// Schedule sixteenth notes ahead of playback. All instruments share one clock.
export function play(id, lines = Infinity, volume = 0.6, options = {}) {
  const ctx = options.ctx ?? new AudioContext();
  ctx.resume();
  const master = ctx.createGain();
  master.gain.value = volume;
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 256;
  const spectrum = new Uint8Array(analyser.frequencyBinCount);
  master
    .connect(ctx.createDynamicsCompressor())
    .connect(analyser)
    .connect(ctx.destination);
  const lead = ctx.createGain();
  const tone = ctx.createBiquadFilter();
  tone.type = "lowpass";
  lead.connect(tone).connect(master);
  const melody = synth(ctx, lead);
  let input = {
    pitch: 165,
    pace: 0,
    energy: 0,
    active: false,
    pause: Infinity,
  };
  const cleanup =
    options.stream && connectVoice(ctx, options.stream, (x) => (input = x));
  const starts = [],
    seed = options.seed ?? Math.floor(Math.random() * 6400);
  const pulse = 60 / beats[id].bpm;
  const intro = Number.isFinite(lines) ? 4 : 0;
  const start = ctx.currentTime + (options.handoff ? 3 : 0.09 + intro * pulse);
  const origin = start - intro * pulse;
  const voice = ctx.createGain();
  voice.connect(analyser);
  for (const { clip, offset, span } of options.calls ?? [])
    playCall(ctx, clip, origin + offset * pulse, pulse, voice, span * pulse);
  const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  function note(time, type, hz, duration, level, endHz, bus = master) {
    const gain = ctx.createGain();
    gain.connect(bus);
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(level, time + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    let source;
    if (type === "noise") {
      source = ctx.createBufferSource();
      source.buffer = noise;
      const filter = ctx.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.value = hz;
      source.connect(filter).connect(gain);
    } else {
      source = ctx.createOscillator();
      source.type = type;
      source.frequency.setValueAtTime(hz, time);
      if (endHz)
        source.frequency.exponentialRampToValueAtTime(
          endHz,
          time + duration * 0.34,
        );
      source.connect(gain);
    }
    source.start(time);
    source.stop(time + duration);
  }
  for (let i = 0; i < intro; i++) {
    if (i % 2 === 0) note(origin + i * pulse, "sine", 128, 0.37, 0.55, 46);
    note(origin + (i + 0.5) * pulse, "noise", 6400, 0.08, 0.07);
  }
  // Integrate tempo changes into one timeline. Interpolate only the audible steps.
  let step = 0,
    next = start,
    period = pulse;
  const clock = [];
  function position() {
    const now = ctx.currentTime;
    while (clock.length > 1 && clock[1].at <= now) clock.shift();
    if (!clock.length || now < start) return (now - start) / pulse;
    const { at, index, seconds } = clock[0];
    return (index + (now - at) / seconds) / 4;
  }
  function schedule() {
    while (step < lines * 32 && next < ctx.currentTime + 0.16) {
      const s = step % 16,
        bar = Math.floor(step / 16) % 8,
        phase = step % 32;
      if (!phase) starts.push(next);
      const groove = arrangement(id, seed, Math.floor(step / 128));
      const word = options.words?.[Math.floor(step / 32)];
      const mix = response(input, phase, word, next - ctx.currentTime);
      if (s === 0 && options.flex && step > 0)
        period += 0.42 * (pulse / mix.rate - period);
      const t =
        next +
        (s % 2 ? ((groove.delay + (mix.busy ? -0.025 : 0)) * period) / 4 : 0);
      clock.push({ at: next, index: step, seconds: period / 4 });
      if (clock.length > 64) clock.shift();
      next += period / 4;
      step++;
      if (t < ctx.currentTime - 0.02) continue;
      tone.frequency.setTargetAtTime(1200 + mix.brightness * 6000, t, 0.055);
      lead.gain.setTargetAtTime(mix.duck, t, 0.035);
      // Lifts before a new pair, and a short pitched response in vocal gaps.
      if (phase === 28 && bar % 4 === 3 && step + 3 < lines * 32) {
        for (let j = 0; j < 6; j++)
          note(
            t + (j * period) / 7,
            "noise",
            1200 + j * 880,
            0.13,
            0.022 + j * 0.01,
          );
      }
      const root =
        [
          [55, 55, 49, 49, 43.65, 43.65, 41.2, 49],
          [46.25, 46.25, 55, 51.91, 46.25, 46.25, 41.2, 43.65],
          [65.41, 58.27, 51.91, 49, 65.41, 58.27, 51.91, 58.27],
          [55, 55, 55, 49, 55, 65.41, 49, 49],
          [41.2, 41.2, 49, 49, 55, 55, 43.65, 49],
        ][id][bar] *
        2 ** (groove.notes[Math.floor(bar / 2)] / 12);
      if (mix.answer && s === 6)
        note(t, "triangle", root * 4, period * 2, 0.05, undefined, lead);
      if (mix.busy && s % 4 === 3 && !mix.space)
        note(t, "noise", 8500, 0.04, 0.045);
      if (id === 3) {
        const pattern = [
          0,
          null,
          12,
          0,
          null,
          7,
          0,
          null,
          3,
          0,
          null,
          12,
          0,
          null,
          7,
          10,
        ];
        const key = pattern[s];
        if (key !== null && (!mix.busy || s % 2 === 0))
          melody(
            t,
            root * 2 * 2 ** (key / 12),
            period * 0.62,
            true,
            mix.brightness,
            s % 4 === 0,
            [3, 8, 11, 15].includes(s),
          );
      }
      if (id === 4 && [0, 3, 6, 8, 11, 14].includes(s)) {
        const key = [0, 7, 12, 15, 7, 12][[0, 3, 6, 8, 11, 14].indexOf(s)];
        const f = root * 4 * 2 ** (key / 12);
        melody(t, f, period * 1.3, false, mix.brightness, s % 4 === 0, false);
        note(t + period * 0.75, "sine", f * 2, 0.38, 0.055, undefined, lead);
      }
      const kick = groove.kick.includes(s);
      if (kick) {
        note(t, "sine", 160, 0.37, 0.95, 45);
        note(t, "noise", 3000, 0.027, 0.13);
        note(
          t + 0.045,
          "sine",
          root * (s === 14 ? 1.5 : 1),
          period * (id === 3 ? 0.86 : 1.65),
          0.55,
        );
      }
      if (id === 1 ? s === 8 : s === 4 || s === 12) {
        note(t, "triangle", 205, 0.15, 0.32, 135);
        for (let j = 0; j < 3; j++)
          note(t + j * 0.011, "noise", 1250, 0.16, 0.22);
      }
      if (groove.hat.includes(s))
        note(
          t,
          "noise",
          7100,
          id >= 2 && s % 4 === 2 ? 0.2 : 0.065,
          s % 4 === groove.accent ? 0.12 : 0.074,
        );
      if (
        [[0, 7, 14], [0, 6, 11], [2, 6, 11, 14], [], [2, 10]][id].includes(s)
      ) {
        const chord = bar === 2 || bar === 6 ? [0, 4, 7, 11] : [0, 3, 7, 10];
        for (const interval of chord)
          note(
            t,
            "triangle",
            root * 4 * 2 ** (interval / 12),
            id === 2 ? 0.29 : 1.24,
            0.084,
            undefined,
            lead,
          );
      }
      if (id < 3 && bar % 2 === 1 && [3, 6, 10, 14].includes(s)) {
        const f =
          root * 8 * 2 ** ([7, 3, 0, 10][[3, 6, 10, 14].indexOf(s)] / 12);
        note(t, "sine", f, 0.41, 0.11, undefined, lead);
        note(t + period * 0.75, "sine", f, 0.44, 0.04, undefined, lead);
      }
    }
  }
  schedule();
  const timer = setInterval(schedule, 40);
  return {
    start,
    starts,
    ctx,
    seed,
    handoff: options.handoff,
    position,
    bpm: () => 60 / period,
    read() {
      analyser.getByteFrequencyData(spectrum);
      return {
        spectrum,
        bpm: Math.round(60 / period),
        energy: input.energy,
        active: input.active,
      };
    },
    volume: (v) => master.gain.setTargetAtTime(v, ctx.currentTime, 0.015),
    stop() {
      voice.disconnect();
      analyser.disconnect();
      cleanup?.();
      clearInterval(timer);
      if (!options.ctx && ctx.state !== "closed") ctx.close();
    },
  };
}

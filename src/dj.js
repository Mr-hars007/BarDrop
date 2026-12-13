import bank from "./calls.json" with { type: "json" };
export const lines = bank;
const styleGroups = ["boom", "trap", "garage", "acid", "electro"];
export function reaction(hits, total, roasts, best = 1) {
  if (best === 5) return "combo";
  if (hits === total) return "clean";
  if (hits === total - 1) return "close";
  if (hits / total > 0.5) return "good";
  if (hits / total < 0.5 && roasts) return "roast";
  return "push";
}
export const verdict = (a, b) => (a === b ? "tie" : a > b ? "host" : "guest");
const previous = new Map();
export function pickClip(group) {
  const choices = bank[group]
    .map((text, i) => ({ text, url: "/host/" + group + i + ".mp3" }))
    .filter((clip) => clip.url !== previous.get(group));
  const chosen = choices[Math.floor(Math.random() * choices.length)];
  previous.set(group, chosen.url);
  return chosen;
}
export function intro(beat) {
  return pickClip(Math.random() < 0.58 ? styleGroups[beat] : "start");
}
export async function decode(ctx, clip) {
  const response = await fetch(clip.url);
  if (!response.ok) throw Error("Missing host audio");
  return {
    ...clip,
    buffer: await ctx.decodeAudioData(await response.arrayBuffer()),
  };
}
// Everything runs on the music clock. Short filtered delay taps decay before a verse.
export function playCall(ctx, clip, time, pulse, bus, available) {
  if (!clip || time < ctx.currentTime) return;
  const rate = Math.max(1, clip.buffer.duration / (available - 0.26));
  if (rate > 1.13) return;
  const voice = ctx.createBufferSource(),
    dry = ctx.createGain(),
    fx = ctx.createBiquadFilter();
  voice.buffer = clip.buffer;
  voice.playbackRate.value = rate;
  dry.gain.value = 0.95;
  fx.type = "highpass";
  fx.frequency.value = 95;
  voice.connect(fx).connect(dry).connect(bus);
  const delay = ctx.createDelay(),
    wet = ctx.createGain(),
    filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 3000;
  delay.delayTime.value = pulse * 0.375;
  wet.gain.value = 0.14;
  fx.connect(delay).connect(filter).connect(wet).connect(bus);
  voice.start(time);
}

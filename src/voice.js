// Normalized autocorrelation estimates the fundamental in the vocal range.
export function measure(buffer, rate) {
  let power = 0;
  for (const x of buffer) power += x * x;
  const rms = Math.sqrt(power / buffer.length);
  if (rms < 0.009) return { rms, hz: 0 };
  const end = Math.min(Math.floor(rate / 73), buffer.length >> 1);
  let peak = 0.63,
    period = 0,
    prev = -1;
  for (let lag = Math.floor(rate / 475); lag <= end; lag += 2) {
    let cross = 0,
      total = 0;
    for (let j = 0; j < buffer.length - end; j += 3) {
      const a = buffer[j],
        b = buffer[j + lag];
      cross += a * b;
      total += a * a + b * b;
    }
    const score = (2 * cross) / (total + 1e-9);
    if (score < prev && prev > peak) {
      period = lag - 2;
      peak = prev;
      if (peak > 0.93) break;
    }
    prev = score;
  }
  return { rms, hz: period ? rate / period : 0 };
}
export function tracker() {
  let floor = 0.006,
    mean = 0.01,
    last = -1,
    pace = 0,
    pitch = 165,
    energy = 0,
    heard = -10;
  const attacks = [];
  return (t, { rms, hz }) => {
    floor += (Math.min(rms, 0.025) - floor) * (rms < floor ? 0.15 : 0.005);
    const voiced = rms > Math.max(0.009, floor * 1.65);
    if (voiced) {
      heard = t;
      if (hz) pitch += 0.18 * (hz - pitch);
      if (rms > mean * 1.26 && t - last > 0.115) {
        attacks.push(t);
        last = t;
      }
    }
    while (attacks.length && t - attacks[0] > 2.5) attacks.shift();
    mean += 0.24 * (rms - mean);
    energy += 0.22 * ((voiced ? Math.min(1, rms * 8) : 0) - energy);
    pace += 0.13 * (Math.min(1, attacks.length / 12) - pace);
    // Predict the next accent only when the last three gaps are regular.
    const gaps = attacks
      .slice(-4)
      .map((time, i, a) => time - a[i - 1])
      .slice(1);
    const interval = gaps.reduce((sum, x) => sum + x, 0) / 3;
    const regular =
      gaps.length === 3 &&
      gaps.every((x) => Math.abs(x - interval) < interval * 0.28);
    const untilAccent = regular ? last + interval - t : Infinity;
    return {
      energy,
      pitch,
      pace,
      untilAccent,
      pause: t - heard,
      active: t - heard < 0.24,
    };
  };
}
// Use the known cue as a rough timing hint. No lyric prediction service.
export const longCue = (word) =>
  (word?.match(/[aeiouy]+/gi)?.length ?? 0) > 1 && word.length >= 5;
export function response(input, step, word, lookahead = 0) {
  const expected = Math.abs(input.untilAccent - lookahead) < 0.085;
  const recent = input.pause < 1.6;
  const space = step >= (longCue(word) ? 24 : 27);
  const busy = recent && input.pace > 0.58;
  return {
    rate: recent
      ? 1 + Math.max(-0.05, Math.min(0.055, (input.pace - 0.44) * 0.17))
      : 1,
    brightness: recent
      ? Math.min(1, Math.max(0, (input.pitch - 85) / 250))
      : 0.45,
    duck: space
      ? 0.27
      : expected
        ? 0.38
        : input.active
          ? 0.56 - 0.19 * input.energy
          : 1,
    answer: !expected && input.pause > 0.32 && recent && !space,
    busy,
    space,
  };
}
export function connectVoice(ctx, stream, onReading) {
  const source = ctx.createMediaStreamSource(stream),
    meter = ctx.createAnalyser();
  meter.fftSize = 2048;
  source.connect(meter); // Never connect microphone samples to the speakers.
  const samples = new Float32Array(meter.fftSize),
    read = tracker();

  const timer = setInterval(() => {
    meter.getFloatTimeDomainData(samples);
    onReading(read(ctx.currentTime, measure(samples, ctx.sampleRate)));
  }, 40);
  return () => {
    clearInterval(timer);
    source.disconnect();
  };
}

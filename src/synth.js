// Resonant bass with portamento, and a detuned electronic pluck.
export function synth(ctx, bus) {
  let previous = 110;
  return (time, frequency, duration, acid, brightness, accent, slide) => {
    const filter = ctx.createBiquadFilter(),
      gain = ctx.createGain();
    filter.type = "lowpass";
    filter.Q.value = acid ? 12 : 3;
    const cutoff = (acid ? 740 : 1400) + (accent ? 950 : 0) + 2100 * brightness;
    filter.frequency.setValueAtTime(cutoff, time);
    filter.frequency.exponentialRampToValueAtTime(
      acid ? 155 : 420,
      time + duration * 0.91,
    );
    filter.connect(gain).connect(bus);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(
      (acid ? 0.15 : 0.084) * (accent ? 1.25 : 1),
      time + 0.008,
    );
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    for (const cents of acid ? [0] : [-8, 8]) {
      const osc = ctx.createOscillator();
      osc.type = acid ? "sawtooth" : "triangle";
      osc.detune.value = cents;
      osc.frequency.setValueAtTime(slide ? previous : frequency, time);
      osc.frequency.exponentialRampToValueAtTime(frequency, time + 0.075);
      osc.connect(filter);
      osc.start(time);
      osc.stop(time + duration);
    }
    previous = frequency;
  };
}

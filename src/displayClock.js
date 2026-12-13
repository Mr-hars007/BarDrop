// Smooth the audio clock's discrete sample blocks without accumulating drift.
export function displayClock() {
  let last, shown;
  return (time, raw, bpm) => {
    const delta = time - last;
    if (last === undefined || delta > 90 || Math.abs(raw - shown) > 0.25)
      shown = raw;
    else {
      const predicted = shown + (delta * bpm) / 60000;
      shown = Math.max(
        shown,
        predicted + (raw - predicted) * (1 - Math.exp(-delta / 48)),
      );
    }
    last = time;
    return shown;
  };
}

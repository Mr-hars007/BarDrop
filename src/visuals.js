// Mirrored side panels leave the verse readable. Four directions and six
// densities per scene. Switch on a phrase boundary, fade on either side.
export function drawScene(c, w, h, p, seed, ink, spectrum, energy) {
  // Put the mirrored artwork above and below the cue in tall viewports.
  if (h > w * 1.1) {
    c.save();
    c.translate(w, 0);
    c.rotate(Math.PI / 2);
    drawScene(c, h, w, p, seed, ink, spectrum, energy);
    c.restore();
    return;
  }
  const phase = Math.max(p, 0),
    section = Math.floor(phase / 16);
  const scene = (seed + section * 37) % 240,
    style = scene % 10;
  const variant = Math.floor(scene / 10),
    density = variant % 6;
  const n = 16 + density * 4;
  const t = p * (variant % 12 >= 6 ? -1 : 1) * (variant >= 12 ? 0.34 : 0.19);
  const tau = Math.PI * 2,
    { sin, cos, abs } = Math;
  const beat = Math.exp(-5 * (p - Math.floor(p)));
  const fade = section
    ? Math.min(1, (phase % 16) * 2, (16 - (phase % 16)) * 2)
    : Math.min(1, (16 - (phase % 16)) * 2);
  const radius = Math.min(0.31 * w, 0.9 * h);
  for (const direction of [1, -1]) {
    c.save();
    c.translate(direction === 1 ? 0 : w, h * 0.5);
    c.scale(direction, 1);
    const grad = c.createLinearGradient(0, 0, w * 0.4, 0);
    grad.addColorStop(0, ink);
    grad.addColorStop(0.5, ink + "80");
    grad.addColorStop(1, ink + "00");
    c.strokeStyle = c.fillStyle = grad;
    c.lineWidth = 1.25;
    for (let i = 0; i < n; i++) {
      const u = i / n,
        a = t + u * tau,
        b = spectrum[i + 1] / 255;
      const z = (u + t * 0.22 + 1000) % 1,
        r = radius * (0.94 + 0.06 * beat + 0.12 * energy);
      c.globalAlpha = fade * (0.33 + 0.46 * b);
      c.beginPath();
      switch (style) {
        case 0: // level meters
          for (let j = 0; j < 3 + Math.floor(b * 17); j++)
            for (const sign of [1, -1])
              c.rect(
                u * r,
                (sign * j * h) / 38,
                (r / n) * 0.65,
                (sign * h) / 58,
              );
          c.fill();
          break;
        case 1: // nested polygon tunnel
          for (let k = 0; k <= 5 + density; k++) {
            const q = t + z * 1.4 + (k * tau) / (5 + density);
            c.lineTo(0.07 * w + z * r * cos(q), z * r * sin(q));
          }
          break;
        case 2: // orbit
          c.ellipse(w * 0.05, 0, r * 0.82, r * (0.1 + 0.16 * b), a, 0, tau);
          break;
        case 3: // streaks
          for (let j = 0; j < 7; j++) {
            const f = a + j * 2.4,
              d = (z + j * 0.145) % 1;
            c.moveTo(d * r * cos(f), d * r * sin(f));
            c.lineTo(
              (d + 0.04 + 0.09 * b) * r * cos(f),
              (d + 0.04 + 0.09 * b) * r * sin(f),
            );
          }
          break;
        case 4: // horizon
          c.moveTo(0, (u - 0.5) * h * 2);
          c.lineTo(0.35 * w, 0);
          c.moveTo(r * z * z, -h);
          c.lineTo(r * z * z, h);
          break;
        case 5: // op art
          c.moveTo(0, (u - 0.5) * h * 1.5);
          c.bezierCurveTo(
            r * 0.6,
            h * sin(a),
            r * 0.3,
            h * cos(t - u),
            w * 0.43,
            (u - 0.5) * h,
          );
          break;
        case 6: // dot matrix
          for (let j = 0; j < 18; j++) {
            const x = u * r,
              y = ((j - 8.5) * h) / 17,
              size = (((2 + sin(a + j * 0.48)) * r) / n) * 0.19 * (0.6 + b);
            c.moveTo(x + size, y);
            c.arc(x, y, size, 0, tau);
          }
          c.fill();
          break;
        case 7: // broken record
          c.arc(0, 0, (u + 0.04) * r, t + sin(u * 13), t + sin(u * 13) + 4.5);
          break;
        case 8: // chevrons
          c.moveTo(z * r, -h * 0.55);
          c.lineTo(z * r - r * 0.26, 0);
          c.lineTo(z * r, h * 0.55);
          break;
        case 9: // braided waves
          for (let j = 0; j <= 72; j++) {
            const v = j / 72;
            c.lineTo(
              v * w * 0.41,
              h *
                (0.3 * sin(v * 7 + t * 3 + u * 2) +
                  0.09 * cos(v * 20 + t + u * 4) +
                  0.2 * (u - 0.5)),
            );
          }
      }
      if (style !== 0 && style !== 6) c.stroke();
    }
    c.restore();
  }
}

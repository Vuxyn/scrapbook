// Pure math — no three.js, easy to unit-test.

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (a, b, x) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/**
 * Side profile of one leaf while it turns around the spine.
 *
 * t         0 = lying on the right, 1 = lying on the left
 * velocity  progress per second (framer-motion's getVelocity()). The tip lags
 *           behind the spine in proportion to it, which is what makes the
 *           paper feel like it has weight and air resistance.
 * stiffness >1 for covers (they bend less)
 *
 * Writes (x, y) for every column into `out` (length (segments + 1) * 2).
 * Paper never stretches: every segment keeps the same length.
 */
export function pageProfile(out, { segments, width, t, velocity = 0, stiffness = 1 }) {
  const seg = width / segments;
  const base = Math.PI * t;
  const lag = clamp(velocity * 0.2, -0.85, 0.85) / stiffness; // dynamic drag
  const arch = (Math.sin(Math.PI * t) * 0.5) / stiffness; // resting droop
  let x = 0;
  let y = 0;
  out[0] = 0;
  out[1] = 0;
  for (let i = 1; i <= segments; i++) {
    const u = (i - 0.5) / segments; // 0 at the spine, 1 at the tip
    const theta = clamp(base - (lag + arch) * Math.pow(u, 1.35), 0, Math.PI);
    x += Math.cos(theta) * seg;
    y += Math.sin(theta) * seg;
    out[i * 2] = x;
    out[i * 2 + 1] = y;
  }
  return out;
}

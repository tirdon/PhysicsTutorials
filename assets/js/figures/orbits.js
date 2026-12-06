// An orbit beside its effective potential. The planet starts at r = 1 moving
// sideways; its energy line meets V_eff(r) at the turning points r_min, r_max.
import { stage, clear, palette, controls, buttons, readout, loop, fixed } from "../lab.js";

let app; // animation loop, created at the end of the module

const orbitView = stage(document.getElementById("fig-orbit"), () => app?.redraw());
const potentialView = stage(document.getElementById("fig-potential"), () => app?.redraw());

const params = controls(document.getElementById("fig-orbits-controls"), {
  speed: { label: "Launch speed v₀ / v_circ", min: 0.5, max: 1.5, step: 0.01, value: 0.85, format: fixed(2) },
}, () => restart());
const [playButton] = buttons(document.getElementById("fig-orbits-buttons"), [
  { label: "Pause", primary: true, onClick: () => {} },
]);
const show = readout(document.getElementById("fig-orbits-readout"), {
  e: "Eccentricity e", rmin: "r_min", rmax: "r_max", period: "Period T",
});

let pos;
let vel;
let path;

function constants() {
  const v0 = params.values.speed;
  const L = v0; // r₀ = 1, launched perpendicular to the radius
  const E = 0.5 * v0 * v0 - 1;
  const e = Math.sqrt(Math.max(0, 1 + 2 * E * L * L));
  const p = L * L;
  return { L, E, e, rmin: p / (1 + e), rmax: e < 1 ? p / (1 - e) : Infinity, a: E < 0 ? -1 / (2 * E) : Infinity };
}

function restart() {
  pos = { x: 1, y: 0 };
  vel = { x: 0, y: params.values.speed };
  path = [];
  app?.redraw();
}

function tick(dt) {
  let remaining = dt * 1.6;
  while (remaining > 0) {
    const r = Math.hypot(pos.x, pos.y);
    if (r > 12) return;
    const h = Math.min(remaining, 0.004 * r ** 1.5);
    const kick = () => {
      const r3 = Math.hypot(pos.x, pos.y) ** 3;
      vel.x -= (0.5 * h * pos.x) / r3;
      vel.y -= (0.5 * h * pos.y) / r3;
    };
    kick();
    pos.x += h * vel.x;
    pos.y += h * vel.y;
    kick();
    remaining -= h;
  }
  path.push([pos.x, pos.y]);
  if (path.length > 900) path.shift();
}

function draw() {
  const colors = palette();
  const { L, E, e, rmin, rmax, a } = constants();

  // Orbit, with the star at the origin (a focus)
  const { ctx, size } = orbitView;
  clear(orbitView, colors);
  // Fit the whole ellipse: it spans 2a along x. r₀ = 1 is the far point when
  // v₀ < v_circ and the near point when v₀ > v_circ, so shift the star accordingly.
  const bound = Number.isFinite(rmax);
  const scale = (Math.min(size.w, size.h) * 0.44) / (bound ? Math.max(a, 0.5) : 2);
  const centre = bound ? (params.values.speed < 1 ? (rmax - rmin) / 2 : (rmin - rmax) / 2) : -0.6;
  const ox = size.w / 2 - centre * scale;
  const oy = size.h / 2;
  ctx.strokeStyle = colors.grid;
  for (const r of [rmin, rmax]) {
    if (!Number.isFinite(r)) continue;
    ctx.setLineDash([3, 5]);
    ctx.beginPath();
    ctx.arc(ox, oy, r * scale, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  ctx.strokeStyle = colors.a2;
  ctx.lineWidth = 2;
  ctx.beginPath();
  path.forEach(([x, y], i) => (i ? ctx.lineTo(ox + x * scale, oy - y * scale) : ctx.moveTo(ox + x * scale, oy - y * scale)));
  ctx.stroke();
  ctx.fillStyle = colors.a3;
  ctx.beginPath();
  ctx.arc(ox, oy, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colors.a1;
  ctx.beginPath();
  ctx.arc(ox + pos.x * scale, oy - pos.y * scale, 6, 0, Math.PI * 2);
  ctx.fill();

  // Effective potential V_eff(r) = L²/2r² − 1/r and the energy line
  const pv = potentialView;
  const c = pv.ctx;
  clear(pv, colors);
  const pad = { l: 36, r: 12, t: 14, b: 26 };
  const w = pv.size.w - pad.l - pad.r;
  const h = pv.size.h - pad.t - pad.b;
  const rMax = 4;
  const vLo = -2.2;
  const vHi = 0.8;
  const X = (r) => pad.l + (r / rMax) * w;
  const Y = (v) => pad.t + ((vHi - Math.max(vLo, Math.min(vHi, v))) / (vHi - vLo)) * h;
  c.strokeStyle = colors.grid;
  c.beginPath();
  c.moveTo(pad.l, Y(0)); c.lineTo(pad.l + w, Y(0));
  c.moveTo(pad.l, pad.t); c.lineTo(pad.l, pad.t + h);
  c.stroke();
  c.fillStyle = colors.muted;
  c.font = "11px system-ui, sans-serif";
  c.fillText("V_eff(r)", pad.l + 6, pad.t + 10);
  c.fillText("r →", pad.l + w - 24, Y(0) - 6);
  c.fillText("0", pad.l - 14, Y(0) + 4);

  c.strokeStyle = colors.ink;
  c.lineWidth = 2;
  c.beginPath();
  for (let i = 1; i <= 400; i++) {
    const r = (i / 400) * rMax;
    const v = (L * L) / (2 * r * r) - 1 / r;
    i === 1 ? c.moveTo(X(r), Y(v)) : c.lineTo(X(r), Y(v));
  }
  c.stroke();

  // Energy line between the turning points
  c.strokeStyle = colors.a1;
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(X(rmin), Y(E));
  c.lineTo(X(Math.min(rmax, rMax)), Y(E));
  c.stroke();
  const r = Math.hypot(pos.x, pos.y);
  c.fillStyle = colors.a1;
  c.beginPath();
  c.arc(X(Math.min(r, rMax)), Y(E), 6, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = colors.muted;
  c.setLineDash([3, 4]);
  c.beginPath();
  c.moveTo(X(Math.min(r, rMax)), Y(E));
  c.lineTo(X(Math.min(r, rMax)), Y((L * L) / (2 * r * r) - 1 / r));
  c.stroke();
  c.setLineDash([]);
  c.fillStyle = colors.muted;
  c.fillText("E", pad.l + w - 12, Y(E) - 6);

  show({
    e: e.toFixed(3),
    rmin: rmin.toFixed(3),
    rmax: Number.isFinite(rmax) ? rmax.toFixed(3) : "∞",
    period: Number.isFinite(a) ? (2 * Math.PI * a ** 1.5).toFixed(2) : "∞",
  });
}

restart();
app = loop({ tick, draw, canvas: orbitView.canvas, button: playButton });

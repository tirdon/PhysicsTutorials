// Measuring the largest Lyapunov exponent of the Lorenz system.
// Top: separation of a freely evolving pair (log scale) — exponential growth,
// then saturation at the size of the attractor. Bottom: Benettin's running
// estimate, which renormalises a second pair back to d₀ every τ.
import { stage, palette, controls, buttons, readout, loop, rk4, Trace, fixed, sci } from "../lab.js";

let app; // animation loop, created at the end of the module

const sepView = stage(document.getElementById("fig-separation"), () => app?.redraw());
const lamView = stage(document.getElementById("fig-lambda"), () => app?.redraw());
const sepTrace = new Trace(sepView, { series: ["a1"], capacity: 600, yMin: 1e-9, yMax: 100, log: true, label: "free pair: separation |Δr| (log scale)" });
const lamTrace = new Trace(lamView, { series: ["a2"], capacity: 600, yMin: -1.5, yMax: 1.5, label: "Benettin estimate of λ" });

const params = controls(document.getElementById("fig-lyapunov-controls"), {
  rho: { label: "ρ (σ = 10, β = 8/3)", min: 10, max: 60, step: 0.5, value: 28, format: fixed(1) },
}, () => restart());
const [playButton] = buttons(document.getElementById("fig-lyapunov-buttons"), [
  { label: "Pause", primary: true, onClick: () => {} },
  { label: "Restart", onClick: () => restart() },
]);
const show = readout(document.getElementById("fig-lyapunov-readout"), {
  t: "Time t", sep: "Free-pair separation", lambda: "λ estimate", horizon: "Horizon ln(1/d₀)/λ",
});

const D0 = 1e-8;
const H = 0.005;
const TAU = 0.5;
let base;
let free;
let shadow;
let t;
let sinceRenorm;
let logSum;
let lambda;

const f = ([x, y, z]) => [10 * (y - x), x * (params.values.rho - z) - y, x * y - (8 / 3) * z];

function restart() {
  // Start on the attractor: discard a transient first.
  base = new Float64Array([1, 1, 1]);
  for (let i = 0; i < 4000; i++) rk4(f, base, 0, H);
  free = new Float64Array([base[0] + D0, base[1], base[2]]);
  shadow = new Float64Array(free);
  t = 0;
  sinceRenorm = 0;
  logSum = 0;
  lambda = NaN;
  sepTrace.reset();
  lamTrace.reset();
  app?.redraw();
}

const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

function tick(dt) {
  if (t > 300) return;
  let steps = Math.round((dt * 2.5) / H);
  while (steps-- > 0) {
    rk4(f, base, t, H);
    rk4(f, free, t, H);
    rk4(f, shadow, t, H);
    t += H;
    sinceRenorm += H;
    if (sinceRenorm >= TAU) {
      sinceRenorm = 0;
      const d = distance(base, shadow);
      logSum += Math.log(d / D0);
      lambda = logSum / t;
      for (let k = 0; k < 3; k++) shadow[k] = base[k] + ((shadow[k] - base[k]) * D0) / d;
    }
  }
  sepTrace.push(Math.max(distance(base, free), 1e-12));
  lamTrace.push(Number.isFinite(lambda) ? lambda : 0);
}

function draw() {
  const colors = palette();
  sepTrace.draw(colors);
  lamTrace.draw(colors);
  // Reference line at the textbook value for ρ = 28
  if (params.values.rho === 28) {
    const { ctx, size } = lamView;
    const pad = { l: 44, r: 12, t: 12, b: 22 };
    const y = pad.t + (size.h - pad.t - pad.b) * ((1.5 - 0.906) / 3);
    ctx.strokeStyle = colors.a3;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(pad.l, y);
    ctx.lineTo(size.w - pad.r, y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = colors.a3;
    ctx.font = "11px system-ui, sans-serif";
    ctx.fillText("λ ≈ 0.906", size.w - pad.r - 64, y - 6);
  }
  show({
    t: t.toFixed(1),
    sep: sci(distance(base, free), 1),
    lambda: Number.isFinite(lambda) ? lambda.toFixed(3) : "–",
    horizon: Number.isFinite(lambda) && lambda > 0 ? (Math.log(1 / D0) / lambda).toFixed(1) : "–",
  });
}

restart();
app = loop({ tick, draw, canvas: sepView.canvas, button: playButton });

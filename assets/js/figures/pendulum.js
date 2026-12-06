// Exact pendulum (RK4) beside its small-angle approximation, and the
// exact period T/T₀ = 1 / AGM(1, cos(θ₀/2)) as a function of amplitude.
import { stage, clear, palette, controls, buttons, readout, loop, rk4 } from "../lab.js";

let app; // animation loop, created at the end of the module

const swingView = stage(document.getElementById("fig-swing"), () => app?.redraw());
const periodView = stage(document.getElementById("fig-period"), () => app?.redraw());

export function agm(a, b) {
  while (Math.abs(a - b) > 1e-15 * a) [a, b] = [(a + b) / 2, Math.sqrt(a * b)];
  return a;
}
const ratio = (theta0) => 1 / agm(1, Math.cos(theta0 / 2));
const series = (theta0) => 1 + theta0 ** 2 / 16 + (11 * theta0 ** 4) / 3072;

const params = controls(document.getElementById("fig-pendulum-controls"), {
  amplitude: { label: "Amplitude θ₀", min: 1, max: 179, step: 1, value: 60, format: (v) => `${v}°` },
}, () => restart());

const [playButton] = buttons(document.getElementById("fig-pendulum-buttons"), [
  { label: "Pause", primary: true, onClick: () => {} },
  { label: "Release again", onClick: () => restart() },
]);
const show = readout(document.getElementById("fig-pendulum-readout"), {
  exact: "Exact T/T₀", approx: "Series to θ₀⁴", lag: "Swings until half a period behind",
});

const RATE = 2.4; // ω₀·t advanced per second of real time
let state;
let t;

function restart() {
  state = new Float64Array([(params.values.amplitude * Math.PI) / 180, 0]);
  t = 0;
  app?.redraw();
}

function tick(dt) {
  let remaining = dt * RATE;
  while (remaining > 1e-9) {
    const h = Math.min(remaining, 0.005);
    rk4(([theta, omega]) => [omega, -Math.sin(theta)], state, t, h);
    t += h;
    remaining -= h;
  }
}

function drawPendulum(ctx, colors, x, y, length, theta, tone, label) {
  const bx = x + length * Math.sin(theta);
  const by = y + length * Math.cos(theta);
  ctx.strokeStyle = colors.grid;
  ctx.setLineDash([3, 5]);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y + length + 12);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = colors.ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(bx, by);
  ctx.stroke();
  ctx.fillStyle = tone;
  ctx.beginPath();
  ctx.arc(bx, by, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colors.ink;
  ctx.beginPath();
  ctx.arc(x, y, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = colors.muted;
  ctx.font = "12px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText(label, x, 20);
  ctx.textAlign = "left";
}

function draw() {
  const colors = palette();
  const theta0 = (params.values.amplitude * Math.PI) / 180;

  const { ctx, size } = swingView;
  clear(swingView, colors);
  const length = Math.min(size.h * 0.36, size.w * 0.2);
  const y = size.h * 0.46;
  drawPendulum(ctx, colors, size.w * 0.27, y, length, state[0], colors.a1, "exact: sin θ");
  drawPendulum(ctx, colors, size.w * 0.73, y, length, theta0 * Math.cos(t), colors.a2, "small-angle: θ");

  // Period against amplitude
  const p = periodView;
  clear(p, colors);
  const pad = { l: 40, r: 14, t: 14, b: 28 };
  const w = p.size.w - pad.l - pad.r;
  const h = p.size.h - pad.t - pad.b;
  const X = (deg) => pad.l + (deg / 180) * w;
  const Y = (value) => pad.t + h - ((value - 1) / 3) * h;
  const c = p.ctx;
  c.strokeStyle = colors.grid;
  c.fillStyle = colors.muted;
  c.font = "11px system-ui, sans-serif";
  c.lineWidth = 1;
  for (let v = 1; v <= 4; v += 0.5) {
    c.beginPath(); c.moveTo(pad.l, Y(v)); c.lineTo(pad.l + w, Y(v)); c.stroke();
    c.textAlign = "right";
    c.fillText(v.toFixed(1), pad.l - 6, Y(v) + 4);
  }
  c.textAlign = "center";
  for (let d = 0; d <= 180; d += 30) c.fillText(`${d}°`, X(d), p.size.h - 8);
  c.textAlign = "left";
  c.fillText("T / T₀", pad.l + 6, pad.t + 12);

  const curve = (fn, tone, dash) => {
    c.strokeStyle = tone;
    c.lineWidth = 2;
    c.setLineDash(dash);
    c.beginPath();
    for (let d = 0.5; d <= 179.5; d += 0.5) {
      const v = Math.min(fn((d * Math.PI) / 180), 4.2);
      d === 0.5 ? c.moveTo(X(d), Y(v)) : c.lineTo(X(d), Y(v));
    }
    c.stroke();
    c.setLineDash([]);
  };
  curve(() => 1, colors.a2, [4, 5]);
  curve(series, colors.a3, [6, 4]);
  curve(ratio, colors.a1, []);
  c.fillStyle = colors.a1;
  c.beginPath();
  c.arc(X(params.values.amplitude), Y(Math.min(ratio(theta0), 4)), 5, 0, Math.PI * 2);
  c.fill();

  const exact = ratio(theta0);
  show({
    exact: exact.toFixed(4),
    approx: series(theta0).toFixed(4),
    lag: exact - 1 > 1e-9 ? (0.5 / (exact - 1)).toFixed(1) : "∞",
  });
}

restart();
app = loop({ tick, draw, canvas: swingView.canvas, button: playButton });

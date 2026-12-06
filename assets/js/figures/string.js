// A plucked string solved with the leapfrog scheme at a chosen Courant number,
// drawn over the exact d'Alembert solution. Above C = 1 the scheme blows up.
import { stage, clear, palette, controls, buttons, readout, loop, fixed, sci } from "../lab.js";

let app; // animation loop, created at the end of the module

const view = stage(document.getElementById("fig-string"), () => app?.redraw());

const params = controls(document.getElementById("fig-string-controls"), {
  courant: { label: "Courant number C = cΔt/Δx", min: 0.2, max: 1.1, step: 0.01, value: 0.9, format: fixed(2) },
  shape: { label: "Initial shape", value: "narrow", options: { broad: "Broad Gaussian", narrow: "Narrow Gaussian", square: "Square pulse" } },
}, () => restart());

const [playButton] = buttons(document.getElementById("fig-string-buttons"), [
  { label: "Pause", primary: true, onClick: () => {} },
  { label: "Pluck again", onClick: () => restart() },
]);
const show = readout(document.getElementById("fig-string-readout"), {
  steps: "Time steps", peak: "Largest |y|", status: "Scheme",
});

const N = 160; // cells; the string runs from x = 0 to x = 1, fixed at both ends
const dx = 1 / N;
let y;
let prev;
let time;
let steps;
let carry = 0;

function initial(x) {
  switch (params.values.shape) {
    case "broad": return Math.exp(-(((x - 0.3) / 0.08) ** 2));
    case "square": return Math.abs(x - 0.3) < 0.06 ? 1 : 0;
    default: return Math.exp(-(((x - 0.3) / 0.025) ** 2));
  }
}

// Exact solution with fixed ends: odd, 2-periodic extension of the initial shape.
function exact(x, t) {
  const f = (s) => {
    const u = ((s % 2) + 2) % 2;
    return u <= 1 ? initial(u) : -initial(2 - u);
  };
  return 0.5 * (f(x - t) + f(x + t));
}

function restart() {
  const C = params.values.courant;
  y = new Float64Array(N + 1);
  prev = new Float64Array(N + 1);
  for (let j = 1; j < N; j++) prev[j] = initial(j * dx);
  // First step for a string released from rest: y¹ = y⁰ + ½C²δ²y⁰
  for (let j = 1; j < N; j++) y[j] = prev[j] + 0.5 * C * C * (prev[j + 1] - 2 * prev[j] + prev[j - 1]);
  time = C * dx;
  steps = 1;
  carry = 0;
  app?.redraw();
}

function tick(dt) {
  const C = params.values.courant;
  const next = new Float64Array(N + 1);
  carry += (dt * 0.25) / (C * dx); // the pulse crosses the string in about four seconds
  while (carry >= 1) {
    carry -= 1;
    if (Math.max(...y.map(Math.abs)) > 1e6) return;
    for (let j = 1; j < N; j++) next[j] = 2 * y[j] - prev[j] + C * C * (y[j + 1] - 2 * y[j] + y[j - 1]);
    prev.set(y);
    y.set(next);
    time += C * dx;
    steps++;
  }
}

function draw() {
  const colors = palette();
  const { ctx, size } = view;
  clear(view, colors);
  const pad = 24;
  const X = (x) => pad + x * (size.w - 2 * pad);
  const mid = size.h / 2;
  const amp = size.h * 0.36;
  const Y = (v) => mid - Math.max(-1.3, Math.min(1.3, v)) * amp;

  ctx.strokeStyle = colors.grid;
  ctx.beginPath();
  ctx.moveTo(X(0), mid);
  ctx.lineTo(X(1), mid);
  ctx.stroke();
  ctx.fillStyle = colors.muted;
  ctx.fillRect(X(0) - 4, mid - 26, 4, 52);
  ctx.fillRect(X(1), mid - 26, 4, 52);

  ctx.strokeStyle = colors.muted;
  ctx.setLineDash([5, 5]);
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let i = 0; i <= 600; i++) {
    const x = i / 600;
    const v = exact(x, time);
    i ? ctx.lineTo(X(x), Y(v)) : ctx.moveTo(X(x), Y(v));
  }
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = colors.a1;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let j = 0; j <= N; j++) j ? ctx.lineTo(X(j * dx), Y(y[j])) : ctx.moveTo(X(0), Y(y[0]));
  ctx.stroke();

  ctx.font = "12px system-ui, sans-serif";
  ctx.fillText("dashed: exact solution · orange: finite differences", pad, size.h - 10);

  const peak = Math.max(...y.map(Math.abs));
  const C = params.values.courant;
  show({
    steps: String(steps),
    peak: sci(peak, 2),
    status: C > 1 ? (peak > 2 ? "unstable: blowing up" : "unstable (C > 1)") : C === 1 ? "stable, exact at C = 1" : "stable",
  });
}

restart();
app = loop({ tick, draw, canvas: view.canvas, button: playButton });

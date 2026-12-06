// Four integrators on the harmonic oscillator x'' = −x, side by side in phase space.
import { stage, clear, palette, controls, buttons, readout, loop, Trace, fixed } from "../lab.js";

let app; // animation loop, created at the end of the module

const view = stage(document.getElementById("fig-phase"), () => app?.redraw());
const energyView = stage(document.getElementById("fig-energy"), () => app?.redraw());
const trace = new Trace(energyView, {
  series: ["a1", "a2", "a3", "ink"], capacity: 400, yMin: 0, yMax: 2.5, label: "energy E / E₀ against step number",
});

const METHODS = [
  {
    name: "Euler", color: "a1",
    step(s, h) { const a = -s.x; s.x += h * s.v; s.v += h * a; },
  },
  {
    name: "Symplectic Euler", color: "a2",
    step(s, h) { s.v -= h * s.x; s.x += h * s.v; },
  },
  {
    name: "Velocity Verlet", color: "a3",
    step(s, h) { s.v -= 0.5 * h * s.x; s.x += h * s.v; s.v -= 0.5 * h * s.x; },
  },
  {
    name: "RK4", color: "ink",
    step(s, h) {
      const f = (x, v) => [v, -x];
      const k1 = f(s.x, s.v);
      const k2 = f(s.x + 0.5 * h * k1[0], s.v + 0.5 * h * k1[1]);
      const k3 = f(s.x + 0.5 * h * k2[0], s.v + 0.5 * h * k2[1]);
      const k4 = f(s.x + h * k3[0], s.v + h * k3[1]);
      s.x += (h / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]);
      s.v += (h / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
    },
  },
];

const params = controls(document.getElementById("fig-integrators-controls"), {
  h: { label: "Step size h·ω", min: 0.05, max: 1, step: 0.05, value: 0.3, format: fixed(2) },
  pace: { label: "Steps per second", min: 2, max: 60, step: 1, value: 12 },
}, (key) => (key === "h" ? restart() : null));

const [playButton] = buttons(document.getElementById("fig-integrators-buttons"), [
  { label: "Pause", primary: true, onClick: () => {} },
  { label: "Restart", onClick: () => restart() },
]);
const show = readout(document.getElementById("fig-integrators-readout"),
  Object.fromEntries([["n", "Steps"], ...METHODS.map((m, i) => [i, `${m.name} E/E₀`])]));

let states;
let trails;
let steps;
let clock = 0;

function restart() {
  states = METHODS.map(() => ({ x: 1, v: 0 }));
  trails = METHODS.map(() => [[1, 0]]);
  steps = 0;
  trace.reset();
  trace.push(1, 1, 1, 1);
  app?.redraw();
}

function tick(dt) {
  clock += dt * params.values.pace;
  while (clock >= 1) {
    clock -= 1;
    if (steps >= 2000) continue;
    METHODS.forEach((m, i) => {
      m.step(states[i], params.values.h);
      trails[i].push([states[i].x, states[i].v]);
      if (trails[i].length > 400) trails[i].shift();
    });
    steps++;
    trace.push(...states.map((s) => s.x * s.x + s.v * s.v));
  }
}

function draw() {
  const colors = palette();
  const { ctx, size } = view;
  clear(view, colors);
  const cx = size.w / 2;
  const cy = size.h / 2;
  const r = Math.min(size.w, size.h) * 0.3;

  ctx.strokeStyle = colors.grid;
  ctx.beginPath();
  ctx.moveTo(0, cy); ctx.lineTo(size.w, cy);
  ctx.moveTo(cx, 0); ctx.lineTo(cx, size.h);
  ctx.stroke();
  ctx.strokeStyle = colors.muted;
  ctx.setLineDash([4, 6]);
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  METHODS.forEach((m, i) => {
    ctx.strokeStyle = colors[m.color];
    ctx.fillStyle = colors[m.color];
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    trails[i].forEach(([x, v], j) => (j ? ctx.lineTo(cx + x * r, cy - v * r) : ctx.moveTo(cx + x * r, cy - v * r)));
    ctx.stroke();
    const [x, v] = trails[i][trails[i].length - 1];
    ctx.beginPath();
    ctx.arc(cx + x * r, cy - v * r, 5, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.font = "12px system-ui, sans-serif";
  ctx.fillStyle = colors.muted;
  ctx.fillText("x →", size.w - 34, cy - 8);
  ctx.fillText("v ↑", cx + 8, 16);
  ctx.fillText("dashed: exact orbit", 12, size.h - 12);

  trace.draw(colors);
  show(Object.fromEntries([["n", String(steps)], ...states.map((s, i) => [i, (s.x * s.x + s.v * s.v).toFixed(4)])]));
}

restart();
app = loop({ tick, draw, canvas: view.canvas, button: playButton });

// The Metropolis algorithm one move at a time on a small Ising lattice.
// Each step highlights the candidate spin and its neighbours and reports
// ΔE, the acceptance probability, and the decision.
import { stage, clear, palette, controls, buttons, readout, loop, fixed } from "../lab.js";

let app; // animation loop, created at the end of the module

const TC = 2 / Math.log(1 + Math.SQRT2);
const L = 24;
const view = stage(document.getElementById("fig-lattice"), () => app?.redraw());

const params = controls(document.getElementById("fig-metropolis-controls"), {
  temperature: { label: "Temperature T (J = k = 1)", min: 0.5, max: 5, step: 0.01, value: 2.27, format: (v) => `${v.toFixed(2)} · T/T_c ${(v / TC).toFixed(2)}` },
}, () => app.redraw());

let running = false;
const [, , , runButton] = buttons(document.getElementById("fig-metropolis-buttons"), [
  { label: "One move", primary: true, onClick: () => { run(false); move(); app.redraw(); } },
  { label: "One sweep", onClick: () => { run(false); for (let i = 0; i < L * L; i++) move(); app.redraw(); } },
  { label: "Randomise", onClick: () => { randomise(); app.redraw(); } },
  { label: "Run", onClick: () => run(!running) },
]);
function run(on) {
  running = on;
  runButton.textContent = running ? "Stop" : "Run";
  running ? app.play() : app.pause();
  app.redraw();
}

const show = readout(document.getElementById("fig-metropolis-readout"), {
  sum: "Neighbour sum Σs_j", dE: "ΔE = 2sΣs_j", p: "Accept with p", result: "Decision", m: "Magnetisation m", moves: "Moves",
});

const spins = new Int8Array(L * L);
let last = null;
let moves = 0;

function randomise() {
  for (let i = 0; i < spins.length; i++) spins[i] = Math.random() < 0.5 ? 1 : -1;
  last = null;
  moves = 0;
}

const neighbours = (i) => {
  const x = i % L;
  const y = (i / L) | 0;
  return [y * L + ((x + 1) % L), y * L + ((x + L - 1) % L), ((y + 1) % L) * L + x, ((y + L - 1) % L) * L + x];
};

function move() {
  const i = (Math.random() * spins.length) | 0;
  const s = spins[i];
  const sum = neighbours(i).reduce((total, j) => total + spins[j], 0);
  const dE = 2 * s * sum;
  const p = dE <= 0 ? 1 : Math.exp(-dE / params.values.temperature);
  const accepted = Math.random() < p;
  if (accepted) spins[i] = -s;
  last = { i, sum, dE, p, accepted };
  moves++;
}

function tick() {
  for (let k = 0; k < L * L; k++) move();
}

function draw() {
  const colors = palette();
  const { ctx, size } = view;
  clear(view, colors);
  const cell = size.w / L;
  ctx.fillStyle = colors.a1;
  for (let i = 0; i < spins.length; i++) {
    if (spins[i] > 0) ctx.fillRect((i % L) * cell, ((i / L) | 0) * cell, cell + 0.5, cell + 0.5);
  }
  ctx.strokeStyle = colors.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let k = 1; k < L; k++) {
    ctx.moveTo(k * cell, 0); ctx.lineTo(k * cell, size.h);
    ctx.moveTo(0, k * cell); ctx.lineTo(size.w, k * cell);
  }
  ctx.stroke();

  if (last && !running) {
    const outline = (i, tone, width) => {
      ctx.strokeStyle = tone;
      ctx.lineWidth = width;
      ctx.strokeRect((i % L) * cell + width / 2, ((i / L) | 0) * cell + width / 2, cell - width, cell - width);
    };
    neighbours(last.i).forEach((j) => outline(j, colors.a2, 3));
    outline(last.i, colors.ink, 4);
  }

  let m = 0;
  for (const s of spins) m += s;
  show({
    sum: last ? String(last.sum) : "–",
    dE: last ? String(last.dE) : "–",
    p: last ? fixed(3)(last.p) : "–",
    result: last ? (last.accepted ? "flipped" : "kept") : "–",
    m: (m / spins.length).toFixed(3),
    moves: String(moves),
  });
}

randomise();
app = loop({ tick, draw, canvas: view.canvas });
app.pause(); // advances only on the buttons below the lattice

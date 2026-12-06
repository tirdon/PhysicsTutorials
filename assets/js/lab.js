// Shared helpers for the tutorial figures (copied from PhysicsSimulations/assets/js/lab.js): canvas sizing, theme colours,
// controls built from a small spec, a pausable animation loop, and plots.

export const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

// ── Theme ──────────────────────────────────────────────────────
const themeListeners = new Set();

export function palette() {
  const css = getComputedStyle(document.documentElement);
  const get = (name) => css.getPropertyValue(name).trim();
  return {
    bg: get("--stage-bg"),
    ink: get("--text-primary"),
    soft: get("--text-secondary"),
    muted: get("--text-muted"),
    grid: get("--grid"),
    a1: get("--accent-1"),
    a2: get("--accent-2"),
    a3: get("--accent-3"),
    dark: document.documentElement.dataset.theme === "dark",
  };
}

export function onTheme(listener) {
  themeListeners.add(listener);
}

(() => {
  const root = document.documentElement;
  const toggle = document.getElementById("themeToggle");
  if (!toggle) return;
  const sync = () => toggle.setAttribute("aria-pressed", String(root.dataset.theme === "dark"));
  sync();
  toggle.addEventListener("click", () => {
    root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
    try { localStorage.setItem("theme", root.dataset.theme); } catch {}
    sync();
    themeListeners.forEach((listener) => listener());
  });
})();

// ── Canvas ─────────────────────────────────────────────────────
// Keeps the backing store at device resolution; drawing uses CSS pixels.
export function stage(canvas, onResize) {
  const ctx = canvas.getContext("2d");
  const size = { w: 0, h: 0, dpr: 1 };
  const fit = (notify = true) => {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(rect.width));
    const h = Math.max(1, Math.round(rect.height));
    if (w === size.w && h === size.h && dpr === size.dpr) return;
    Object.assign(size, { w, h, dpr });
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (notify) onResize?.(size);
  };
  new ResizeObserver(() => fit()).observe(canvas);
  fit(false);
  return { canvas, ctx, size };
}

export function clear(view, colors) {
  const { ctx, size } = view;
  ctx.fillStyle = colors.bg;
  ctx.fillRect(0, 0, size.w, size.h);
}

// Pointer position in CSS pixels relative to the canvas.
export function pointer(canvas, handlers) {
  const at = (event) => {
    const rect = canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };
  let active = false;
  canvas.addEventListener("pointerdown", (event) => {
    active = true;
    canvas.setPointerCapture(event.pointerId);
    handlers.down?.(at(event), event);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (active) handlers.drag?.(at(event), event);
    else handlers.hover?.(at(event), event);
  });
  const end = (event) => {
    if (!active) return;
    active = false;
    handlers.up?.(at(event), event);
  };
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointercancel", end);
}

// ── Controls ───────────────────────────────────────────────────
// spec: { key: { label, min, max, step, value, format?, options?, type? } }
export function controls(container, spec, onChange) {
  const values = {};
  const inputs = {};
  const outputs = {};
  for (const [key, item] of Object.entries(spec)) {
    const type = item.type || (item.options ? "select" : "range");
    const row = document.createElement("label");
    row.className = type === "checkbox" ? "control check" : "control";
    const name = document.createElement("span");
    name.textContent = item.label;
    let input;
    if (type === "select") {
      input = document.createElement("select");
      for (const [value, text] of Object.entries(item.options)) {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = text;
        input.append(option);
      }
      input.value = item.value;
      values[key] = item.value;
      row.append(name, input);
    } else if (type === "checkbox") {
      input = document.createElement("input");
      input.type = "checkbox";
      input.checked = Boolean(item.value);
      values[key] = input.checked;
      row.append(input, name);
    } else {
      input = document.createElement("input");
      input.type = "range";
      input.min = item.min;
      input.max = item.max;
      input.step = item.step ?? (item.max - item.min) / 100;
      input.value = item.value;
      values[key] = Number(item.value);
      const output = document.createElement("output");
      outputs[key] = output;
      row.append(name, output, input);
    }
    inputs[key] = input;
    const read = () => {
      values[key] = type === "checkbox" ? input.checked : type === "select" ? input.value : Number(input.value);
      if (outputs[key]) {
        outputs[key].textContent = item.format ? item.format(values[key]) : String(values[key]);
        input.setAttribute("aria-valuetext", outputs[key].textContent);
      }
    };
    read();
    input.addEventListener(type === "range" ? "input" : "change", () => {
      read();
      onChange?.(key, values[key]);
    });
    item.read = read;
    container.append(row);
  }
  return {
    values,
    inputs,
    set(next, notify = true) {
      for (const [key, value] of Object.entries(next)) {
        const input = inputs[key];
        if (!input) continue;
        if (input.type === "checkbox") input.checked = Boolean(value);
        else input.value = value;
        spec[key].read();
        if (notify) onChange?.(key, values[key]);
      }
    },
  };
}

export function buttons(container, list) {
  const row = document.createElement("div");
  row.className = "buttons";
  const made = list.map(({ label, onClick, primary, title }) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    if (title) button.title = title;
    if (primary) button.classList.add("primary");
    button.addEventListener("click", () => onClick(button));
    row.append(button);
    return button;
  });
  container.append(row);
  return made;
}

// Definition-list readout; returns a setter keyed like the spec.
export function readout(container, spec) {
  const list = document.createElement("dl");
  list.className = "readout";
  const cells = {};
  for (const [key, label] of Object.entries(spec)) {
    const dt = document.createElement("dt");
    dt.textContent = label;
    const dd = document.createElement("dd");
    dd.textContent = "–";
    list.append(dt, dd);
    cells[key] = dd;
  }
  container.append(list);
  return (values) => {
    for (const [key, value] of Object.entries(values)) {
      if (cells[key] && cells[key].textContent !== value) cells[key].textContent = value;
    }
  };
}

export const fixed = (digits) => (x) => (Number.isFinite(x) ? x.toFixed(digits) : "–");

export function sci(x, digits = 2) {
  if (!Number.isFinite(x)) return "–";
  if (x === 0) return "0";
  const abs = Math.abs(x);
  return abs >= 1e-2 && abs < 1e4 ? x.toFixed(digits + 1) : x.toExponential(digits);
}

// ── Animation loop ─────────────────────────────────────────────
// Runs `tick(dt)` each frame while playing and on screen; `draw()` whenever
// something changed. Starts paused for visitors who prefer reduced motion.
export function loop({ tick, draw, canvas, button }) {
  let playing = !reducedMotion.matches;
  let visible = true;
  let frame = 0;
  let last = 0;
  let dirty = true;

  const label = () => {
    if (!button) return;
    button.textContent = playing ? "Pause" : "Play";
    button.setAttribute("aria-pressed", String(!playing));
  };

  const step = (now) => {
    frame = 0;
    const running = playing && visible && !document.hidden;
    if (running) {
      const dt = last ? Math.min((now - last) / 1000, 1 / 20) : 1 / 60;
      tick(dt);
      dirty = true;
      last = now;
    } else {
      last = 0;
    }
    if (dirty) {
      dirty = false;
      draw();
    }
    if (running) frame = requestAnimationFrame(step);
  };

  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(step);
  };

  if (canvas) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      schedule();
    }).observe(canvas);
  }
  document.addEventListener("visibilitychange", schedule);
  onTheme(() => { dirty = true; schedule(); });
  button?.addEventListener("click", () => {
    playing = !playing;
    label();
    schedule();
  });
  label();
  schedule();

  return {
    get playing() { return playing; },
    play() { playing = true; label(); schedule(); },
    pause() { playing = false; label(); },
    redraw() { dirty = true; schedule(); },
  };
}

// ── Plots ──────────────────────────────────────────────────────
// Rolling time series. Each series is a colour key from palette().
export class Trace {
  constructor(view, { series, capacity = 600, yMin, yMax, log = false, label = "" }) {
    this.view = view;
    this.series = series;
    this.capacity = capacity;
    this.data = series.map(() => []);
    this.yMin = yMin;
    this.yMax = yMax;
    this.log = log;
    this.label = label;
  }

  push(...values) {
    values.forEach((value, i) => {
      const column = this.data[i];
      column.push(value);
      if (column.length > this.capacity) column.shift();
    });
  }

  reset() {
    this.data = this.series.map(() => []);
  }

  draw(colors) {
    const { ctx, size } = this.view;
    const pad = { l: 44, r: 12, t: 12, b: 22 };
    clear(this.view, colors);
    const map = (v) => (this.log ? Math.log10(Math.max(v, 1e-300)) : v);
    let lo = this.yMin;
    let hi = this.yMax;
    if (lo === undefined || hi === undefined) {
      let min = Infinity;
      let max = -Infinity;
      for (const column of this.data) for (const v of column) {
        const m = map(v);
        if (Number.isFinite(m)) { min = Math.min(min, m); max = Math.max(max, m); }
      }
      if (!Number.isFinite(min)) { min = 0; max = 1; }
      if (max - min < 1e-9) { min -= 0.5; max += 0.5; }
      lo = lo ?? min;
      hi = hi ?? max;
    } else if (this.log) {
      lo = map(lo);
      hi = map(hi);
    }
    const w = size.w - pad.l - pad.r;
    const h = size.h - pad.t - pad.b;
    const y = (v) => pad.t + h - ((map(v) - lo) / (hi - lo)) * h;

    ctx.font = "11px system-ui, sans-serif";
    ctx.fillStyle = colors.muted;
    ctx.strokeStyle = colors.grid;
    ctx.lineWidth = 1;
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    for (let i = 0; i <= 4; i++) {
      const value = lo + ((hi - lo) * i) / 4;
      const py = pad.t + h - (h * i) / 4;
      ctx.beginPath();
      ctx.moveTo(pad.l, py);
      ctx.lineTo(pad.l + w, py);
      ctx.stroke();
      const text = this.log ? `1e${value.toFixed(0)}` : Math.abs(value) >= 100 ? value.toFixed(0) : value.toFixed(2);
      ctx.fillText(text, pad.l - 6, py);
    }
    if (this.label) {
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      ctx.fillText(this.label, pad.l, size.h - 6);
    }

    this.data.forEach((column, i) => {
      if (column.length < 2) return;
      ctx.strokeStyle = colors[this.series[i]];
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      column.forEach((v, j) => {
        const px = pad.l + (j / (this.capacity - 1)) * w;
        const py = Math.max(pad.t, Math.min(pad.t + h, y(v)));
        j ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      });
      ctx.stroke();
    });
  }
}

// Classic fourth-order Runge–Kutta for a state array.
export function rk4(f, state, t, dt) {
  const n = state.length;
  const k1 = f(state, t);
  const s = new Float64Array(n);
  for (let i = 0; i < n; i++) s[i] = state[i] + 0.5 * dt * k1[i];
  const k2 = f(s, t + 0.5 * dt);
  for (let i = 0; i < n; i++) s[i] = state[i] + 0.5 * dt * k2[i];
  const k3 = f(s, t + 0.5 * dt);
  for (let i = 0; i < n; i++) s[i] = state[i] + dt * k3[i];
  const k4 = f(s, t + dt);
  for (let i = 0; i < n; i++) state[i] += (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
  return state;
}

export const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// Hex/rgb colour → [r, g, b] for pixel-level rendering.
export function rgb(color) {
  const probe = document.createElement("canvas").getContext("2d");
  probe.fillStyle = color;
  const value = probe.fillStyle;
  if (value.startsWith("#")) {
    return [1, 3, 5].map((i) => parseInt(value.slice(i, i + 2), 16));
  }
  const match = value.match(/[\d.]+/g) || [0, 0, 0];
  return match.slice(0, 3).map(Number);
}

# Physics Tutorials

Short notes on the physics and numerical methods behind the [Physics Simulations](https://tirdon.github.io/PhysicsSimulations/) lab. Each tutorial derives its equations step by step and includes a live figure you can run and retune in the page.

**Live site:** <https://tirdon.github.io/PhysicsTutorials/>

| Page | Topic | Live figure |
| --- | --- | --- |
| `numerical-integration.html` | Euler, symplectic Euler, velocity Verlet and RK4 | The four methods side by side in phase space on x″ = −x |
| `pendulum.html` | The pendulum beyond small angles: the exact period and the AGM | Exact swing beside the small-angle one; period T/T₀ against amplitude |
| `orbits.html` | Kepler orbits from Newton’s laws | An orbit beside its effective potential and turning points |
| `waves.html` | From beads on a string to the wave equation | A plucked string by leapfrog at a chosen Courant number, over the exact solution |
| `ising.html` | The Boltzmann factor and the Ising model | The Metropolis algorithm one move at a time |
| `chaos.html` | Chaos and the limits of prediction | Separation of two Lorenz trajectories and Benettin’s estimate of the Lyapunov exponent |

Each tutorial links to the matching simulation, and the simulations link back.

## Local preview

The site is static HTML and JavaScript modules with no build step. Serve the folder with any static server, for example:

```sh
python3 -m http.server 8000
```

Open <http://localhost:8000>. (Opening the files directly with `file://` does not work, because browsers block module scripts there.)

## Layout

```text
index.html                    Contents
<topic>.html                  One page per tutorial
404.html                      Not-found page for GitHub Pages
assets/
  css/notes.css               Styles (palette shared with thiradonius.web.app)
  js/lab.js                   Canvas sizing, controls and play/pause loop (same as the simulation lab)
  js/figures/<name>.js        One module per live figure
.github/workflows/pages.yml   Deploys to GitHub Pages on push to main
```

KaTeX (equations) and the Computer Modern web font load from jsDelivr.

## Publishing

`.github/workflows/pages.yml` deploys the repository root on every push to `main`. Enable it once under **Settings → Pages → Build and deployment → Source: GitHub Actions**.

## Related sites

The navigation bar and the footer's site links come from the family kit on the main site (`https://thiradonius.web.app/family/family.js`), which reads one registry of sites and frameworks: [MainWebsite `family/registry.js`](https://github.com/tirdon/MainWebsite/blob/main/family/registry.js). To add or rename a site, edit the registry; every page picks it up. The links written into each page are fallbacks that show if the kit cannot be reached.

- [thiradonius.web.app](https://thiradonius.web.app): CV and featured demos
- [Physics Problems](https://tirdon.github.io/PhysicsProblems/): worked problems in Swift and WebAssembly
- [Physics Simulations](https://tirdon.github.io/PhysicsSimulations/): the interactive lab these notes explain
- [Swift Portfolio](https://tirdon.github.io/SwiftPortfolio/)
- [Physica](https://tirdon.github.io/Physica/): the Swift framework for scripted maths animation

## License

Public domain ([The Unlicense](LICENSE)).

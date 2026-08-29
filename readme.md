# Navocem India — investor site

Static site. No build step, no dependencies. Open `index.html`, or drop the
folder on any static host (Netlify, GitHub Pages, S3, nginx).

    index.html   markup and content
    styles.css   Industry design-system tokens + page resets and keyframes
    app.js       scroll reveals, counters, calculator, narrator, 3D canvas scenes

## Editing

* **Colour** — the green ramp is set as inline custom properties on the page
  root `<div>` in `index.html`. Change `accent` in `CONFIG` at the top of
  `app.js` instead and the whole 100-900 ramp is regenerated at runtime.
* **Motion** — set `CONFIG.motion = 'reduced'` in `app.js` to freeze the
  animation. This also happens automatically when the visitor's OS asks for
  reduced motion.
* **Calculator assumptions** — `_tonnes()` and `renderVals()` in `app.js`
  hold the 0.90 t/t OPC baseline, the 0.18 t/t Navocem figure and the
  1.9 t per-person footprint.
* **Emissions waterfall** — the `rows` array in `_waterfall()`.
* **Narrator captions** — the `lines` map in `_narrator()`, keyed by each
  section's `data-screen-label`.

## Placeholders to replace

* Team section: roles are in place, names/photos/bios are not.
* Cost table and market sizes are indicative public-data estimates, labelled
  as such in the footnotes. Swap in contracted figures before sending.
* The data-room form is markup only — point it at your form handler.

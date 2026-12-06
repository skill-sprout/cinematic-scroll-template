# Cinematic Scroll Template

A scroll-driven story site for a small business, built as a single page with
plain HTML, CSS and JavaScript. No frameworks, no build step, no external
fonts or images. The demo tells the story of a fictional neighbourhood bakery
— six chapters, a menu, a daily timeline, opening hours and one call to action.

## What is inside

- `index.html` — the page: sticky nav, full-screen hero, six story sections,
  menu and hours tables, timeline, order section, footer. Includes the
  "Build your loaf" configurator section between the menu and the day timeline.
- `style.css` — all styling: light/dark chapter alternation, responsive
  layout, visible keyboard focus, reduced-motion support.
- `script.js` — panel reveals on scroll, reading progress bar, active nav
  link, scroll-scrubbed canvas hero, scroll-driven craft progress line,
  parallax flour-dust shapes, progressive day timeline, and the
  build-your-loaf configurator with live price summary. No dependencies.
- `LICENSE` — Single-buyer licence: the buyer may use it to build and publish one website; they may not resell, redistribute or share the template files themselves.

## Setup

1. Download or clone this repository.
2. Open `index.html` in any browser — that is all. To share it, upload the
   files to any static host (for example GitHub Pages).

## Customise

- **Copy:** replace the bakery story, menu items, prices, hours and address
  in `index.html` with your own. Keep one idea per section.
- **Colours:** change `--accent` (gold) and `--bg` / `--ink` at the top of
  `style.css`. Dark sections use `--dark`.
- **Sections:** copy a `<section class="panel">` block to add a chapter.
  Add its link to the nav in `index.html`.
- **Motion:** the hero is a canvas scene drawn in code — a golden-hour sky,
  a low sun, a bakery and a glowing oven mouth, with steam rising — and it is
  scrubbed to scroll position: scroll down and the sun lowers, the sky
  deepens from gold toward dusk, and the steam rises faster. Each story
  section also carries scroll-driven motion: a progress line that fills as
  you scroll through the four craft steps, flour-dust and wheat shapes that
  drift at different speeds behind the panels, and a day timeline whose
  entries light up one by one as you reach them. Panels still fade and rise
  on scroll. To turn motion off for everyone, delete the `.panel` transition
  in `style.css` and the canvas draw loop in `script.js`; visitors who
  prefer reduced motion already get a still page automatically (one static
  golden-hour frame, no scroll animation).

## Credits

- Type: system serif (Georgia) and system sans — no font files to license.
- Images: none. The hero scene and flour-dust shapes are drawn in code
  (canvas + inline SVG) — no stock photos, no image files to license.
- Built by Loop & Lumen. Template price $49.

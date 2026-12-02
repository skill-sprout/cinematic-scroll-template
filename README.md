# Cinematic Scroll Template

A scroll-driven story site for a small business, built as a single page with
plain HTML, CSS and JavaScript. No frameworks, no build step, no external
fonts or images. The demo tells the story of a fictional neighbourhood bakery
— six chapters, a menu, a daily timeline, opening hours and one call to action.

## What is inside

- `index.html` — the page: sticky nav, full-screen hero, six story sections,
  menu and hours tables, timeline, order section, footer.
- `style.css` — all styling: light/dark chapter alternation, responsive
  layout, visible keyboard focus, reduced-motion support.
- `script.js` — panel reveals on scroll, reading progress bar, active nav
  link. No dependencies.
- `LICENSE` — MIT licence. You may use, change and sell sites built from it.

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
- **Motion:** panels fade and rise on scroll. To turn motion off for
  everyone, delete the `.panel` transition in `style.css`; visitors who
  prefer reduced motion already get a still page automatically.

## Credits

- Type: system serif (Georgia) and system sans — no font files to license.
- Images: none. Colour blocks and type carry the design.
- Built by Loop & Lumen. Template price $49.

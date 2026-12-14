# Golden Hour Bakery — a scroll-driven bakery template

One loaf, followed from a sack of flour to the board without leaving the page.
A single-page site for a bakery (or any small food business with a process
worth showing), built with plain HTML, CSS and JavaScript. No frameworks, no
build step, no web fonts, and no image files at all: every picture — the
shopfront, the oven, the loaves, the menu art, the map — is original art drawn
in code, on canvas or in inline SVG.

The demo is a fictional Minneapolis bakery with real, finished copy: its
story, a priced menu, opening hours, a day in the shop, and ordering. Replace
the words and it is your bakery.

## The motion

Motion is not decoration here; each section has its own mechanism, and all of
it is driven by scroll position or by the visitor's choices — nothing is a
timed slideshow.

- **Hero.** A canvas golden-hour shopfront scrubbed by scroll: the sun lowers
  and deepens, the sky goes to dusk, stars and birds arrive, chimney steam
  quickens, rooftops and wheat move at three parallax speeds, and the headline
  drifts away.
- **The loaf story (pinned, 430vh).** The scene sticks while one continuous
  canvas drawing is scrubbed through five chapters — flour poured from a
  tipping sack, mixed in a bowl (the spoon stirs in time with your scroll),
  proofed in a basket as it visibly rises, baked in a brick wood oven that
  rises around it with flames and embers while the crust browns and the score
  opens, then sliced on the board, steaming. Captions, an "Hour 29 of 48"
  readout and a chapter progress rail are all driven by the same progress
  value, so scrubbing backwards un-bakes the loaf exactly.
- **Build your loaf.** A visual configurator, not a form with a total. Loaf
  type (five, each with its own crust colour and toppings — olives, walnuts,
  oats, seeds), size (a half loaf shows its crumb), crust shade, scoring
  pattern, seed crown, honey glaze, slicing, gift wrap with twine and a tag,
  and quantity (the extra loaves appear behind the first) all redraw the bread
  in front of you, with a small spring on every change and a live price. The
  reserve button opens the visitor's email app with the order written out —
  no backend needed.
- **Menu.** Twelve priced items with hand-drawn SVG art that transform in,
  staggered and slightly rotated, as they arrive; a working
  Everything / Loaves / Pastries / Pantry filter re-stages the cards, and
  hovering lifts a card and tilts its loaf.
- **A day here.** A sticky bakery beside the timeline: as the hours scroll
  past, the sun crosses the sky, a clock's hands turn, the windows light, the
  shelf fills and then empties, the door opens, and a queue forms and melts
  away by noon.
- **Visit and order.** The route on the drawn map draws itself as you scroll,
  the pin bobs, an "open now" line is worked out from the shop's hours in its
  own time zone, and the closing section glows like the oven behind two
  marquees.

Counters count up, wheat drifts in parallax, the nav tracks the section you
are in, and a progress bar runs along the top.

## Accessibility and fallbacks

- Semantic HTML throughout; canvases carry text descriptions, and no
  information lives only in a drawing.
- Configurator and filter controls are real buttons with `aria-pressed`,
  labelled steppers, visible focus rings, 44px-plus touch targets, and a
  live-region price and filter status.
- `prefers-reduced-motion`: no pinning, no scrubbing, no marquees. The story
  becomes stacked chapters under one still scene, the day is a still opening
  hour, and everything is simply visible. The configurator still works.
- Without JavaScript the copy, chapters, menu, hours and contact details all
  read normally.
- Checked at desktop size and at 390px: no horizontal scrolling, and the
  pinned scene, caption and rail all fit a phone screen.

## What is inside

- `index.html` — the page, the copy, and the inline SVG menu art and map.
- `style.css` — layout, the pinned and sticky scenes, responsive and
  reduced-motion rules. Colours are CSS variables at the top.
- `script.js` — all drawing and motion, commented by section. No dependencies.
- `LICENSE` — the single-buyer licence (below).
- `screenshots-v3/` — screenshots of the real states, desktop and mobile.

## Setup

Open `index.html` in any browser. To publish, upload the files to any static
host (GitHub Pages, Netlify, your own server). There is nothing to install
and nothing to build.

## Customise

- **Copy, menu, prices, hours, address:** all in `index.html`, in plain text.
  The demo address, phone number and `hello@goldenhourbakery.example` email
  are placeholders — replace them, including the two `mailto:` links and the
  address inside `updateOrder()` in `script.js`.
- **Colours:** change `--accent`, `--gold`, `--bg`, `--dark` and friends at
  the top of `style.css`. Canvas scenes have their own warm palette in
  `script.js` (search for `LOAVES` and the `trackC` colour ramps).
- **Loaves and prices in the configurator:** the buttons in `index.html` carry
  `data-price` and `data-label`; crust colours and toppings per loaf are the
  `LOAVES` table near the top of `script.js`.
- **Opening hours logic:** the `openNow` function in `script.js` — set your
  days, closing times and IANA time zone.
- **Story length:** `.js .story{height:430vh}` in `style.css`. Longer is
  slower and more cinematic; the drawing needs no changes, because everything
  is a function of progress.
- **Another trade entirely:** the five chapters are keyframed numbers and
  colours (`track()` / `trackC()`), so a roastery, brewery or workshop can
  re-stage the same machinery around its own process.

## Licence

Single-buyer licence — see `LICENSE`. In short: buying this template lets you
build and publish one website with it (your own, or one client's), modifying
the code, copy and art as you like. You may not resell, redistribute, share or
sublicense the template files themselves, or use them to make a competing
template for sale.

## Credits

- Type: system serif (Georgia) and system sans — no font files to license.
- Images: none. All art is original and drawn in code (canvas + inline SVG) —
  no stock photos, no icons, no third-party assets of any kind.
- Built by Loop & Lumen. Template price $49.

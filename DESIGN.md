# PEPE RUN: design system as implemented

This file describes the design of the free-practice site as committed at
`f74a1295e5d9c5b0948253fded6eedbc7d13aa05` of
`identity-md-launches/launch-3521-publish-free-play-pepe-run`. That revision's design source is
unchanged from the reviewed build `0e222f40d058f0462c1ec6418e987211950998fc`. Everything here is
taken from the source: `web/index.html`, `web/css/practice.css`, `web/css/app.css` and
`web/js/render.mjs`. The export in `dist/` is a byte-exact build of that source (manifest
`f30483fd…6e531a`). This publication changed no design decision. Open design findings are listed
in `publish/VALIDATION.md`, not here.

## Overview

PEPE RUN is a free-practice 2D endless runner for people who open the link on a phone or a
desktop and want to play right away. It looks like a dark pixel arcade cabinet: a near-black
background, neon-green borders and text, and gold for highlights and the jump control. It is
one page, built mobile-first, in this order:

1. Header: logo, `PEPE RUN` (h1), the slogan `RUN. SURVIVE. WIN.`, and the Sound toggle.
2. HUD: four boxed readouts (Distance, Speed, Time, Best).
3. Stage: the `<canvas>` playfield with an overlay card (title, one line, **Play practice**,
   key hint) and a pause button while a run is going.
4. Touch pad: two large buttons, **▼ DUCK** and **▲ JUMP**.
5. Panels: practice ranking, achievements, weekly jackpot play (closed), skin shop / gallery,
   verified weekly ranking, swap (closed).
6. Footer: the seed label.

The page is dense and has one hierarchy level per panel: a gold h2, small muted notes, then
lists or buttons. The game (header, HUD, stage, pad) always comes first. Everything else is
reference material below it.

## Colors

Tokens are CSS custom properties on `:root` in `web/css/practice.css:2-12`. Write colors as hex.

| Token / value | Role | Used by |
| --- | --- | --- |
| `--black` `#050805` | Page background, stage background, text on filled buttons | `html, body`, `.stage`, `.cta`, `.skip` |
| `--panel` `#0b120b` | Raised surface | `.hud div`, `.panel`, `.padbtn`, `.shop .skin` |
| `--green` `#39ff14` | Primary accent: h1, stage border, HUD values, primary button fill, DUCK pad | `h1`, `.stage`, `.hud dd`, `.cta`, `.padbtn`, `.chip` text |
| `--green-dim` `#3fae2a` | Secondary borders and small labels (comment in source: ≥4.5:1 on black/panel) | `.chip` border, `.hud div` border, `.hud dt`, `.panel` border, `.ov-hint`, `.foot` |
| `--gold` `#ffd23f` | Highlight: slogan, overlay title, panel headings, JUMP pad, Best readout, focus ring, links | `.slogan`, `.ov-title`, `.panel h2`, `h3`, `.padbtn.jump`, `.gold`, `:focus-visible` |
| `--red` `#ff3355` | Engine error text | `.error` |
| `--text` `#e8ffe0` | Body text | `body`, `.list li` |
| `#9fcf95` | Muted notes | `.note` |
| `#b8c8b0` / `#556b50` | Disabled or locked text / disabled border | `.list li.locked`, `.chip:disabled`, `button[data-paid]:disabled` |
| `#7a6010` | Border of the gold Best box | `.hud .gold` |
| `#ff8095` | Reasons a paid action is unavailable (prefixed `✕`) | `.reasons li` |
| `#0b140b`, `#3c6b33`, `#f5d142` | Swap form fields, their border, their focus ring and stale-quote state | `web/css/app.css:172-175` |
| `rgba(5, 8, 5, .62)` | Overlay scrim over the canvas (`.3` during countdown) | `.overlay` |

`<meta name="theme-color" content="#050805">` matches `--black`. The page has one dark
theme and no light variant. Contrast was measured by the design probe for the text it could
measure. Text over the canvas was not measured (see `publish/VALIDATION.md`).

## Typography

- Family: `--font: "Press Start 2P", "VT323", ui-monospace, "SFMono-Regular", Menlo, Consolas, monospace`
  (`practice.css:10`). The site **ships no font files** and the CSP allows only `font-src 'self'`,
  so the two pixel faces render only if the visitor has them installed. Most visitors see their
  system monospace (in the test browser: the default Linux monospace). Every element inherits this
  one family (`font: inherit` on buttons).
- Weights: 400 for body text, and 700 for the default bold of `h2`/`h3`.
- Base size: 14px with line-height 1.4 (`body`), and 15px at ≥760px.
- Sizes in use (px): 9 (HUD labels, key hint, footer, perf), 10 (notes, link), 11 (slogan,
  chips, overlay body, list items, live line), 12 (ranking, error, pause), 13 (h3, desktop pad),
  14 (base, panel h2, HUD values on phones), 15 (primary button, desktop base), 16 (pad buttons),
  18 (HUD values on desktop), 22 / 30 (h1 phone / desktop), 26 (overlay title).
- Letter spacing appears only on the brand: h1 `2px`, slogan `3px`.
- `.hud dt` is set in capitals by `text-transform: uppercase`. The overlay title text
  (`PRACTICE`, a distance after a run) is written in capitals in script.
- Numbers: `.hud dd` and `.ranking` use `font-variant-numeric: tabular-nums`, so readouts
  keep their width while they count.
- `.hud dd` stays on one line and ends in an ellipsis if it is too long. `.ov-body` wraps at `34ch`.

## Layout

- Gutter: `--pad: max(10px, env(safe-area-inset-left))`, used on header, play area, panels
  and footer. Safe-area insets also pad the top of the header and the bottom of the footer.
- Spacing values are small fixed px steps: 4 (HUD gap), 6, 8 (pad gap, overlay gap), 10, 12
  (panel padding), 14 (panel margin, column gap).
- **Phone (default):** one column. The HUD is a 4-column grid
  (`repeat(4, 1fr)`). The stage height is `min(52vw, 42dvh)` with a minimum of 170px, so the
  stage, the Play button and the touch pad fit on the first screen at 390×844. The pad is a
  2-column grid of 72px-tall buttons.
- **≥760px:** header, play area and `main` are centered at `max-width: 1040px`. `main`
  becomes a 2-column grid, with the play section spanning both columns and the panels flowing
  two per row. The stage is `min(400px, 52vh)` tall and HUD values grow to 18px.
- **Fine pointer + hover at ≥760px:** the pad buttons shrink to 48px / 13px. They stay
  visible as clickable controls.
- **Landscape phone (`max-height: 500px`):** the logo is hidden, the stage is `58dvh` tall
  and the pad buttons are 52px.
- The canvas fills the stage. `web/js/render.mjs` scales the pixel art inside it
  (`image-rendering: pixelated`) and letterboxes on black.
- Overflow: at 320, 390 and 1440 wide the page has no horizontal scroll (probe and play check).

## Elevation & Depth

The page is flat, with 2–3px solid borders. Depth comes from glow and hard offset shadows,
not soft elevation:

- Stage: `box-shadow: 0 0 10px rgba(57,255,20,.45), inset 0 0 0 2px #000`.
- h1: neon glow plus a 3px dark-green offset, `text-shadow: 0 0 6px var(--green), 3px 3px 0 #0a2a05`
  (the glow is removed under reduced motion).
- Primary button: hard gold offset `4px 4px 0 var(--gold)`. When pressed it moves 2px
  (`.cta:active`), unless the visitor prefers reduced motion.
- Pressed chip: `0 0 6px var(--green)` glow.
- Overlay: a translucent black scrim over the canvas. The skip link sits at `z-index: 10`.

## Shapes

Every surface is square-cornered (no `border-radius`) to suit the pixel style. The one
exception is the swap form fields (`border-radius: 4px`, `app.css:173`). Disabled and ghost
primary buttons use a 2px **dashed** border, and a `.panel.locked` panel uses a dashed outline.

## Components

All components are plain HTML elements styled by class. There is no component library.
Behavior lives in `web/js/main.mjs`, `web/js/controls.mjs` and `web/js/app/ui.mjs`.

| Pattern | Source | Use and states |
| --- | --- | --- |
| Primary button `.cta` | `practice.css:88-95` | The single main action (Play practice / Play again). Green fill with a gold offset. `:active` press. `:disabled` and `.ghost` use a dashed outline in dim green with `not-allowed`. The closed paid buttons use this disabled state. |
| Chip `.chip` | `practice.css:46-50`, `app.css:168` | Secondary toggles and actions (Sound, Share, Equip, Check swap status). 36px minimum height. `aria-pressed="true"` adds a green border and glow. Disabled is grey. |
| Text button `.link` | `practice.css:127` | A low-emphasis action inside a note (Reset practice records, which asks for confirmation first). |
| HUD readout `.hud > div` | `index.html` `<dl class="hud">`, `practice.css:54-61` | A `dt` label above a `dd` value. Add `.gold` for the personal-best box. |
| Stage + overlay | `.stage[data-phase]`, `.overlay`, `.ov-title/.ov-body/.ov-hint` | `data-phase` = `ready`, `countdown`, `running`, `paused` or `dead`. The overlay hides while running and turns lighter during countdown. After a run its title turns green and shows the distance. |
| Touch pad `.padbtn` | `practice.css:108-115`, `controls.mjs` | Hold-capable pointer buttons. They set `aria-pressed` while held. `.jump` is gold. Space/Enter work on them when they have focus. |
| Pause button `.pause-btn` | `practice.css:97-101` | 40×40px, top-right of the stage, visible only while running. |
| Panel `.panel` | `practice.css:119-122` | A section with a gold h2 and `.note` text. Panels flow into two columns on desktop. |
| Lists `.list`, `.ranking`, `.shop` | `app.css:155-164`, `practice.css:123-126` | Achievements (`.got` gold, `.locked` grey), the top-10 ranking (latest run in gold with `aria-current`), and the skin gallery grid (`minmax(150px, 1fr)`). |
| Live regions | `#status`, `#app-live`, `#paid-run`, `#swap-*` | `role="status"` / `aria-live="polite"` for run events and achievements. `#engine-error` uses `role="alert"`. |
| Skip link `.skip` | `practice.css:29-30` | Hidden until it gets focus, then jumps to `#play`. |
| Focus ring | `practice.css:32` | `:focus-visible { outline: 3px solid var(--gold); outline-offset: 2px }`, applied to every control. |

Keyboard: Space, ↑ or W jumps. ↓ or S ducks. Enter starts. P or Esc pauses. M toggles sound.
When the page loads, and after each run, focus goes to the primary button.

## Do's and Don'ts

- Do build new surfaces from `.panel` + `h2` + `.note` and reuse the `:root` tokens. Don't
  add new hex values when a token already does the job.
- Do keep exactly one `.cta` per context, for the main action. Use `.chip` for secondary
  actions and `.link` for low-emphasis ones.
- Do keep the game (HUD, stage, pad) first and on the first screen at phone sizes. Check
  `.stage` height against the pad whenever you add anything above it.
- Do keep corners square, borders 2–3px, and neon glow limited to the stage, h1 and pressed states.
- Don't add web fonts or third-party assets. The CSP (`default-src 'none'`, self-only) blocks them.
- Don't enable paid controls in markup. They are driven by the gates in `web/js/app/gate.mjs` and `web/js/app/ui.mjs` and stay
  disabled while `peperun-api` and the deployment entries are empty.
- Recipe for one more panel: add `<section class="panel" aria-labelledby="x-title"><h2 id="x-title">…</h2><p class="note">…</p></section>`
  inside `<main>`. It joins the 2-column flow on desktop and the single column on phones automatically.
  Then rebuild with `node tools/build-site.mjs`. A rebuild changes `SHA256SUMS`, which means it is
  no longer the reviewed build published here.

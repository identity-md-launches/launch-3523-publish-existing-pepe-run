# Validation record: publishing PEPE RUN at `https://peperun.imd.site/`

This is the worker's own record from 2026-11-28 (UTC). The results have not been independently
certified. The publication result and handoff are in [PUBLICATION.md](PUBLICATION.md) and
[`publication-result.json`](publication-result.json).

## 1. Scope and assumptions

- **Task:** publish the existing free-practice build without changing it. Source:
  `https://github.com/identity-md-launches/launch-3521-publish-free-play-pepe-run` @
  `f74a1295e5d9c5b0948253fded6eedbc7d13aa05`. Its tree was copied here byte for byte with `git archive`.
  This delivery adds or changes only: `publish/http-check.mjs`, `publish/PUBLICATION.md`, this
  file, `publish/publication-result.json` and `publish/http-check-live-prepublication.json` (copies in `artifacts/`), the publishing section of `README.md`, the header of `DESIGN.md`, and
  `.gitignore`, which no longer ignores `/dist/` so the export is committed. None of these is a
  build input. A rebuild after the changes reproduced the same `SHA256SUMS`.
- **Export:** `dist/`, 71 public files plus `SHA256SUMS`, 1,712,595 bytes. The entries are
  `dist/index.html` and `dist/web/index.html`. All asset URLs are relative, and the CSP is self-only.
- **Design authority:** the brief says to keep the existing source and assets, with no redesign or
  new media, and pins `dist/SHA256SUMS`. Every design fix would change pinned bytes, so findings are
  **recorded, not fixed**. That includes the missing `og:title`/`og:image`, which the generic
  acceptance list asks for. The brief's pin takes precedence.
- **Hosting:** the plane publishes the committed `dist/` after this job. This worker ran no publishing
  command. The live hostname was probed read-only and was not yet published (see PUBLICATION.md).

## 2. Build, integrity and typecheck

| Step | Command | Result |
| --- | --- | --- |
| Manifest digest | `sha256sum dist/SHA256SUMS` | `f30483fd0b9bfea8c13695f71b351200766b8cb1be7f1987438dfbbf2b6e531a`, matching the brief |
| File check | `(cd dist && sha256sum -c SHA256SUMS)` | 71/71 OK. The listed set equals the files on disk (excluding the manifest). |
| Production build | `node tools/build-site.mjs` (Node v24.21.0) | `PASS site: 71 public files, 1712595 bytes`; `diff -r` against the committed export showed no difference |
| Typecheck equivalent | `node --check` on every `.mjs`/`.js` in `dist/` | 39 files, 0 failures. The project is plain JavaScript and has no TypeScript or `tsc`. |
| npm dependencies | `package-lock.json` | Empty graph. Nothing to install or vendor. |

## 3. Tests and interaction checks

| Command | Result |
| --- | --- |
| `node web/tests/app/check.mjs` | 13 passed, 0 failed |
| `node web/tests/panels/check.mjs` | 18 passed, 0 failed |
| `node web/tests/session/check.mjs` | 17 passed, 0 failed |
| `node web/tests/render/check.mjs` | passed (14 groups: brand, character, obstacle, background, music and SFX packs resolve locally, …) |
| `node web/tests/native/check.mjs` | exit 0. Prints `PASS offline regressions and source-bound native evidence. Physical devices were not tested.` and retained lines `FAIL Firefox shared 120 ms media clock sample …`, `UNAVAILABLE webkit` |
| `node tools/test-game.mjs` | 38 tests, 38 pass |
| `node docs/operations/check.mjs` | **Fails**: `Stale evidence or source: deployments/compiled/RunArcade.json`. This is the same on the untouched upstream checkout. It concerns the contract artifact tracked as stale (CR-10), not the static export, and is not fixed here. |
| `npm run check` (Forge/contracts, RPC lanes) | Not run. Out of scope for the static publication. |
| `node publish/http-check.mjs dist` | 17/17 passed: `/` and `/web/` 200 with exact bytes; CSP self-only plus `frame-ancestors 'none'`; relative URLs; empty API/swap settings; manifest digest; all 71 files byte-identical; MIME for module/style/JSON/image/audio; `run.ogg`/`cues.wav` HEAD `Accept-Ranges: bytes`, 206 exact slice, 416 past the end; 404 for `/no-such-page`, `/web/no-such.mjs`, `/media/music/missing.ogg`, `/play/`. `tools/static-server.mjs` itself does not serve `/SHA256SUMS`, so the checker adds that one route as text/plain, as the host contract requires. |
| `node publish/play-check.mjs <shim> dist <out>` | 30/30 passed, Chromium 156.0.8078.4 headless shell. Profiles: desktop 1440×900 (click, Space, ↓) and phone 390×844 at DPR 3 with `hasTouch` (tap ▲ JUMP, CDP touch hold on ▼ DUCK). It covers no wallet request on load or reload, paid controls disabled, first-screen layout, no overflow, music after pressing Sound, SFX cues in play, a collision ending the run with a score, the best surviving a reload, no console errors, no failed or third-party requests. |
| scratch supplementary check | 9/9 passed. `speedAt` rises 7000 → 9500 → 18000 mm/s with distance. In-browser speed rises during a run at both `/` and `/web/` (7000 → 7363). The logo loads with no errors. After death, `peperun.practice.v1` and `peperun.achievements.v1` (`first-finish`, `localOnly: true`, reward `none`) are stored. Only same-origin GETs: 50 requests, no POST or API. |
| scratch keyboard check (reduced motion) | Focus starts on **Play practice**. Enter starts a run, P pauses and focus moves to **Resume**. Tab order: DUCK → JUMP → Reset → Share → Equip Classic → Check swap status → swap fields. The focus ring is a solid 2px gold. 320 wide: no horizontal overflow. |
| Live probe `node publish/http-check.mjs https://peperun.imd.site/` | 6 passed, 11 failed at 2026-11-28T22:27:48Z and again at 2026-11-28T22:47:41Z (this revision): site not yet published (HTTP 404 "No such site"). TLS 1.3 `*.imd.site` was valid. Evidence: `publish/http-check-live-prepublication.json`. |

The Chromium host needed system libraries (`libnss3`, `libgbm1`, …). They were extracted from
Ubuntu packages into the temp directory and loaded with `LD_LIBRARY_PATH`. Nothing was installed system-wide.

## 4. Design probe and Better Interface review

**Probe:** `node .imd/reads/skills/design-critic/scripts/taste.mjs --out test/scratch/taste`, run
with Playwright Chromium at 320, 390 and 1440.
PASS: render, targets (36 controls ≥24px, 30 under 44px), contrast (8 text boxes over the canvas
not measured), tracking, slogans, repetition, copy-budget (50 prose words on the first screen),
chrome, motion.
FAIL: layout (overlap), casing, eyebrows, type-sizes (9 sizes, bar 6), type-faces (monospace
prose), glyphs (`Seed: —`), share (no `og:title`/`og:image`).
The 390 screenshot confirms the first screen shows the logo, `PEPE RUN`, Sound, the HUD, the
stage with **Play practice** and its key hint, and the ▼ DUCK / ▲ JUMP pad.

**Coverage (all six domains)**

| Domain | Status | Evidence / unperformed |
| --- | --- | --- |
| Accessibility | Checked | Native buttons, skip link, focus on load, keyboard start/jump/duck/pause, gold focus ring (computed style; not viewed on a screenshot), reduced-motion context, target sizes from the probe. **Not performed:** screen-reader session, native 200% zoom, physical devices. |
| Layout | Checked | First screen at 390 and 1440, no overflow at 320/390/1440, `/web/` entry. Landscape rule read from source only. |
| Writing | Checked | Action labels (`Play practice`, `Sound: off`), local-only and unverified wording on practice records and achievements, closed paid-panel copy. |
| Typography | Checked | Probe scale and faces, source sizes in `web/css/practice.css`. |
| Colors | Checked | Probe contrast on measurable text. Canvas-overlay pairs not measured. |
| UI | Checked | Pressed pad state, disabled paid controls, dead overlay, no endless animation. |

**Findings (recorded, not fixed: any fix changes the pinned `dist/` bytes)**

| # | Sev. | Location | Finding |
| --- | --- | --- | --- |
| 1 | MEDIUM | `web/index.html:14-16` (`dist/index.html:14-16`) | No `og:title`/`og:image`, so shared links have no card. `media/logo/social-card.png` exists but nothing references it. Probe `share` fails. Needs a new reviewed build upstream. |
| 2 | MEDIUM | `web/css/practice.css:10` | `Press Start 2P`/`VT323` are named but not shipped, so visitors get the system monospace. 15 prose blocks are set in monospace. |
| 3 | MEDIUM | `web/css/practice.css:58,86,122,129`, `web/css/app.css:157` | 9–10px text (HUD labels, key hint, notes, footer) is hard to read on phones. |
| 4 | LOW | `web/css/practice.css` | 9 font sizes against a bar of 6. |
| 5 | LOW | `web/css/practice.css:58` | `.hud dt` uses uppercase via CSS. The probe's "eyebrow" hits are HUD readouts and the key hint, not kickers above headings. |
| 6 | LOW | `web/index.html:172` | `Seed: —` placeholder before the first run. |
| 7 | MEDIUM | `web/css/practice.css:59` | Revision review: at 320 wide the HUD truncates `0.0 m/s` and a long best with an ellipsis. Reproduced in source. |
| 8 | LOW | `web/js/controls.mjs:90-103` | Revision review: `M` is ignored while a button has focus, including initial focus. Reproduced in source. |
| — | — | — | Behaviour defects reported in the revision (cross-tab record overwrite, reset clearing achievements, unreachable *Royal return* in practice, network-switch request with an empty paid API, share before any run) are listed in PUBLICATION.md section 5a. |
| — | n/a | `#playfield` fallback text | The probe's overlap is the canvas fallback text under the overlay. It renders only without canvas support. False positive. |

## 5. Completion

**Complete for the stated pre-publication scope:** source revision delivered, export verified
(71/71, digest matches), rebuild reproduced, HTTP contract, gameplay, sound and local-only results
checked in Chromium. **Publication is not established.** At the check time the exact hostname
was unbound (404 "No such site"). There is no release identifier or receipt, and post-publication
checks are outstanding. **Not tested:** Firefox, WebKit, physical iOS/Android, human listening,
screen readers, native zoom. **Unmet by design:** og tags (finding 1) and the defects in PUBLICATION.md section 5a, because the brief pins the bytes.
**Distribution clearance:** unconfirmed for the artwork, Pepe branding and soundtrack. The requester or rights holder must approve before public release (PUBLICATION.md section 1).

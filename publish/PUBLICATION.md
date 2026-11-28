# Publishing handoff: PEPE RUN free practice at `https://peperun.imd.site/`

The machine-readable result is [`artifacts/publication-result.json`](../artifacts/publication-result.json).
Check results and the design review are in [VALIDATION.md](VALIDATION.md).

## 1. Result

| Item | Value |
| --- | --- |
| Exact URL | `https://peperun.imd.site/` (second entry `https://peperun.imd.site/web/`). No other hostname is used. |
| Mount | Contents of the committed `dist/`, at the domain root |
| Source | `identity-md-launches/launch-3521-publish-free-play-pepe-run` @ `f74a1295e5d9c5b0948253fded6eedbc7d13aa05`, tree copied byte for byte |
| Manifest | `dist/SHA256SUMS` sha256 `f30483fd0b9bfea8c13695f71b351200766b8cb1be7f1987438dfbbf2b6e531a` (matches the brief). All 71 listed files pass `sha256sum -c`. A rebuild reproduces the same bytes. |
| Release identifier | **None yet.** The IMD plane pins the committed export and binds the name after this job, using the goal's single prepaid website allocation. This worker has no publisher receipt to quote. |
| Status | **Handed off, not live.** At `2026-11-28T22:27:48Z` UTC the exact hostname returned `HTTP 404 "No such site … Nothing is published as peperun.imd.site"` for `/`, `/web/` and `/SHA256SUMS`. |
| TLS at check time | TLSv1.3, certificate `*.imd.site` (SAN `DNS:*.imd.site`), Let's Encrypt, valid `Oct 28 2026` to `Jan 26 2027`, chain authorized. The certificate covers the exact hostname. |
| Binding | **Unbound at check time.** DNS and TLS answer for the hostname, but no site is bound to it. This is the expected state before the plane publishes. It is recorded here as a failure to repair in place, by binding this export to this hostname. |
| Incremental cost | **0 incurred.** No publishing, binding, clearance or paid command was run, and no extra charge was requested. |

A preview server, the GitHub repository and local checks do not establish live delivery.
None of them is offered as live evidence.

## 2. What the host must serve

These are the checked behaviours (`publish/http-check.mjs` encodes them):

- `/` → `dist/index.html` and `/web/` → `dist/web/index.html`. HTTP 200, `text/html`, exact bytes.
- `/SHA256SUMS`, served as text, with the digest above. All 71 listed paths are served byte for byte.
  There must be no rewriting, minification, injected scripts or SPA fallback.
- MIME types: `.mjs` and `.js` → `text/javascript` (both are imported as modules), `.css` → `text/css`,
  `.json` → `application/json`, `.webmanifest` → `application/manifest+json`, `.png` → `image/png`,
  `.ogg` → `audio/ogg`, `.wav` → `audio/wav`.
- CSP: both pages carry a self-only meta CSP (`default-src 'none'; script-src 'self'; …`). A header
  copy with `frame-ancestors 'none'` appended is preferred.
- Byte ranges on audio: `Accept-Ranges: bytes`, `206` with an exact `Content-Range`, and `416` past the end.
- Missing paths return a genuine `404` and never the app HTML.
- The paid surface stays closed: `peperun-api` and `peperun-swap-policy` are empty in both pages,
  and roles and addresses are `null` in `deployments/chain-1.json`. The hosting configuration
  adds no API proxy, swap policy or credentials.

## 3. Pre-publication results (local, built files served unchanged)

| Check | Result |
| --- | --- |
| HTTP contract, `node publish/http-check.mjs dist` | 17/17 passed (entries, CSP, relative URLs, closed settings, manifest digest, 71-file comparison, MIME, ranges on `run.ogg` and `cues.wav`, four 404s) |
| Gameplay, `node publish/play-check.mjs <playwright> dist <out>` | 30/30 passed, Chromium 156 headless: desktop 1440×900 with keys, phone 390×844 with touch |
| Supplementary (scratch) | 9/9 passed: `/` and `/web/` boot, speed rises during a run, local record and achievement stored, only same-origin GETs |

## 4. Post-publication checks (to run against the publisher's receipt)

Not run: the site was not live when checked. After the plane reports the release, run:

```sh
node publish/http-check.mjs https://peperun.imd.site/ post-publication.json   # expect 17 passed, 0 failed
node publish/play-check.mjs /path/to/playwright/index.mjs https://peperun.imd.site/ /tmp/pub-play
```

Record the receipt's release identifier, the UTC time, both entries' status and TLS, the
manifest digest, the 71-file comparison, range results and gameplay. If any check fails,
record the failure against this hostname and repair it in place. Do not switch hostnames.

## 5. Not covered

Firefox, WebKit, physical iOS/Android devices, listening by a person, screen readers and 200%
zoom were not tested by this worker. Every live-host check is outstanding until publication.

## 6. Repository path budget

`.gitignore` no longer ignores `/dist/`, so the committed export is part of the submission.
Budget for this change: `dist/` is 72 files and 1,712,595 public bytes plus the manifest
(about 1.7 MB uncompressed). No other path is un-ignored. `node_modules/`, caches and
`test/scratch/` stay ignored.

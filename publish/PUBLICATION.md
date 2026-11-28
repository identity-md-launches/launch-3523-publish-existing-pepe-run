# Publishing handoff: PEPE RUN free practice at `https://peperun.imd.site/`

The machine-readable result is [`publication-result.json`](publication-result.json).
Copies are also written to `artifacts/` for the plane, but that directory is excluded from Git on this machine, so the tracked copies under `publish/` are the record.
The raw live probe is [`http-check-live-prepublication.json`](http-check-live-prepublication.json).
Check results and the design review are in [VALIDATION.md](VALIDATION.md).

## 1. Result

| Item | Value |
| --- | --- |
| Exact URL | `https://peperun.imd.site/` (second entry `https://peperun.imd.site/web/`). No other hostname is used. |
| Mount | Contents of the committed `dist/`, at the domain root |
| Source | `identity-md-launches/launch-3521-publish-free-play-pepe-run` @ `f74a1295e5d9c5b0948253fded6eedbc7d13aa05`, tree copied byte for byte |
| Manifest | `dist/SHA256SUMS` sha256 `f30483fd0b9bfea8c13695f71b351200766b8cb1be7f1987438dfbbf2b6e531a` (matches the brief). All 71 listed files pass `sha256sum -c`. A rebuild reproduces the same bytes. |
| Release identifier | **None yet.** The IMD plane pins the committed export and binds the name after this job, using the goal's single prepaid website allocation. This worker has no publisher receipt to quote. |
| Status | **Handed off, not live.** At `2026-11-28T22:47:41Z` UTC (first probe `22:27:48Z`, same result) the exact hostname returned `HTTP 404 "No such site … Nothing is published as peperun.imd.site"` for `/`, `/web/` and `/SHA256SUMS`. |
| TLS at check time | TLSv1.3, certificate `*.imd.site` (SAN `DNS:*.imd.site`), Let's Encrypt, valid `Oct 28 2026` to `Jan 26 2027`, chain authorized. The certificate covers the exact hostname. |
| Binding | **Unbound at check time.** DNS and TLS answer for the hostname, but no site is bound to it. This is the expected state before the plane publishes. It is recorded here as a failure to repair in place, by binding this export to this hostname. |
| Distribution clearance | **Unconfirmed. The rights holder must provide approval for the existing artwork, Pepe branding and soundtrack before public release.** Records: [logo and Pepe name/character](../media/logo/PROVENANCE.md#cost-and-rights), [background artwork](../media/backgrounds/README.md#provenance-and-rights) ([provenance.json](../media/backgrounds/provenance.json)), [soundtrack](../media/music/README.md#provenance-and-rights). The requester or rights holder supplies the approval. This worker requested and paid for no clearance. |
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
node publish/http-check.mjs https://peperun.imd.site/ publish/http-check-live-postpublication.json   # expect 17 passed, 0 failed
node publish/play-check.mjs /path/to/playwright/index.mjs https://peperun.imd.site/ /tmp/pub-play
```

Record the receipt's release identifier, the UTC time, both entries' status and TLS, the
manifest digest, the 71-file comparison, range results and gameplay. If any check fails,
record the failure against this hostname and repair it in place. Do not switch hostnames.

## 5. Publisher handoff: open items before release

1. **Distribution clearance: unconfirmed.** Hold public release until the requester or rights holder approves
   the existing artwork, the Pepe branding and the soundtrack (records linked in section 1). No clearance
   cost has been incurred. Any charge for clearance must be reported to the requester before it is incurred.
2. **Binding: unbound.** Bind exactly `peperun.imd.site` to this export with the goal's single prepaid
   website allocation. Report any extra charge before it is incurred. Do not substitute another hostname.
3. **Receipt.** Put the release identifier and post-publication results into
   `publish/publication-result.json` (and its `artifacts/` copy), replacing the `null` values.

## 5a. Known defects in the pinned revision (reported by review, not fixed here)

The brief pins `dist/SHA256SUMS` to `f30483fd…6e531a`. Fixing any of these changes `dist/` bytes and that
digest. Each needs a separately approved source revision and a new pin. All of them reproduce in the source:

| Location | Defect |
| --- | --- |
| `web/js/storage.mjs:79-91` | Each tab caches records at load, and a finish overwrites the stored value. If `/` and `/web/` are open together, a finish in one tab can erase the other tab's run and play count. No `storage` listener refreshes the views. |
| `web/js/main.mjs:188` | **Reset practice records** also calls `achievements.reset()`, so local achievements are deleted although the confirmation mentions only best and ranking. |
| `web/js/app/panels.mjs:149` | The practice achievement list shows *Royal return*. Practice runs always have Royal off (`web/js/session.mjs`), so it cannot be unlocked. |
| `web/js/app/ui.mjs:90,104` | With a wallet on another chain connected, **Switch to Ethereum mainnet** appears and sends `wallet_switchEthereumChain`, even though the paid API is empty. No transaction or signature is requested and all paid controls stay disabled. |
| `web/js/app/ui.mjs:266` | **Share my best** is enabled before any run and copies a "0 m" result. |
| `web/js/controls.mjs:90-103` | `M` (sound) is ignored while a button has focus, including the initial focus on **Play practice**. |
| `web/css/practice.css:59` | At 320 wide the four-column HUD truncates values with an ellipsis (`0.0 m…`, `1,000…`). |
| `web/index.html:14-16` | No `og:title`/`og:image`, although `media/logo/social-card.png` ships. |

## 6. Not covered

Firefox, WebKit, physical iOS/Android devices, listening by a person, screen readers and 200%
zoom were not tested by this worker. Every live-host check is outstanding until publication.

## 7. Repository path budget

`.gitignore` no longer ignores `/dist/`, so the committed export is part of the submission.
Budget for this change: `dist/` is 72 files and 1,712,595 public bytes plus the manifest
(about 1.7 MB uncompressed). No other path is un-ignored. The result JSON files are tracked under `publish/` (about 32 KB). No ignore file was changed. `node_modules/`, caches and
`test/scratch/` stay ignored.

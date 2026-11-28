# PEPE RUN

PEPE RUN is a deterministic browser endless runner with free practice and an
Ethereum weekly-jackpot system. This checkout continues the existing project
from [the previous trunk](https://github.com/identity-md-launches/goal-3502-build-audit-deploy-pepe/tree/6083f1b5db4c14344351876ca9d2d057b768ad85).
Practice uses local scores with zero jackpot eligibility. The free build is a
reproducible, unpublished candidate. Paid play remains closed, with critical
browser input defects, score-integrity risks, stale deployment artifacts and
unverified release prerequisites. See the [release gates](docs/operations/release-gate.md)
and [audit triage](docs/audit/triage/ledger.md).

Game, permanent skin and weekly Royal prices are 1, 5 and 10 IMD. The contract
routes purchases 50% to the weekly jackpot, 25% by direct transfer to
`0x000000000000000000000000000000000000dEaD` and 25% to
`0x83027AD9d0D5374335086c539dADD1db983441B0`. The sink removes tokens from
circulation and **totalSupply remains unchanged**. The highest verified score
wins the pot at weekly close, Sunday 20:00 UTC. Ties go to the lower entry ID.
The pot rolls over when no score qualifies. Royal gives one extra life per run
during its purchase week, alongside the 20 permanent skins.

| Path | Contents |
| --- | --- |
| `src/`, `test/` | Solidity and Foundry suites, integrated lifecycle and review harnesses |
| `game/`, `shared/` | Deterministic engine, replay fixtures and shared achievements |
| `backend/`, `services/` | Protocol, SQLite, admission, runtime, replay, indexer, projections, API and settlement |
| `web/`, `media/` | Browser client, wallet and swap UI, six reusable media packs and checks |
| `deployments/`, `script/` | Deployment preparation and evidence tools, with stale prepared artifacts tracked under CR-10 |
| `docs/` | [Operations](docs/operations/release-gate.md), [publication](docs/operations/publication.md) and reviews |
| `tools/`, `dist/`, `test/scratch/` | Entry points, generated static output and disposable check staging |

## Local checks

Use Node >=22.13 with `node:sqlite`, Python 3 for the background pack,
Foundry and pinned solc `0.8.26`. Core scripts use vendored dependencies.
Install or cache the pinned compiler before offline Foundry commands.

| Command | Evidence |
| --- | --- |
| `npm test` | All discovered Node `*.test.mjs` suites outside scratch and dependencies |
| `npm run check` | Offline Node tests, component checks and Forge regression tests excluding the three explicitly RPC-required fork contracts |
| `node docs/operations/check.mjs` | Report/source pin freshness, rebuilt published-file manifest and closed release gates |
| `npm run test:game` | Game-only tests |
| `npm run fixtures:game` | Replay fixture regeneration. Review the resulting diff. |
| `npm run site` | Default practice-only build under `dist/` |
| `npm run serve` | Local preview at `http://127.0.0.1:8080/` after the build |

The offline aggregate checks the retained episode-3 browser evidence against
its audited snapshot and checks that current audited source bytes still match,
with the handoff orchestration change explicitly pinned. Historical episode-2
results are archived. The aggregate excludes generated directories from test
discovery. The transport suite runs once through its own component harness,
which applies its existing deadline. A timeout, test failure or missing
required test counts as a failed step. Release-lane outcomes are separate.

## Mandatory release lanes

- `node tools/check.mjs --lane fork` needs `IMD_FORK_RPC` for the pinned arcade,
  contract audit and integration transactions and `SWAP_FORK_RPC_URL` plus
  Anvil for swap execution. The episode-3 contract-review fork exercised real
  IMD at block 26,511,406. CR-02 fixed the earlier EIP-7702 fork signer fixture
  failure. Earlier fork evidence and fresh runs are recorded separately.
- `node tools/check.mjs --lane browser --driver /path/to/playwright-core/index.mjs`
  builds the default bundle, executes Chromium, Firefox and WebKit checks and
  probes exact hosted content. The paid cases use isolated fixtures. Device
  play, real wallet tests and listening have separate evidence requirements.
- `node tools/check.mjs --lane sepolia` needs `RPC_URL` for Sepolia and actual
  finalized receipts for both contracts and the lifecycle. It verifies through
  the read-only rehearsal command. A missing prerequisite, zero tests or
  incomplete evidence cannot pass a required lane.

## Static build

```sh
node tools/build-site.mjs
(cd dist && sha256sum -c SHA256SUMS)
```

The build follows the explicit public graph in `tools/site-graph.mjs`.
It rewrites root HTML asset paths for direct root serving and preserves the
strict CSP. Both HTML entry points ship closed by default with empty API/swap
settings and unset contract/role addresses. Private service code, SQLite,
fixture data and generators are excluded. For MIME, CSP, range handling,
domain, manifest and rollback, see the [publication handoff](docs/operations/publication.md).

## Publishing this build (peperun)

This repository delivers the static export for **`https://peperun.imd.site/`**. The tree is
commit `f74a1295e5d9c5b0948253fded6eedbc7d13aa05` of
`identity-md-launches/launch-3521-publish-free-play-pepe-run`, copied unchanged. The export is the
committed `dist/`, mounted at the domain root (`/` and `/web/`). The host serves those bytes and
does not rebuild. The publication result and host contract are in
[publish/PUBLICATION.md](publish/PUBLICATION.md) and
[publish/publication-result.json](publish/publication-result.json).
Distribution clearance for the artwork, Pepe branding and soundtrack is unconfirmed. The rights holder must approve before public release. Checks and the design
review are in [publish/VALIDATION.md](publish/VALIDATION.md); design tokens are in [DESIGN.md](DESIGN.md).

**Install.** You need Node.js 22.13 or later. The project has no npm dependencies
(`package-lock.json` is an empty graph), so `npm install` installs nothing.

**Preview the committed export, unchanged:**

```sh
node publish/preview.mjs dist 8080     # then open http://127.0.0.1:8080/  (second entry: /web/)
npm run serve                          # alternative: the project's own server at http://127.0.0.1:8080/
```

Any static server works if it serves both `.mjs` and `.js` as JavaScript.

**Rebuild and verify:**

```sh
node tools/build-site.mjs              # writes dist/: 71 files + SHA256SUMS, 1,712,595 bytes
(cd dist && sha256sum -c SHA256SUMS)   # all 71 OK
sha256sum dist/SHA256SUMS              # f30483fd0b9bfea8c13695f71b351200766b8cb1be7f1987438dfbbf2b6e531a
node publish/http-check.mjs dist       # host contract: entries, CSP, MIME, manifest, 71 files, ranges, 404s
```

If either hash differs, the build is not the pinned one. Do not publish it. After publication,
run `node publish/http-check.mjs https://peperun.imd.site/ out.json` and the play check against
the live URL (PUBLICATION.md section 4).

**Results recorded for this delivery** (2026-11-28 UTC, Chromium 156 headless; details in VALIDATION.md):

- Integrity: the manifest digest matches, 71/71 files OK, and the rebuild is byte-identical.
- Project suites: app 13/13, panels 18/18, session 17/17, render 14 groups, native offline PASS,
  game 38/38. `node --check` on 39 modules: 0 failures. There is no TypeScript, so there is no `tsc`.
  `docs/operations/check.mjs` fails on a stale contract artifact pin (also fails upstream; not part of the export).
- HTTP contract (local): 17/17. Play check: 30/30 at 1440×900 (keys) and 390×844 (touch).
  Supplementary: 9/9 (both entries, rising speed, local records and achievements, same-origin GETs only).
- Live: **not published at check time.** `peperun.imd.site` returned 404 "No such site" with valid
  TLS. There is no release identifier yet. Incremental cost incurred: 0.
- Not tested: Firefox, WebKit, physical phones, listening by a person, screen readers, native zoom.

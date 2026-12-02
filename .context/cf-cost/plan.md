# Cut nemar-api Cloudflare cost (#2633)

Status: DRAFT, awaiting owner approval.
Written: 2026-12-02 by the lead (Opus, xhigh), from epic #2633 and sub-issues #2634, #2635 and #2636.
Owner decisions already made (2026-12-02): yes to all three issues; plan with the lead, run through the manager loop; epic-dev structure where it fits.
Decided by the owner and outside this plan: nobody sets a Cloudflare spend limit (hitting one stops the API).
Out of scope: Workers AI ($14.14 in November), which no sub-issue covers (question Q2).

## 0. How the manager uses this plan

### Start prompt

```text
You are the manager of nemar-cli cf-cost (#2633).
Run one tick of the runbook at /Users/yahya/Documents/git/nemar/nemar-cli-worktrees/cf-cost/.context/cf-cost/runbook.md, exactly as written, using the project:manager-loop skill.
The state is the board beside it: /Users/yahya/Documents/git/nemar/nemar-cli-worktrees/cf-cost/.context/cf-cost/board.md.
Your manager id is mba-claude-opus-cfcost, the same on every tick.
Do not write product code.
Do not change the plan, a card, a gate, the parity, or a budget limit.
When the runbook says to stop or to ask, or does not cover what you see, record it on the board, ask the owner with a structured question, and stop that thread of work.
```

Run on Claude Code as `/loop` followed by the start prompt, with no interval.
Pacing: 30 minutes while workers run, 60 while everything waits on people.
The manager id differs from the quick-wins loop's (`mba-claude-opus`) on purpose: the two loops hold separate boards and separate leases.

### The tick

`runbook.md`, which follows the skill's tick and adds this project's rules.

### Precedence

The owner's later instructions override this plan and are logged with `decide`.
The repository's `AGENTS.md` and `.rules/` override this plan; no exceptions are claimed.

### Merge authority

The manager may merge, after the skill's merge gate:

- S1, S1R and S2 into `dev` (S2 only after question Q3 is answered "accept");
- S3 and S5 into the epic branch `feature/issue-2635-epic-path-index` (squash, as `.rules/git.md` says for phase PRs);
- S6, the epic branch into `dev`, only after question Q4 is answered "approve" and every check of the full CI run is green; never with `--admin`.

The manager never merges: a `dev` to `main` release pull request, the plan's own draft pull request (the owner merges it at CP4), any pull request in another repository, or anything with a deploy step of its own.
It never deploys, never runs a migration, never changes a Cloudflare dashboard, zone, WAF or rate-limit setting, and never sets a spend limit.

### Outward actions this plan authorizes (the owner's request of 2026-12-02)

- Posting S4's verified findings as one comment on #2636 (the manager posts the worker's draft verbatim, after verifying it).
- One closing comment on each of #2634, #2635 and #2636 when its production gate passed, quoting the numbers; the manager closes those three issues. The owner closes #2633.
- The phase sub-issues of #2635 and the epic branch, created by the lead at L1 with `project:epic-dev`.
- At most one new issue for a code cause of the nm000254 503s, filed by the lead at L2 from S4's proposed body, when the fix does not become a step of this plan.

Nothing else outward: every Cloudflare change, every release and every measurement read from billing is an owner step (section 3).

### Questions that may take a default

None.

### Routing

Tiers map to models in the board's Parity table: worker is Sonnet xhigh, worker-hard and lead are Opus xhigh, reviewers are Sonnet xhigh (the owner's rule).
No frontier trigger: Fable only when the owner asks.
The advisor (lead tier) is consulted, before any fix, on a finding that touches the visibility gate, the scoping of a cache key, ETag freshness, or a secret in a logged path; once on S2's ADR before Q3; and whenever S5's differential test reports a mismatch.

## 1. Goal and baseline

Bring the account to the included allowances, or as near as possible, without losing the diagnostics NEMAR relies on or slowing downloads.

Baseline, read by the owner on 2026-12-02 from the Cloudflare dashboard (quoted from the issues; the lead could not read billing):

| Item | November cycle (Oct 29 to Nov 28) | Now |
| --- | --- | --- |
| Total | $274.44 | |
| Workers CPU | $156.76, 7.87B CPU ms | data-file 302: median 23 to 28 ms, P90 164 ms, P99 578 ms; memory median 62 MB (nemar-api Metrics, 24 h to 2026-12-02) |
| Observability logs | $81.60, 155.6M events (about $60 of it on the 2026-11-24 spike of 53.5M data requests) | about 1.5 GB a day under volume pricing (50 GB per cycle included, then $0.25 per GB, since 2026-12-01) |
| Workers requests | $20.10 | 995k invocations in 24 h; 830k (83%) through the Chicago colo |
| Workers AI | $14.14 | not in this plan |
| Errors | | about 8k 503s an hour on nm000254 v1.0.0 (`plain object HEAD returned HTTP 403`) |

Checked by the lead against Cloudflare's published prices (computed, not measured): $0.60 per million events past 20M gives 156M events; $0.30 per million requests past 10M gives about 77M requests; $0.02 per million CPU ms past 30M gives 7.87B ms. The three are consistent.

Expected effect, computed: logs fall by roughly the sampling rate (S1R) times the share left after the logger lines go (S1); CPU per data-file request falls from a full manifest scan (20 ms wall for nm000254's 3.4 MB manifest, measured by the lead with `Server-Timing` on 2026-12-02; about 140 ms for nm000281's 43 MB under local workerd, ADR 0072) to one shard lookup; request count falls only if S4's decision and the owner's step O3 turn the bulk client away.

## 2. Steps

Each step has one card in `cards/`, dispatched verbatim; the board's Steps table carries order, state and dependencies.

| ID | Goal (one sentence) | Gate (summary; the card has the literal commands) | Depends | Tier | Timebox | Base |
| --- | --- | --- | --- | --- | --- | --- |
| S1 | Production stops writing the two logger lines and the per-request reject lines, and every 5xx on every host writes one unsampled Analytics Engine point carrying its ray id | entry-point test: a 503 writes exactly one point, a 302 none; logger-absent pin; three revert checks | none | worker | 4h | dev |
| S1R | Production samples Workers Logs at the owner's Q1 rate; staging keeps 1 | TOML test pins both rates; revert check | Q1 answered | worker | 1h | dev |
| S4 | The bulk client and its share are named, a decision is recommended, the nm000254 503s are explained, and exact owner steps exist for any WAF rule | findings draft with measured counts; manager verifies and posts on #2636 | none | worker-hard | 4h | none (read-only) |
| S2 | An ADR, proposed, decides how a data-file request is answered without a scan and states the index's integrity rules (I1 to I10), with measured scan costs | ADR index test; every invariant ID present; advisor design review; Q3 | none | lead | 1d | dev |
| L1 | The epic branch and phase issues exist and the S3 and S5 cards match the accepted ADR | `card` passes on S3 and S5; epic branch exists | S2 | lead | 2h | plan branch |
| S3 | A module builds, stores and reads the path index, proven equal to `ResolvePathQuery`'s file answers, with no route change | differential tests over the corpus; build memory bound; bench thresholds | L1 | worker-hard | 1d | epic |
| S5 | The file route answers file paths from the index and every response stays byte-identical | no existing test file modified; new route differential tests; freshness and gate tests | S3 | worker-hard | 1d | epic |
| S6 | The epic merges into `dev` with full CI green, a seam review and the owner's approval | `gh pr checks` all green on the final head; Q4 | S5 | worker | 4h | dev |
| S7 | Staging shows file requests answered from the index | read-only probes on data-test.nemar.org: 95% `desc="index"`, manifest p50 under 5 ms, p90 under 20 ms | S6 | worker | 2h | none (read-only) |
| L2 | O3's card holds S4's exact owner steps, or O3 is dropped | `card` passes on O3, or O3 is `dropped` with a log line | S4 | lead | 1h | plan branch |
| O0 | Optional, owner: set the Q1 rate in the dashboard now | the owner's dashboard reading | Q1 answered | owner | - | - |
| O1 | Owner: release S1 and S1R | `/health` version on api.nemar.org equals the release | S1, S1R | owner | - | - |
| O2 | Owner: read logs and errors after O1 | ingest per million requests at most one third of baseline; a 5xx findable by ray id | O1 | owner | - | - |
| O3 | Owner: apply S4's WAF or rate-limit step, if any | the card's literal checks | L2 | owner | - | - |
| O4 | Owner: release the path index | `/health` version | S7 | owner | - | - |
| O5 | Owner: read CPU after O4 | median under 5 ms, P90 under 20 ms at comparable traffic | O4 | owner | - | - |

Owner steps carry Tier `worker` on the board (the skill has no owner tier) and are never dispatched: they start `blocked` and the manager moves each to `owner` when its dependencies are done.

### 2.1 Logs (#2634): S1, S1R, O0, O1, O2

Why it is the first step: logs bill every day, and the change is small.

- **The logger lines go everywhere.** Every data.nemar.org request is rewritten to `/data/...` and re-enters `api.fetch`, so it passes `accessLogger()` (`backend/src/index.ts`) and writes `<--` and `-->` lines beside the platform invocation log, which already records method, URL, status, wall and CPU time.
  Zarr and MCP hosts bypass `api` and log only the invocation, which would explain why November averaged about 2.0 events per request rather than 3 (computed from the bill; not measured per host).
  `redactSecretPaths` stays: the maintenance refusal line still prints a path.
- **The three reject lines in `loadPublishedDataset` go.** They fire once per request for a bad, missing or private id; the invocation log records each 404.
- **Failures stay findable without full logs.** Head sampling keeps or drops a whole invocation (Cloudflare's Workers Logs page: "All logs within the context of the request are collected"), and nothing keeps errors outside the sample.
  So S1 adds one middleware, first on `app`, that writes one Analytics Engine point (dataset `nemar_api_errors`, `nemar_api_errors_dev` on staging) for every response at or above 500 and every uncaught exception, on every host, with the `cf-ray` value.
  A failing request is then counted exactly and found by its ray id; its sampled log line, when kept, carries the detail.
  A separate dataset keeps `nemar_access_metrics`' blob layout, which nemar-observability reads, untouched.
- **The rate is the owner's (Q1).** Recommendation: 0.1.
  Both 0.1 and 0.2 pass #2634's gate (two thirds less) on their own, and both keep current traffic inside the 50 GB allowance.
  For diagnostics the two are alike: frequent events (the bulk client's shape, status mixes) are richly sampled at either rate, and rare events (one admin call, one cron run) are lost at either rate, while failures are recorded unsampled by S1.
  So headroom decides: at about 1.5 KB ingested per request (1.5 GB a day over about 1M requests a day, computed), a 53.5M-request day like 2026-11-24 ingests about 8 GB at 0.1 and 16 GB at 0.2 (a third of the cycle's allowance in one day).
  The rate is one line, reversible at the next release, and the owner can also set it from the dashboard at once (O0).
- **Release path.** `main` takes only `dev` to `main` release pull requests (the last 15 merges into `main` were all releases, several a day), and a hotfix branched from `main` would need a hand version bump, which `AGENTS.md` forbids.
  So the fast path is: S1 and S1R merge into `dev` as standalone pull requests (not through an epic), then the owner cuts the next release (O1).
  That release carries everything else on `dev`, including the quick-wins loop's merges, so the owner's release review applies.
  O0 cuts the bill before the release: production deploys only from `main`, so a dashboard rate holds until O1 deploys the same value from the file.

### 2.2 The manifest path index (#2635): S2, L1, S3, S5, S6, S7, O4, O5

**Why each file request rescans.** `fileOrIndexHandler` runs `queryManifest` with `ResolvePathQuery(rawPath)`, which streams the whole version manifest through the tokenizer (`manifest-scan.ts`) to answer one path, because the verdict must be `JSON.parse`'s (a document broken after the wanted entry is still malformed).
The edge copy (ADR 0072) removes the S3 read inside its 60-second trust window but not the scan; the per-isolate answer memo removes the scan only for the same path on the same isolate, keyed `resolve:<path>`.
A client walking every file, or a download manager splitting each file into Range requests across connections and isolates, misses the memo nearly every time: O(manifest) CPU per request.
`manifest-scan.ts` already names the fix: "a per-directory index written at publication is the follow-up that removes it."

**Integrity rules any index must keep** (S2's ADR states each by ID and how it is kept):

- I1. The visibility gate (`loadPublishedDataset`) and version resolution run before the index is read, exactly as before the manifest is read (ADR 0066, ADR 0072).
- I2. The index is keyed by dataset and version and by the manifest object's S3 ETag, never content-addressed across datasets, under a path no public route serves (ADR 0066).
- I3. The index is consulted only with an ETag the manifest's edge copy currently vouches for: inside the 60-second trust window or just confirmed by a 304 (ADR 0072). A rewritten manifest has a new ETag, so an old index is unreachable.
- I4. An index exists only for a manifest the scanner accepted whole; a malformed, truncated or `files`-less manifest never gets a usable index.
- I5. The index answers only what `ResolvePathQuery` would answer as `kind: "file"`; a directory, an absent path, an invalid path, the tombstone walk, `metadata.json` and `manifest.json` keep today's scan.
  An absent key falls back to the scan; the index never returns a 404 of its own.
- I6. Duplicate keys, a second `files` member, an array `files`, a non-object entry, or keys out of strictly ascending UTF-16 order make a manifest non-indexable: no index, and every request scans as today. (With strictly ascending keys no key repeats, so the one entry is `JSON.parse`'s last-wins value.)
- I7. Lookup treats keys as own data, so `__proto__` and other special names behave as `JSON.parse` builds them.
- I8. Building never holds the manifest: memory stays bounded by a shard, not the document (#1502).
- I9. The annex delivery rules are unchanged: an exact-size plain-object HEAD before a 302, chunk fallback only on a definitive 404, fail closed otherwise (ADR 0095); git-tracked files keep the broker path (ADR 0066).
- I10. Every response the index answers is identical in status, headers and body to the scan's, except the `Server-Timing` manifest stage (`desc="index"`).

**Recommended design (S2 measures it and either accepts it or overturns it with numbers).**
Lazily built, ETag-keyed, contiguous shards in the Workers Cache API:

1. When a request falls back to the scan, a builder visitor runs beside the query in the same pass.
   It requires strictly ascending keys and object values (I6) and cuts the entries, in document order, into shards of at most 512 entries or 256 KiB of JSON, whichever comes first.
   Each shard is a JSON array of `[path, entry]` pairs, stored with `cache.put` as it fills (at most two in flight, through `waitUntil`).
2. After the scan returns `ok` and every shard is stored, a header is stored last: format `v1`, the ETag, the entry count, the manifest header fields the scan returned, and the first path of each shard.
   A build that breaks a rule, fails a put, or ends in a malformed verdict stores no header, so it is never used (I4).
3. Keys sit beside the edge copy's: `__nemar-internal/manifest-index/v1/<dataset>/<version tag>/<etag>/header.json` and `.../shard-<n>.json`, with the edge copy's seven-day lifetime.
4. Lookup: the edge copy's ETag under ADR 0072's rules (I3), then the header, a binary search of the first paths, one shard, and an exact own-key match (I7).
   The header and recent shards also go in the existing answer memo, inside its 4 MiB cap, so Range-split requests on one isolate do no cache reads.
5. A hit answers `{ header, entry }` to the same code that a scan's `file` answer reaches today; a miss scans (and builds).
   `Server-Timing` reports `desc="index"`.

Why this design: it is free per read (the Cache API, like the edge copy and the `manifest.json` response cache, ADR 0095); it needs no new binding, database or owner action; it holds one shard, not the manifest; and every failure mode is "scan as today".
Costs it accepts: each data center builds its own copy once per ETag (Chicago carries most traffic), concurrent misses may build the same index twice (identical bytes, idempotent), and a manifest out of order never benefits (nm000254's 8,696 keys are strictly ascending, checked by the lead; nm000281's were seen ascending in three sampled ranges, `backend/test/helpers/large-manifest.ts`).
The largest manifest (nm000281, 102,532 entries) makes about 200 shards; the 150,000-entry test manifest about 300; the build refuses past 600 shards to stay inside the subrequest limit.

Alternatives S2 must weigh in "Alternatives considered":

- Hash-sharded shards (needs every entry in memory, or multi-part shards and several reads per lookup).
- A D1 table in a separate database, built by a queue consumer (global and eviction-proof, but a new database is an owner action, every request adds a D1 round trip, and storage grows with every indexed version; never `nemar-db`, whose hourly export already locks reads).
- KV or R2 (per-read charges past the included 10M reads: about $33 a month for KV and $24 for R2 at November's 76M requests, computed).
- A sidecar index written at publication (every in-place manifest writer, in this and other repositories, must also rewrite it; it still needs I3's ETag check).
- A whole-manifest memo per isolate (breaks I8 for the large manifests that cost the most).
- Caching the plain-object HEAD per annex key for a short window (saves a subrequest, not CPU; an amendment to ADR 0095, so out of this ADR unless S2 argues it in).

**Phases (epic-dev, after L1).** S3 builds the index module without touching a route; S5 wires it into the file route; S6 merges the epic into `dev` after the full CI run and a seam review; S7 measures on staging after the dev deploy; O4 releases; O5 reads production.
The epic branch is `feature/issue-2635-epic-path-index`: `.github/workflows/test.yml` runs pull-request CI only for bases matching `feature/issue-*-epic-*`, so another name would leave phase PRs with no checks.

### 2.3 The bulk client and the nm000254 503s (#2636): S4, L2, O3

What the lead verified on 2026-12-02 (22:12 UTC, read-only, named User-Agent):

- **The steering option in the issue does not bypass the Worker.** Since ADR 0095 (2026-10-09) every `url` in `manifest.json` is the data-plane `bytes_url`; nm000254 v1.0.0's `manifest.json` lists 8,696 entries, all on data.nemar.org. Each file is still one Worker request.
- **nm000254 has no archive**: its landing JSON says "dataset 255.9 GB exceeds 100.0 GB archive limit; use direct download". The archive is the only route that moves a whole dataset in one request; a git-annex or DataLad clone that fetches from S3 directly would be the per-file route that skips the Worker (not verified for nm000254).
- **The issue's example 503 did not reproduce**: `sub-15/ses-01/eeg/sub-15_ses-01_task-dme_run-02_recording-respiratory_physio.tsv.gz` answered 302 (`Server-Timing: gate;dur=34.0, manifest;dur=20.0;desc="fresh"`, colo LAX), and its plain object answers an anonymous HEAD 200 with the manifest's size (213,516 bytes).
- Anonymous S3 answers 403 both for a missing key and for a listing; the Worker signs its HEAD (`fetchS3Object`), and only a definitive 404 lets the route try chunks (ADR 0095).

S4 is read-only: it sizes the client from a bounded `wrangler tail` and the owner's dashboard queries, probes nm000254 within a request budget, reads the code and the bucket-policy history, and recommends one of: leave it (after S5 each request costs one lookup), a per-IP rate-limit rule on data.nemar.org, or another step the owner chooses.
Any WAF or rate-limit rule is an owner step (O3) with the exact expression, action, period and threshold; no worker touches Cloudflare.

## 3. Owner steps and the numbers the owner reads

Workers cannot read billing or the dashboard; these readings are the plan's production gates.
Before O0 or O1, the owner records the baseline: for the three full UTC days before the change, Billing > Billable usage, the observability logs line (GB ingested per day), and nemar-api > Metrics, requests per day.

| Step | The owner reads | Passes when |
| --- | --- | --- |
| O2 | the same two numbers for the two full UTC days after the later of O0 and O1 took effect; the Analytics Engine query in `cards/O2.md` | GB per million requests is at most one third of the baseline's, and a 5xx from those days is found by its ray id in `nemar_api_errors` (or none occurred, recorded as such) |
| O5 | nemar-api > Metrics for the 24 hours ending at least 24 hours after O4's deploy: CPU time median and P90, invocations, memory median, exceeded-CPU and exceeded-memory counts | CPU median under 5 ms and P90 under 20 ms, with invocations between 0.5 and 2 times the baseline's 995k |
| CP4 | the December cycle so far, per product | informational: the closing note on #2633 |

The owner answers each reading through a board question; the manager records the numbers with `decide`.
A failed gate goes to the advisor (lead tier) with the numbers; the plan is not changed by the manager.

## 4. Owner questions

Asked now (on the board):

- **Q1** (S1R, O0): the production head sampling rate. Options: 0.1 (Recommended) / 0.2 / keep 1.0. Default none.
- **Q2** (CP4): Workers AI is in no sub-issue. Options: file a fourth sub-issue to measure and cut it (Recommended) / leave it out. Default none.

Asked later by the manager, text fixed in `runbook.md`:

- **Q3** (S2): accept the ADR as written, accept with named changes, or reject.
- **Q4** (S6): approve the epic merge into `dev`.
- **Q5, Q6** (O2, O5): the numbers read.

## 5. Budget and capacity

Slots: `claude-worker` up to 2 at once (the quick-wins loop runs up to 6 on the same machine), `claude-opus` 1 for lead steps.
Per dispatched step: 1 implementer, 1 or 2 reviewers, 1 delta reviewer when round 1 was substantial, about 1 fix dispatch: 4 to 5 agents.
Ten dispatched steps (S1, S1R, S2, S3, S4, S5, S6, S7, L1, L2), about 45 agents in all, over about five working days.
Agents today: 20. Advisor consults: 4 for the whole plan.
Critical path: S2 (1 day) to Q3 to L1 to S3 (1 day) to S5 (1 day) to S6 (full CI, about 80 minutes, plus Q4) to S7 to O4 to O5 (one day of readings): about six working days if the owner answers within a day.

## 6. Collisions, checkpoints and risks

`queue.md` (collisions with this plan's own steps and with the quick-wins loop), `checkpoints.md`, `risks.md`.

## 7. Pack review

Not yet run.
Before the first tick, an executability reviewer (worker tier) and a design reviewer (lead tier) read this pack, each fresh; every finding gets a disposition in an appendix here, and `manager_board.py card` runs on every card.

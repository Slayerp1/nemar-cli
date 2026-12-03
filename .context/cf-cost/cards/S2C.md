# Card S2C: Per-path answer cache for data-file requests (kept or dropped at L1)

Status: ready
Tier: worker-hard
Timebox: L, 1 day; escalate at 2 days or two failed approaches
Needs: none
Depends: L1 (L1 keeps this step only under the rule in S2's ADR; otherwise the board drops it)
Issues: #2635 (part of #2633)
Base: dev
Branch: feature/issue-2635-path-answer-cache
Worktree: /Users/yahya/Documents/git/nemar/nemar-cli-worktrees/cf-cost-s2c
Plan: /Users/yahya/Documents/git/nemar/nemar-cli-worktrees/cf-cost/.context/cf-cost/plan.md, section 2.2; the ADR S2 added (L1 writes its number here)

## Goal

A file request whose dataset, resolved version, manifest ETag and path were answered in the same data center within the last seven days is answered from a Cache API entry instead of a scan, with every response identical to today's except the `Server-Timing` manifest stage.

## Context

Read first: the ADR S2 added; plan section 2.2 (I1 to I16); `backend/src/services/manifest-source.ts` (the edge copy, `manifestCacheKey`, the trust window, `matchEdgeCopy`, `ManifestReadSource`, the answer memo), `backend/src/routes/data.ts` (`queryManifest`, `fileOrIndexHandler`, `serverTimingHeader`), `backend/src/services/manifest-json-cache.ts` (an ETag-keyed response cache precedent); `backend/test/data-route-manifest-stream.test.ts` and `backend/test/helpers/cache.ts`.

Facts: S4 measured how often a path repeats within 60 seconds (download managers split each file into Range requests across connections, and isolates do not share the per-isolate memo); this cache is shared by every isolate in a data center.

## Scope

- `backend/src/services/manifest-source.ts`
- `backend/src/routes/data.ts`: only `queryManifest`, `fileOrIndexHandler`, `FileTiming` and `serverTimingHeader`
- `backend/test/data-route-path-answer-cache.test.ts` (new), `test/unit-pure-timings.json`

No existing test file is edited. Out of scope: every other route, `backend/src/services/manifest.ts`.

## Decided design

Settled, unless the ADR says otherwise (then the ADR wins and L1 has rewritten this section):

1. Order unchanged: `loadPublishedDataset`, then `resolveVersion`, then the cache, then the scan (I1).
2. The entry's key is `${origin}/__nemar-internal/manifest-answer/v1/` followed by the URL-encoded dataset id, resolved version tag (never `latest`, I13), manifest ETag (I15), and the hex SHA-256 of the path as `normalizeBidsPath` returns it (I12), with `.json`.
3. Only a `ResolvePathQuery` answer of kind `file` is stored, as `{ header, entry }`; never a directory, an absent path, a presigned URL or a HEAD outcome (I5, I14). It is written through `waitUntil` after the scan's answer is final.
4. It is read only with the ETag the edge copy vouches for inside `MANIFEST_TRUST_WINDOW_MS` (I3); outside the window it is a miss and the scan path revalidates. A missing or unparseable entry is a miss (I11).
5. `ManifestReadSource` gains `"path-cache"`, so `Server-Timing` reads `manifest;dur=...;desc="path-cache"` on a hit.
6. Manifest floor (owner question D2, recommended answer): the cache is read and written only for a manifest whose edge copy is at least 256 KiB (262,144 bytes, its `Content-Length`); smaller manifests scan as today. If the owner answered D2 otherwise, L1 has rewritten this line.
7. If the D1 gate failed (L1's note says so), this pull request also sets ADR 0150 (or the number S2 took) to `accepted` with an `**Accepted:**` line and the gate's reading, per `.context/decisions/README.md`.

The implementer may choose: function names and where the read sits in `manifest-source.ts`.

## Acceptance

- `git diff --diff-filter=M --name-only origin/dev...HEAD -- backend/test test` prints nothing, or only `test/unit-pure-timings.json`.
- `bun test backend/test/data-route-manifest-stream.test.ts backend/test/manifest-source.test.ts backend/test/manifest-answer-memo.test.ts backend/test/manifest-json-cache.test.ts backend/test/git-file-broker.test.ts` passes.
- `bun test backend/test/data-route-path-answer-cache.test.ts` passes, with a real D1, the S3 stand-in and a `DrainingCache` installed as `globalThis.caches`, and the per-isolate memo reset between the two sends: (a) every path of the nm000132 fixture plus 20 absent paths and 10 directories, as GET, HEAD and GET with `Range: bytes=0-99`, each sent twice: the second answer for a file carries `desc="path-cache"`, a directory or absent path never does, and every answer equals the uncached answer in status, body bytes and every header except `Server-Timing`; (b) a manifest rewrite with the clock past the window is never answered from the old entry; (c) a dataset flipped private with a warm entry answers 404 "Dataset not found"; (d) a request for `latest` uses the resolved version's entry; (e) an entry made unparseable in the cache falls back to the scan with an identical answer.
- Revert checks, one at a time: read the cache before `loadPublishedDataset` (case c fails); trust the ETag outside the window (case b fails); store directory answers (case a fails).

## Gates

From the worktree root:

- `bun run typecheck`
- `cd "$(git rev-parse --show-toplevel)" && git diff --name-only --diff-filter=d origin/dev...HEAD | grep -E '\.(ts|json)$' | xargs -r bunx biome check --no-errors-on-unmatched` (git prints paths from the repository root, so run it there: from `backend/` Biome reports `Checked 0 files` and passes vacuously); when the diff holds a `.ts` or `.json` file, its output must report `Checked` with at least 1 file
- `bun test test/ci-tier-routing.unit.test.ts`
- Not run: the full suite, because it is the integration gate.

## Stop conditions

- Any answer in case (a) differs from the uncached one: stop and report both; the manager consults the advisor.
- A test in the existing suites fails and passing it would need an edit to that test.
- A gate fails twice for a reason that is not mechanical.

## Report

Your final message is the report, at most 25 lines: pull request (PR) number and head commit hash; gates with quoted last lines; requests compared in case (a); a revert check per rule; deviations from this card and the ADR; questions for the lead.

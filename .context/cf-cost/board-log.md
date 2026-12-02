# nemar-api Cloudflare cost (#2633): log

<!--
Append-only history for the board beside this file.
Written by `manager_board.py log` and `decide`; never rewrite or delete a row.
The manager reads the newest rows through `status`, never the whole file.
-->

## Decisions

| Time | Decision | By | Reason |
|---|---|---|---|
| 2026-12-02T14:38-08:00 | Logger lines removed everywhere (not per environment); 5xx recorded unsampled in a new AE dataset nemar_api_errors, not nemar_access_metrics, to keep that layout untouched | lead |  |
| 2026-12-02T14:38-08:00 | S1 and S1R go to dev as standalone PRs, not through the epic; release path is the next ordinary release (no hotfix path exists without a hand version bump); O0 offers the dashboard rate meanwhile | lead |  |
| 2026-12-02T14:38-08:00 | #2635 runs as an epic on feature/issue-2635-epic-path-index (name must match test.yml's feature/issue-*-epic-* for PR CI); ADR first (S2), then L1 opens the epic | lead |  |
| 2026-12-02T14:38-08:00 | Recommended index design: lazily built ETag-keyed contiguous shards in the Workers Cache API, file answers only, scan fallback; S2 measures and accepts or overturns | lead |  |

## Log

| Time | Event |
|---|---|
| 2026-12-02T14:38-08:00 | board initialized by the lead (plan pack written 2026-12-02); pack review pending before the first tick |

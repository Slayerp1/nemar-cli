# Card S1R: Sample production Workers Logs at the owner's rate

Status: ready
Tier: worker
Timebox: S, 1 hour; escalate at 2 hours
Needs: none
Depends: question Q1 answered (the board holds S1R in `owner` until then)
Issues: #2634 (part of #2633)
Base: dev
Branch: fix/issue-2634-log-sampling
Worktree: /Users/yahya/Documents/git/nemar/nemar-cli-worktrees/cf-cost-s1r
Plan: /Users/yahya/Documents/git/nemar/nemar-cli-worktrees/cf-cost/.context/cf-cost/plan.md, section 2.1

## Goal

The production Worker keeps Workers Logs for the fraction of invocations the owner chose in question Q1, staging keeps every invocation, and a test pins both.

## Context

Read first:

- #2634: `gh issue view 2634 -R nemarOrg/nemar-cli --json body -q .body`.
- `backend/wrangler-sccn.toml`, the top-level `[observability]` and `[observability.logs]` blocks and their comment (about line 257), and `[env.dev.observability]` (about line 734).
- `backend/test/compute-buckets-config.test.ts`: the precedent for reading this file with `Bun.TOML.parse`.

Facts: the comment's premise ("low QPS ... under the 200k events/day" cap) is wrong now: data.nemar.org serves 1M to 9M requests a day (53.5M on 2026-11-24); November wrote 155.6M log events ($81.60); since 2026-12-01 logs bill by volume (50 GB a cycle included, then $0.25 per GB, plus storage).
Sampling is per invocation: a kept request keeps all its lines, a dropped one keeps none.
Step S1 records every 5xx unsampled in the Analytics Engine dataset `nemar_api_errors`; S1 may or may not be merged when this card runs.
`wrangler deploy` writes this file's value over any rate set in the dashboard (the owner may set it there first, step O0).

The rate is the manager's live fact "Q1 rate", a decimal between 0 and 1, recorded by the owner.

## Scope

- `backend/wrangler-sccn.toml`: only the top-level `[observability]` block's `head_sampling_rate` and the comment above `[observability]`
- `backend/test/observability-sampling.test.ts` (new)
- `test/unit-pure-timings.json`

## Decided design

Settled:

1. Top-level `head_sampling_rate` is the Q1 rate, written as a decimal (for example `0.1`).
2. `[env.dev.observability]` keeps `head_sampling_rate = 1`; `enabled = true` and `invocation_logs = true` stay in both blocks.
3. The comment above `[observability]` is replaced. It says: the volume measured on 2026-12-02 (the facts above, with the date); the rate, chosen by the owner on the date Q1 was answered, and that sampling is per invocation; that every 5xx is recorded unsampled in `nemar_api_errors` (#2634, step S1); that `wrangler deploy` overwrites a dashboard setting with this value; that staging keeps 1 so a deliberate test there is always logged; and that changing the rate is a reviewed one-line change that this test pins.
4. The test parses the file with `Bun.TOML.parse` and asserts: the top-level `observability.head_sampling_rate` equals the Q1 rate; `env.dev.observability.head_sampling_rate` equals 1; `observability.enabled`, `observability.logs.enabled`, `observability.logs.invocation_logs` and their `env.dev` twins are true. Its header names #2634 and says the value is the owner's.

The implementer may choose: the test's names and layout.

## Acceptance

- `bun test backend/test/observability-sampling.test.ts` passes.
- `git diff origin/dev -- backend/wrangler-sccn.toml` shows only the `[observability]` comment and the one value (plus, if S1 merged first, nothing of S1's).
- Revert check: set the top-level value back to `1`; the test fails; restore.
- `bun test backend/test/compute-buckets-config.test.ts backend/test/compute-switches-flag.test.ts` passes unchanged.

## Gates

From the worktree root:

- `bun run typecheck`
- `git diff --name-only --diff-filter=d origin/dev...HEAD | grep -E '\.(ts|json)$' | xargs -r bunx biome check --no-errors-on-unmatched`
- `bun test test/ci-tier-routing.unit.test.ts`
- Not run: the full suite, because it is the integration gate.

## Stop conditions

- The live facts carry no Q1 rate, or a value outside 0 to 1: stop at once and report.
- Another table in `wrangler-sccn.toml` sets an observability value that would override this one.
- A gate fails twice for a reason that is not mechanical.

## Report

Your final message is the report, at most 25 lines: pull request (PR) number and head commit hash; gates run with their quoted last lines; the revert check; deviations from this card; questions for the lead.

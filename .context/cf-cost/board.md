# nemar-api Cloudflare cost (#2633)

<!--
manager-loop board: state only, history goes to the -log file beside it, specs to the plan and cards.
Write through the helper (manager_board.py set, tick, ask, propose, spend) and run `check` after any hand edit.
The owner owns Parity, Slots, and Budget limits: the manager proposes changes there, never makes them.
These are the defaults; the owner's approval of the plan accepts them.
Step states: outline (not dispatchable), todo, active, review, blocked, owner (waits on the owner), done, dropped.
In Steps and Questions, the first column holds each row's identifier (ID); in Steps, PR holds the pull request (PR) number.
-->

## Now

| Key | Value |
|---|---|
| Plan | /Users/yahya/Documents/git/nemar/nemar-cli-worktrees/cf-cost/.context/cf-cost/plan.md |
| Repo | nemarOrg/nemar-cli |
| Integration branch | dev |
| Manager id | - |
| State | paused |
| Cadence | 30m with workers running, 60m waiting on people |
| Last tick | - |
| Next tick | - |
| Stop when | every step done, or all remaining work waits on the owner |
| Created | 2026-12-02T14:37-08:00 |

## Parity

| Tier | Claude | Codex | Copilot | Notes |
|---|---|---|---|---|
| worker-light | Haiku max | gpt-6-luna max | cost-efficient coding model | clear, repeatable cards from a fully specified brief |
| worker | Sonnet xhigh | gpt-6-luna max | balanced coding model | routine cards from a detailed plan; the owner's mapping (quick-wins board, 2026-12-02) |
| worker-hard | Opus xhigh | gpt-6.1-terra xhigh | balanced reasoning model | protocol, concurrency, security, contract work |
| lead | Opus xhigh | gpt-6.2-sol xhigh | strong reasoning model | default for planning, design, first-level advice |
| frontier | Fable | gpt-6.2-astra xhigh | strongest model | only when the owner asks, for long-horizon planning, or a frontier trigger the plan lists |
| reviewer | Sonnet xhigh | gpt-6-luna max | balanced coding model | pr-review-toolkit panel; owner rule: Sonnet reviewers |

## Slots

| Slot | Platform | Tiers | Max | Can | Notes |
|---|---|---|---|---|---|
| claude-worker | Claude | worker-light, worker, worker-hard | 2 | gui, browser | implementers; the quick-wins loop runs up to 6 more on this machine |
| claude-opus | Claude | lead | 1 | gui, browser | lead steps S2, L1, L2 |
| codex | Codex | worker-light, worker, worker-hard, lead | 0 | | owner opens this slot; never computer use or visible runs |

## Budget

| Item | Limit | Used | Resets | Notes |
|---|---|---|---|---|
| Agents today | 20 | 0 | daily | implementers, reviewers, advisors spawned; the plan approval covers this limit |
| Agents this wave | 15 | 0 | wave | unused: this plan runs by slots, no waves |
| Advisor consults | 4 | 0 | never | lead tier; frontier only when the owner or the plan says |

## Waves

| Wave | Goal | Agents | State | Exit gate |
|---|---|---|---|---|

## Steps

| ID | Title | Wave | Tier | Needs | Slot | State | Depends | PR | Review | Started | Timebox | Next |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| S1 | [Drop logger lines, record 5xx unsampled (#2634)](cards/S1.md) | - | worker | - | - | todo | - | - |  | - | 4h | dispatch first |
| S1R | [Sample production logs at the Q1 rate (#2634)](cards/S1R.md) | - | worker | - | - | owner | - | - |  | - | 1h | waits Q1; then todo |
| S4 | [Bulk client and nm000254 503s, read-only (#2636)](cards/S4.md) | - | worker-hard | - | - | todo | - | - |  | - | 4h | dispatch first |
| S2 | [ADR: path index for data-file requests (#2635)](cards/S2.md) | - | lead | - | - | todo | - | - |  | - | 1d | advisor review, then Q3 |
| O0 | [Owner, optional: Q1 rate in the dashboard now](cards/O0.md) | - | worker | - | - | blocked | - | - |  | - | - | waits Q1; then owner |
| O1 | [Owner: release S1 and S1R](cards/O1.md) | - | worker | - | - | blocked | S1,S1R | - |  | - | - | owner when S1, S1R done |
| O2 | [Owner: read logs and errors after O1 (Q5)](cards/O2.md) | - | worker | - | - | blocked | O1 | - |  | - | - | two full UTC days after O1 |
| L1 | [Lead CP1: open the epic, fit S3 and S5 to the ADR](cards/L1.md) | - | lead | - | - | todo | S2 | - |  | - | 2h | after Q3 accept and S2 merged |
| S3 | [Epic phase 1: path index module (#2635)](cards/S3.md) | - | worker-hard | - | - | todo | L1 | - |  | - | 1d | base: epic branch |
| S5 | [Epic phase 2: file route reads the index (#2635)](cards/S5.md) | - | worker-hard | - | - | todo | S3 | - |  | - | 1d | base: epic branch |
| S6 | [Merge the epic into dev (full CI, seam, Q4)](cards/S6.md) | - | worker | - | - | todo | S5 | - |  | - | 4h | seam review, then Q4 |
| S7 | [Measure index answers on staging, read-only](cards/S7.md) | - | worker | - | - | todo | S6 | - |  | - | 2h | after the dev deploy |
| L2 | [Lead CP2: owner steps from S4's findings](cards/L2.md) | - | lead | - | - | todo | S4 | - |  | - | 1h | - |
| O3 | [Owner: data.nemar.org rule from S4, if any](cards/O3.md) | - | worker | - | - | blocked | L2 | - |  | - | - | owner when L2 done, or dropped |
| O4 | [Owner: release the path index](cards/O4.md) | - | worker | - | - | blocked | S7 | - |  | - | - | owner when S7 done |
| O5 | [Owner: read CPU after O4 (Q6)](cards/O5.md) | - | worker | - | - | blocked | O4 | - |  | - | - | 24 h after O4's deploy |

## Questions

| ID | Step | Question | Options | Default | Needed by | State | Answer |
|---|---|---|---|---|---|---|---|
| Q1 | S1R | Production Workers Logs head sampling rate for nemar-api? 0.1: a 53.5M-request day ingests ~8 GB vs ~16 GB at 0.2; both pass the gate; 5xx kept unsampled by S1 | 0.1 (Recommended) / 0.2 / Keep 1.0 (no sampling) | none | 2026-12-03T12:00 | open |  |
| Q2 | - | Workers AI ($14.14 in November) is in no sub-issue of #2633. Add one? | File a fourth sub-issue to measure and cut it (Recommended) / Leave Workers AI out of this plan | none | 2026-12-09T17:00 | open |  |

## Proposals

| ID | Time | Proposal | Why | State |
|---|---|---|---|---|

## Agents

| Agent | Role | Slot | Model | Step | Started | State |
|---|---|---|---|---|---|---|

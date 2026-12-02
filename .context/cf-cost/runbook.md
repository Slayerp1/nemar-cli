# Runbook: the cf-cost manager

The tick is the skill's tick (`project:manager-loop`, "The tick"), with the rules below.
Where this file and the skill disagree, this file wins for this plan; where this file and `AGENTS.md` disagree, `AGENTS.md` wins.

## Paths and tools

| What | Where or how |
| --- | --- |
| Board helper | `python3 /Users/yahya/.remi/p/dayjob/claude/plugins/cache/research-skills/project/0.15.1/skills/manager-loop/scripts/manager_board.py` (called `B` below) |
| Board | `/Users/yahya/Documents/git/nemar/nemar-cli-worktrees/cf-cost/.context/cf-cost/board.md` |
| Plan worktree and branch | `/Users/yahya/Documents/git/nemar/nemar-cli-worktrees/cf-cost`, branch `plan/cf-cost` (the plan's draft pull request) |
| Primary checkout (never edit) | `/Users/yahya/Documents/git/nemar/nemar-cli` |
| The other loop's board (read only) | `/Users/yahya/Documents/git/nemar/nemar-cli-worktrees/quick-wins-loop/.context/plans/quick-wins-2026-12/board.md` |
| Evidence | `.context/cf-cost/evidence/` in the plan worktree: aggregates only, never raw logs, IP addresses or credentials |
| Dispatch | the Agent tool, `run_in_background: true`, model from Parity for the card's tier, name `impl-<step>` (lead steps `lead-<step>`) |
| Continue a worker | SendMessage to its agent id (board Agents table) |
| Ask the owner | AskUserQuestion (up to four questions, one marked recommended), after `B ask` |
| Notify the owner | PushNotification, at most once per event class per day |
| Wake | ScheduleWakeup: 1800 s while workers run, 3600 s while waiting on people; `stop: true` when the board is `done` or `paused` |
| Wait on CI | Monitor with a limit, or `gh pr checks <n>` run standalone and never piped; never wait in the foreground longer than 10 minutes |

## What to read

Every tick: `B status <board>` and the events it points to.
The first tick of a session: also this runbook, `queue.md`, `checkpoints.md` and `risks.md`, once.
Never the whole log or large evidence files.

## First tick of a session

1. `date`, then `B tick <board> --manager mba-claude-opus-cfcost --state running --next 30m`.
2. Reconcile per the skill (pull requests and worktrees are right; the board is corrected and logged).
3. If the pack review (plan section 7) has no appendix yet, stop: record a proposal that the pack review must run, ask the owner, and dispatch nothing.
4. If question Q1 or Q2 is not on the board, ask them with the text in `plan.md` section 4.

## Each tick, in order

1. `date`; `B tick <board> --manager mba-claude-opus-cfcost`.
2. `B status <board>`.
3. **Cross-loop check.** Read the quick-wins board's Steps rows B11 and B12 (`grep -E '^\| B1[12] ' <that board>`).
   While either is `active` or `review`, dispatch nothing new from this plan and log it once per tick; in-flight workers continue.
   When B11 or B12 merges, every open pull request of this plan merges `origin/dev` (or the epic branch merges `origin/dev`, for S3 and S5) and reruns its gates before its next merge.
4. Collect events: worker reports, this plan's pull requests and their checks, owner answers (board and session), dates due.
5. Handle events in the skill's order, with the handlers below.
6. Fill free slots from `status`'s dispatch plan, with the dispatch recipe below.
7. Contribute (the skill's closed checklist).
8. Ask the owner if an event needs it.
9. `B log` one line per event; commit the board and log on `plan/cf-cost` (message `docs: cf-cost board, <what changed>`, no `[skip ci]`: the plan's pull request is squash-merged at the end, and the marker would land on `dev`); push only at checkpoints; `B tick <board> --next 30m` or `--next 60m`; ScheduleWakeup.

## Dispatch recipe

1. `df -h ~`: under 30 GiB free, dispatch nothing and ask.
2. `git -C /Users/yahya/Documents/git/nemar/nemar-cli fetch origin`.
3. Create the card's worktree from the primary checkout:
   - a step with Base `dev`: `git -C /Users/yahya/Documents/git/nemar/nemar-cli worktree add <Worktree> -b <Branch> origin/dev`;
   - a step with Base the epic branch: the same with `origin/feature/issue-2635-epic-path-index`;
   - a read-only step (S4, S7): `git -C /Users/yahya/Documents/git/nemar/nemar-cli worktree add --detach <Worktree> origin/dev`;
   - a lead step on the plan (L1, L2): no new worktree; it works in the plan worktree on `plan/cf-cost`.
4. `B card <card>`; it must pass.
5. `B spend <board> "Agents today"`.
6. Send: `cards/README.md`, then the card verbatim, then live facts copied from the board and the world now: the `origin/dev` tip (and the epic branch tip for S3 and S5); open pull requests whose files overlap the card's Scope (`gh pr list -R nemarOrg/nemar-cli --state open --json number,files`); for S1R, Q1's answer as a decimal; for L1, Q3's answer; for L2, the path of S4's findings file.
7. `B set <board> Steps <ID> State=active Slot=<slot> Started=<now>`, and add the Agents row.

## Event handlers

### A report arrives

Verify by observation (the skill's five checks, in order), then start the review while CI runs.
Read-only steps (S4, S7) have no pull request: check that the evidence file exists, that every number in it is labeled measured or computed, that the request counts stayed inside the card's budget, and that it holds no IP address (`grep -E '\b([0-9]{1,3}\.){3}[0-9]{1,3}\b'` prints nothing), then set the step `done` (no Review needed for a step with no PR).

### Review

`project:pr-review-toolkit` with Sonnet xhigh reviewers; lenses per its "Select Lenses" (`code` always, plus `tests`, `errors`, `comments` or `types` when the diff touches them); one reviewer for docs-only or under 50 changed lines, a panel of two otherwise; at most two rounds.
Fixes go to the same implementer with SendMessage when it is alive.
Before fixing any finding on the visibility gate, a cache key's scope, ETag freshness, or a secret in a logged path: one advisor consult (`B spend <board> "Advisor consults"`), per `references/escalation.md`.
Record the review where it survives: the findings and their outcomes as one comment on the pull request (`.rules/git.md`).

### S2 converges (ADR)

1. One advisor consult: a design review of the ADR against plan section 2.2 (invariants I1 to I10, the alternatives, the receipts), read-only, in the escalation brief format.
2. Findings the lead accepts go back to the S2 worker as one fix round.
3. Then ask Q3: "Accept ADR <number> (manifest path index) as written?" Options: "Accept (Recommended) / Accept with the changes I name / Reject and keep the scan". Default none.
4. On "accept": the S2 worker sets Status `accepted` with the date and the owner, pushes, and the manager merges after checks are green.
   On "accept with changes": the lead (claude-opus slot) applies them in one more round, then merge.
   On "reject": set S3, S5, S6, S7, O4 and O5 `dropped`, log it, and ask the lead for a closing note on #2635.

### Q1 answered

`B decide "<rate> for production head sampling" --by owner`; close Q1; set S1R `todo` and O0 `owner` (notify the owner that O0 is available).

### An owner step's dependencies are done

Move it from `blocked` to `owner`, notify the owner with the card's path and its first line, and keep working on other steps.
O1 and O4: the notification says the release also carries every other change on `dev` since the last release.

### S6 ready (checks green and seam review converged)

Run `project:pr-review-toolkit` with lens `seam` over the epic before asking.
Then ask Q4: "Approve merging the path-index epic into dev? Full CI is green on <head>; the seam review is in the PR." Options: "Approve (Recommended) / Hold". Default none.
On approve: merge (no `--admin`), confirm by state (`gh pr view <n> --json state,mergeCommit`), set S6 `done`.

### Readings (O2, O5)

When O2 or O5 becomes `owner`, ask Q5 or Q6 with the card's exact list of numbers.
Record the answer with `decide`; compute the gate from the recorded numbers and log pass or fail with the arithmetic.
Pass: post the closing comment on the issue (#2634 for O2, #2635 for O5) quoting the numbers and the PRs, and close it.
Fail: advisor consult with the numbers; nothing is closed.

### S4 done

Post `evidence/S4-findings.md` verbatim as one comment on #2636 (`gh issue comment 2636 -R nemarOrg/nemar-cli --body-file <file>`), after checking it holds no IP address and no token.
Then L2 becomes ready.
If S4 opened an issue for a code fix, log it; the lead decides at L2 whether it becomes a step.

### Timeboxes, silence, failures, conflicts

As the skill says: two fix attempts then the advisor; CI failing without the diff: one rerun then an issue; a conflict: the worker merges the base in (never rebase, never force-push); a silent implementer at 45 minutes: one nudge, then redispatch with an inventory.
A conflict in `test/unit-pure-timings.json`: keep both entries in sorted order.

### Merge

The skill's merge gate, plus: `gh pr checks <n>` lists the Tests jobs (`lint`, the `unit-pure` shards, `integration-dev`) as pass; a list with only `changes` or `publish` is pending, not green.
`gh pr merge <n> --squash` (phase and step PRs), as `neuromechanist`; confirm by state.
Space merges into `dev` at least 10 minutes apart (each triggers Auto Bump Dev and a dev Worker deploy).
After a merge: `B set ... State=done`, remove the worktree (`git -C /Users/yahya/Documents/git/nemar/nemar-cli worktree remove --force <path>`, `git worktree prune`), and delete the local branch.
Pull request bodies say `Refs #N`, never `Fixes #N`: an issue closes only when its production gate passes (Readings, above).

### Checkpoints

As `checkpoints.md` says.
Push `plan/cf-cost` at each checkpoint (no `[skip ci]`).

## Never

Everything in the skill's "Never" list, and:

- Set, change or propose to set a Cloudflare spend limit.
- Change anything in the Cloudflare dashboard, a zone, a WAF or rate-limit rule, or a Worker setting; run `wrangler deploy`, `wrangler secret`, remote D1, or `wrangler tail` (S4's card is the only `tail`, by its worker, bounded).
- Merge a release pull request, the plan's own pull request, or the epic into `dev` without Q4.
- Post anywhere except the comments this plan authorizes (plan section 0).
- Commit raw logs, IP addresses, ray ids tied to an address, or credentials.
- Dispatch a step of this plan that edits `backend/src/middleware/rateLimit.ts` or `backend/src/services/manifest.ts` (the quick-wins loop's D9c, D9b and E9 own them; `queue.md`).

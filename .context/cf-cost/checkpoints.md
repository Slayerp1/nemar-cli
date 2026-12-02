# Checkpoints

| ID | When | Lead reads | Lead produces |
| --- | --- | --- | --- |
| CP0 | before the first tick | the pack, the pack reviews | the appendix of dispositions in `plan.md` section 7; the owner approves the plan and answers Q1 (Q2 may wait) |
| CP1 | Q3 answered "accept" and S2 merged, or 2026-12-04 if S2 is still open (then: a note on what blocks it) | the accepted ADR, S2's review comment, the advisor's verdict | step L1: the epic branch and phase issues; S3 and S5 cards rewritten wherever the ADR differs from plan section 2.2; collision additions; a one-page note `notes/CP1.md` |
| CP2 | S4 done | `evidence/S4-findings.md`, the #2636 comment | step L2: O3's card with S4's exact owner steps, or O3 `dropped`; a new step card if S4 found a code fix for the 503s that belongs in this plan |
| CP3 | S5 merged into the epic branch, before S6 asks Q4 | the epic's diff against `dev`, the phase reviews | the seam review (`project:pr-review-toolkit`, lens `seam`) is run by the manager; the lead reads its findings and decides any contested one |
| CP4 | O2 and O5 recorded (or every remaining step waits on the owner) | the board, the recorded numbers | a closing note for #2633 for the owner (the December cycle so far, per product, against November), Q2's outcome, and the plan's pull request marked ready for the owner to merge |

At each checkpoint the manager runs the anticipation pass and asks the batched owner questions.
`plan/cf-cost` is pushed at each checkpoint, without `[skip ci]`.

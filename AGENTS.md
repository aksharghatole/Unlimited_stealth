# AGENTS.md

## Project-specific development

Preserve UMBRA's atmospheric original top-down stealth horror, procedural sectors, evidence-dependent endings, accessibility and touch controls. Prioritize fair, reachable stealth mechanics with deterministic generator tests and browser smoke checks; follow existing test commands and distinguish automated geometry checks from actual playtest results.

## Issue-first execution

- Work only in this assigned repository. Read relevant current code, existing guidance, open issues, PRs and required CI before editing. Do not scan other repositories or change the rotation.
- Prefer a failing check or existing eligible implementation, then the highest-priority unblocked issue (P0, then P1, P2, P3). Check each issue against current code; split a large issue into a playable, testable slice and avoid overlapping PRs. Historical issues or held work do not override owner-approved scope.
- Implement substantive code, gameplay, stability, performance or regression-test changes. Do not substitute reports, plans or documentation for implementation during scheduled development. If a PR is eligible to merge, verify required checks, conflicts and reviews first; then implement the next independent slice in this same repo. If CI is pending, do not wait idly or bypass protections: advance independent work when feasible.
- Preserve original game identity and use only original or appropriately licensed assets. No paid dependencies, leaked secrets, destructive changes, or unapproved releases. Run existing relevant tests; verify actual commits and PRs. Clearly distinguish local tests, CI and real-device verification.
- Put the issue link and acceptance criteria in the PR. Report exact verified commit/PR links, check and merge state, and a precise blocker only when execution genuinely cannot proceed. Never claim future work as completed.

## Starting backlog

- [P1: Give facility sectors distinct security objectives and alternate stealth routes](https://github.com/aksharghatole/Unlimited_stealth/issues/10)
- [P2: Improve stealth readability through a post-run debrief](https://github.com/aksharghatole/Unlimited_stealth/issues/33)

These are starting points, not a fixed list; select the current unblocked work and add focused follow-up issues only when useful.

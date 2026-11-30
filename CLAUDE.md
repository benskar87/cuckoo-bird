# CLAUDE.md — Rules for Claude Code

## Reference Docs
@DECISIONS.md
@PLAN.md

## Workflow & Token Discipline
- **One milestone at a time:** Work strictly on the active milestone in `PLAN.md`. Do not implement features from later milestones unless asked.
- **Plan before coding:** Use plan mode first. Before writing code, list unclear points, edge cases, and files you plan to create/modify.
- **Respect settled decisions:** Treat `DECISIONS.md` as locked constraints. Do not suggest alternative engines, gridless movement, or rule changes unless requested.
- **Keep docs lean:** Do not rewrite documentation after small edits. Update `PLAN.md` (and `DECISIONS.md` if a new rule is locked) only when a milestone is verified complete.

## Code & Architecture Guidelines
- Keep game logic (grid coordinates, state machine, cone direction math, timer rules) cleanly separated from Phaser rendering/tween code so rules are easy to verify and tune.
- Enforce the single-state player model (`Idle`, `Moving`, `Typing`, `ActionBusy`) centrally so input handlers cannot trigger overlapping movement and typing.
- Keep configuration values (grid size, walking speed `2 sq/s`, search duration `5s`, cuckoo duration `3s`, timer `180s`) as named constants at the top of a config module.
- Use `ActionBusy` as the state enum/name in code for active non-movement actions (`"search"` and `"cuckoo"`), aligning with the four-state model (`Idle`, `Moving`, `Typing`, `ActionBusy`).

## Verification
- Never mark a milestone complete in `PLAN.md` yourself—wait until the user verifies all **"Done when"** criteria in the browser.
# Project Plan & Milestones

**Current Focus:** Milestone 0 -> Milestone 1 (Scaffolding & Movement)

## Milestones

| Status | Milestone | Build Scope | Done When |
| --- | --- | --- | --- |
| [x] | **0. Rules** | Level 1 rules documented in `DESIGN.md` and `DECISIONS.md` | A friend can read the rules and explain how to win |
| [ ] | **1. Movement** | 7x7 grid, 12 bushes, drag and click 4-way movement, move cancellation | Player crosses the map both ways without passing through bushes; every bush is reachable |
| [ ] | **2. Search** | Hidden random bird, click adjacent bush + type `search` + Enter | Right bush wins; each search shows a 5-second shake; distant bush cannot be searched; searched bushes look unchanged |
| [ ] | **3. Cuckoo** | Type `cuckoo` directional hint with 4 cone zones | Hint is accurate from every side of the bird; "cuckoo" appears letter by letter over 3 seconds |
| [ ] | **4. Field of view** | Line-of-sight / visibility occlusion behind bushes | Player cannot see what is behind a bush |
| [ ] | **5. Timer** | 3-minute countdown, win and lose screens, restart flow | Both win (including in-progress search at 0:00) and lose outcomes work and level restarts cleanly |
| [ ] | **6. Playtest** | External playtest with a gaming novice | Novice finishes Level 1 without outside help |

## Future Backlog (Post-Level 1)
- More complex maps (larger grids, walls, water)
- Additional typing skills, starting with `crumb` (dropping visible breadcrumbs)
- Different target words per bush
- Harder `cuckoo` hint rules for later levels
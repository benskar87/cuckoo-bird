# Architectural & Gameplay Decisions

## How to Read This File
- **Active:** Locked for building and testing the initial prototype. Agents should build to these rules rather than re-litigating them mid-build.
- **Post-Test Review Gate:** Once the initial prototype is playable and tested, share your personal observations with your agents (Perplexity, Gemini, and Claude Code) and ask for proposed changes to any rule that feels off in practice.
- **Superseded:** Prior rules replaced after testing—kept here so you can trace how the game evolved and why.

---

## Active Decisions (For Initial Prototype & Testing)

### D-01: Desktop Browser + JavaScript + Phaser
- **Status:** Active
- **Decision:** Build the game for a desktop web browser using JavaScript and Phaser.
- **Why:** Low friction to run and test locally in a browser, well-suited for a 2D grid and typing UI.
- **Revisit after testing:** Only if Phaser creates unexpected friction for UI/typing or layout prototyping.

### D-02: Visible 7x7 Grid & Fixed Level 1 Layout
- **Status:** Active
- **Decision:** Use a visible 7x7 grid with 12 non-touching bushes (1 per corner, 2 per side), avatar starting at center `(3,3)`, and the bird placed in a random bush every run.
- **Why:** Keeps early mechanics simple, predictable, and easy to verify before exploring gridless or more complex maps.
- **Revisit after testing:** After playing Level 1 and sharing observations on pacing, space, and bush layout.

### D-03: 4-Directional Grid Movement at 2 Squares/Sec
- **Status:** Active
- **Decision:** Allow drag-to-path or single-step adjacent clicks in 4 directions only (up, down, left, right; no diagonals) at 2 squares/sec. When a drag cuts a square's corner, the path staircases around it through an open side square instead of stopping; dragging stops at a bush, the grid edge, or a corner with both side squares blocked. Any click while moving stops at the next grid square.
- **Why:** Matches the novice-friendly goal and keeps collision/path rules clean for v1. Revised during Milestone 1 testing: stopping at diagonal steps made diagonal and fast drags fail to form a path.
- **Revisit after testing:** After testing drag/click feel on your mouse or trackpad and observing where movement feels sluggish or awkward.

### D-04: Single-State Player Model & Action Lockout
- **Status:** Active
- **Decision:** Enforce one state at a time (`Idle`, `Moving`, `Typing`, `Searching/Cuckoo`). No moving while typing; no typing while moving or performing an action. Typing starts on the first letter and ends on `Enter` or deleting all letters; clicked bushes or unconfirmed typing can be cancelled before `Enter`.
- **Why:** Prevents overlapping inputs and edge-case state bugs in early builds.
- **Revisit after testing:** After testing whether switching between moving, typing, and cancelling feels intuitive or restrictive.

### D-05: Forgiving Chat Box & Zero Typo Penalty
- **Status:** Active
- **Decision:** Keep the chat box always visible, treat input as case-insensitive, and apply no penalty on typos (brief wobble + clear).
- **Why:** Designed for players with little gaming experience so mistakes never feel punishing.
- **Revisit after testing:** After observing how typing flows alongside movement and timers during play.

### D-06: 5-Second Search & Unchanged Searched Bushes
- **Status:** Active
- **Decision:** Searching an adjacent bush (`search` + `Enter`) takes 5 seconds with the avatar inside the shaking bush, while searched bushes look identical to unsearched ones.
- **Why:** Creates tension and encourages attention/memory without cluttering the map with extra states.
- **Revisit after testing:** After testing whether 5 seconds and identical bush visuals feel engaging or repetitive.

### D-07: 3-Second "cuckoo" Hint & 8 Overlapping Cone Zones
- **Status:** Active (revised and settled in Milestone 3)
- **Decision:** Typing `cuckoo` + `Enter` takes 3 seconds (letter-by-letter from the avatar's mouth, input locked), and needs no bush selected. The bird replies `"bird"` inside a 90° cone drawn from the avatar, chosen at random from eight overlapping zones centred every 45° that contain the bird; zone edges count as inside. The cone fades over 2 seconds after input unlocks, and any click removes it at once.
- **Why:** Gives directional guidance without pinpointing the exact bush. Overlapping zones with a random pick mean the bird can be anywhere in the shown cone, so a bush lined up between two cones gives nothing away, and no special tie-break is needed for diagonals.
- **Revisit after testing:** After testing whether the hint and 3-second pacing help players orient without giving away the answer too easily.

### D-08: 3-Minute Timer & In-Progress Search Rule
- **Status:** Active
- **Decision:** Level 1 has a 3-minute timer that keeps running during typing and actions. Searching the bird's bush wins—including a search started before time runs out; otherwise running out of time loses.
- **Why:** Adds clear stakes while keeping a fair edge case for last-second searches.
- **Revisit after testing:** After timing real runs and checking whether 3 minutes feels rushed, generous, or just right.

### D-09: Placeholder Visuals for Prototype
- **Status:** Active
- **Decision:** Use simple placeholder shapes (green circles for bushes, blue square for avatar) until core gameplay is validated.
- **Why:** Keeps focus on mechanics and learning rather than art polish too early.
- **Revisit after testing:** Once core gameplay feels solid and you are ready to evaluate visual clarity.

### D-10: Milestone 1 Scope Boundaries & On-Release Drag
- **Status:** Active
- **Decision:** Keep Milestone 1 focused on the 7×7 grid, 12 bushes, on-release drag pathing (2 squares/sec), single-step adjacent click, and click-anywhere-to-stop movement cancellation. Defer the visible chat box UI and bush/typing cancellation behaviors to Milestone 2, while reserving vertical layout space below the grid for the future chat box.
- **Why:** On-release walking avoids viewport/avatar movement fighting an active drag on larger or camera-following maps, while keeping M1 small and fast to test.
- **Revisit after testing:** After playing Milestone 1 and testing whether on-release dragging feels smooth on mouse/trackpad.

### D-11: Phaser Dependency Pinning
- **Status:** Active
- **Decision:** Install the current stable Phaser version from `npm` and keep it pinned in `package.json`.
- **Why:** Ensures reproducible local builds and consistent behavior across test runs.
- **Revisit after testing:** Only if a specific Phaser bug or feature requires a deliberate version bump.

### D-12: Milestone 1 Input & Logic Test Tooling
- **Status:** Active
- **Decision:** Use Vite for local development, pin the exact current stable Phaser version in `package.json` without a `^` prefix, and run pure game-logic unit tests using Node's built-in test runner (`node --test`) with no extra test packages.
- **Why:** Keeps setup lightweight, reproducible, and fast to verify without adding unnecessary tooling overhead.
- **Revisit after testing:** Only if browser bundling, Phaser version needs, or logic test complexity require a change.

### D-13: Drag Preview Tracing & Truncation
- **Status:** Active (settled in Milestone 1 testing)
- **Decision:** A drag traces the pointer's straight line between input events, so fast and slightly angled drags add every square passed over. Dragging back onto any previewed square (including the start square) truncates the path to it and clears any bush/edge stop, so the path can be redrawn without releasing.
- **Why:** Fast drags were stopping because the browser only reports pointer positions every so often. Undoing only the last step, with stops lasting until release, felt rigid in play.
- **Revisit after testing:** If novices find redrawing confusing, or the corner tolerance (`DRAG_CORNER_TOLERANCE`) needs tuning.

### D-14: Bush Selection, Chat Input & Search Flow
- **Status:** Active (settled for Milestone 2)
- **Decision:** A bush is adjacent only up, down, left or right. Pressing and releasing on an adjacent bush selects it while `Idle` or `Typing`; any walk clears the selection. Typing accepts letters only, starting on the first letter; keys are dropped while `Moving` or `ActionBusy`, and while `Typing` clicks can only select an adjacent bush. `search` + `Enter` with an adjacent bush selected starts the search; any other word, or `search` with no bush selected, is a typo (wobble and clear). A search lasts 5 seconds in total (avatar slides in, the bush shakes, the avatar slides out) and ignores all input. A wrong bush shows "Nothing here"; the bird's bush shows a win message and freezes input.
- **Why:** Keeps one simple, forgiving flow for novices: pick a bush and type the word in either order, with nothing to undo after a mistake.
- **Revisit after testing:** If players miss the selection ring or the "Nothing here" message, or try to type before clicking the game.
---

## Post-Testing Observation & Proposal Protocol
When you finish testing the prototype:
1. Note your raw observations (what felt smooth, confusing, slow, or surprising).
2. Share those observations with Perplexity, Gemini, and/or Claude Code and ask for **specific proposed changes** to `DECISIONS.md` (and `DESIGN.md` / `PLAN.md` if affected).
3. Move any changed items to **Superseded** below and record the new **Active** version.

---

## Superseded Decisions
### D-07 (original): 4 Non-Overlapping Cone Zones
- **Status:** Superseded by the current D-07 (Milestone 3 planning)
- **Decision:** The bird replies using 4 wide cone zones (up, down, left, right), picking randomly on exact diagonals.
- **Why replaced:** With only 4 zones, a bush sitting on the line between two cones could be pinpointed, and exact diagonals needed a random tie-break. Eight overlapping zones hide the bird's position within the cone.

### D-03 (original): Dragging Stops at Diagonal Steps
- **Status:** Superseded by the current D-03 (Milestone 1 testing)
- **Decision:** Dragging stops at a diagonal step, bush, or edge.
- **Why replaced:** In browser testing, diagonal drags from the avatar stopped immediately with an empty path, and fast drags stopped whenever the pointer passed near a corner. Corner cuts now staircase through an open side square.
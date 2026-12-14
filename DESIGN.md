# Game Design Document

## Core Concept
A simple typing game built for someone with very little gaming experience. On each level, the player explores a map to find a bird hidden inside a bush before the timer expires.

---

## Level 1 Rules

### Map & Layout
- **Grid:** 7 x 7 grid.
- **Bushes:** 12 bushes total — 1 at each corner and 2 along each side, with no bushes touching.
- **Fixed layouts:** Level 1 (and any future level introducing a new skill) uses a fixed bush layout so learning stays consistent.
- **Random target:** The bird's bush is chosen at random on every play, including the first play.
- **Reachability:** Every bush has at least one adjacent open side the player can reach.

### Level 1 Layout (Locked)
`B` = bush, `A` = avatar start (centre), `·` = open square.

B · B · B · B
· · · · · · ·
B · · · · · B
· · · A · · ·
B · · · · · B
· · · · · · ·
B · B · B · B

### Movement
- **Controls:** Drag to trace a path, or click an adjacent square to take one step.
- **Path rules:** A drag follows the squares the pointer passes over, one orthogonal step at a time; cutting a square's corner staircases around it. The path stops at the first bush or map edge.
- **Adjacency:** 4-way movement only (up, down, left, right — no diagonals).
- **Walking speed:** 2 squares per second (subject to playtest tuning).
- **Cancelling movement:** Any click while walking (including right-click) stops the avatar at the next grid square.

### Milestone 1 Movement & Drag Details (Locked Defaults)
- **Drag start:** A drag path must start on the avatar's current square; dragging from any other square does nothing.
- **On-release walking & speed:** While dragging, a path preview is built and extended on pointer movement; the avatar begins walking the previewed path only on pointer release at 2 squares/sec. (Designed so future camera-following maps do not shift the board under an active drag.)
- **Fast pointer skips:** When the pointer moves several squares between two input events, the path follows every square on the straight line between the two pointer positions (including slightly angled jumps), one orthogonal step at a time.
- **Corner cutting (staircase):** When the pointer passes through a square's corner (within a small tolerance), the path adds one of the two side squares between them so it stays 4-directional. It prefers the side square that keeps the direction of the last step (horizontal first if there is no step yet), and uses the other side if the preferred one is a bush or off the grid. If both side squares are blocked, the path stops growing.
- **Backtracking & truncation:** Dragging back onto any square already in the previewed path—including the avatar's starting square—truncates the path to that square, removing all later squares. The path can then be extended again from there.
- **Stopping behavior:** Hitting a bush, the grid edge, or a corner with both side squares blocked stops the previewed path from growing; the valid path up to that point is kept. While stopped, squares outside the path are ignored. Moving back onto any square in the path truncates to it and clears the stop. On pointer release, the avatar walks the current previewed path.
- **Pointer release & off-canvas:** Releasing the pointer—or leaving the canvas while dragging—ends the drag gesture and starts walking the valid previewed path (if any).
- **Click while moving & bush clicks:** Clicking anywhere while moving stops the avatar at the next grid square without starting a new move. Clicking a bush has no effect in Milestone 1 (bush selection for searching is part of Milestone 2).
- **Non-adjacent & invalid clicks:** While `Idle`, clicking a non-adjacent square, a bush, or the avatar's current square does nothing. A single-step click requires pressing and releasing on the same adjacent open square.
- **Stop-walk click isolation:** A click while `Moving` only stops the avatar at the next grid square (finishing the square currently being entered if mid-step, or stopping immediately if already on a square); it cannot also start a drag or queue a new move.
- **No path loops & bush jumps:** The path never contains a loop, because re-entering a previewed square truncates the path to it (see Backtracking & truncation). If a fast pointer jump crosses a bush, fill in valid squares up to the bush and stop path growth there.
- **Canvas right-click:** Suppress the browser context menu on the game canvas so right-click can stop movement cleanly.

### Milestone 2 Search Details (Locked Defaults)
- **Adjacent bush:** Up, down, left or right of the avatar only; diagonal and distant bushes cannot be selected.
- **Selecting:** Press and release on the same adjacent bush while `Idle` or `Typing`. A yellow ring shows the selected bush; clicking another adjacent bush switches to it. Any walk, even to another square next to the same bush, clears the selection. The ring disappears when the search starts, so searched bushes look unchanged.
- **Order is free:** The player can select a bush and then type, or type `search` and then select a bush before pressing `Enter`.
- **Chat input:** Letters a–z only (capitals ignored), up to 12 letters, plus `Backspace` and `Enter`. Keys pressed while moving or during a search are dropped, not saved. `Enter` on an empty box does nothing.
- **While typing:** Clicks cannot move the avatar; they can only select an adjacent bush. Typing during a drag cancels the drag.
- **Typos:** Any word other than `search`, or `search` with no bush selected, makes the box wobble and clear. The selection is kept.
- **During a search:** The avatar slides into the bush, the bush shakes, and the avatar slides back out, 5 seconds in total. All clicks and keys are ignored. Whether it is the bird's bush is decided when the search starts.
- **Result:** A wrong bush shows "Nothing here" below the chat box. The bird's bush shows the bird and "You found the bird!", then freezes input; reload the page to play again until Milestone 5 adds a restart.

### Milestone 3 Cuckoo Details (Locked Defaults)
- **Starting:** Type `cuckoo` and press `Enter` while `Idle` or `Typing`; no bush needs to be selected. A selected bush stays selected.
- **During the call:** "cuckoo" appears above the avatar one letter at a time over 3 seconds. All clicks and keys are ignored.
- **8 overlapping zones:** Eight 90° cones point from the avatar every 45° (like a clock face: 10:30–1:30 is up, 12:00–3:00 is up-right, 1:30–4:30 is right, and so on). Neighbouring cones overlap by half.
- **Which cone shows:** One of the cones containing the bird, picked at random (decided when the call starts). Cone edges count as inside, so a bird in the avatar's row, column or exact diagonal has 3 possible cones; any other bird has 2. The bird can be anywhere inside the shown cone.
- **Reply:** A translucent orange cone with "bird" inside appears from the avatar once the call ends, and input unlocks at once. It is drawn slightly wider than 90° (±50°) so a bush exactly on a cone edge still looks inside. It fades over 2 seconds; any click removes it immediately and still does its normal job.

### Typing & Action Rules
- **One action at a time:** The avatar cannot move while the player is typing, and the player cannot type while any action is ongoing (moving, searching, or saying "cuckoo").
- **Typing lifecycle:** Typing begins on the first letter entered and ends when pressing `Enter` or deleting all letters.
- **Cancelling actions:**
  - A clicked bush can be cancelled by moving away before typing.
  - Once typing starts, the player can delete all letters and then walk away.
  - Pressing `Enter` confirms the action; the avatar cannot move until the action completes.
- **Chat box:** Always visible. Capital letters do not matter. A typo has no penalty and triggers no action; the chat box wobbles briefly and clears.

### Player States
The player is in strictly one state at a time:

| State | Can move? | Can type? |
| --- | --- | --- |
| Idle | Yes | Yes |
| Moving | Already moving | No |
| Typing | No | Yes |
| Searching or saying "cuckoo" | No | No |

### Actions & Hints
- **Search (`search`):** Click an adjacent bush, type `search`, and press `Enter`. Takes **5 seconds**, shown with the avatar inside the shaking bush while the timer continues running. Searched bushes look identical to unsearched bushes.
- **Hint (`cuckoo`):** Type `cuckoo` and press `Enter`. Takes **3 seconds** (the word emerges from the avatar's mouth letter by letter). The bird replies "bird" in a 90° cone from the avatar, picked at random from eight overlapping cones (one every 45°) that contain the bird, so it shows only a general direction.
- **Landmarks (`crumb` — future level):** Typing `crumb` drops a visible breadcrumb on the floor (introduced in a later level).

### Timer & Win / Lose Conditions
- **Timer:** Level 1 lasts **3 minutes** and keeps running while typing or performing actions.
- **Win:** Search the bush containing the bird. A search started before the timer expires still counts as a win.
- **Lose:** The timer reaches zero, unless a search of the correct bush is already underway.

### Placeholder Art
- **Bushes:** Green circles
- **Avatar:** Blue square

---

## Ideas to Explore (Undecided — Revisit Later)
The current grid rules remain active unless explicitly changed in `DECISIONS.md`.

### Map Without a Visible Grid
| Option | Benefit | Cost or Risk |
| --- | --- | --- |
| Keep the grid (recommended for first playable) | Simplest to build, learn, and test | Maps can look rigid |
| Hidden, finer grid | Bushes vary in size and position; looks organic | Visuals must match collision bounds |
| Fully free movement | Most flexible, natural-looking maps | Harder pathfinding, collisions, and testing |

If moving to free movement later, settle: search distance with nearby bush highlighting, minimum gap between bushes with reachability check, single-click behavior, and edge sliding.

### Making the "cuckoo" Hint Harder (Later Levels)
- Limit the number of "cuckoo" uses per level.
- Show the directional hint only briefly.
- Make the hint occasionally wrong (note: may feel unfair to beginners).

### Other Grid Complexities
- Larger maps, walls, and water obstacles.
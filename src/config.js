// Game configuration constants. Tune values here, not in logic or scene code.

export const GRID_SIZE = 7;
export const WALK_SPEED_SQUARES_PER_SEC = 2;
export const STEP_DURATION_MS = 1000 / WALK_SPEED_SQUARES_PER_SEC;

// A pointer segment that crosses a column line and a row line within this many
// squares of travel of each other counts as cutting a corner; the path then
// staircases around it through whichever side square is open.
export const DRAG_CORNER_TOLERANCE = 0.1;
// Set true to log every drag pointer segment and the resulting path to the console.
export const DEBUG_DRAG_LOG = false;

export const SEARCH_DURATION_MS = 5000;
// Part of the search time spent sliding into and back out of the bush.
export const SEARCH_SLIDE_MS = 200;
export const SEARCH_WORD = 'search';
export const CHAT_MAX_LENGTH = 12;
export const CHAT_WOBBLE_MS = 300;
// Set true to mark the bird's bush (for testing "right bush wins").
export const DEBUG_SHOW_BIRD = false;

export const CUCKOO_WORD = 'cuckoo';
// "cuckoo" spells out letter by letter over this time; input is locked meanwhile.
export const CUCKOO_DURATION_MS = 3000;
// How long the "bird" reply cone takes to fade (a click removes it at once).
export const CUCKOO_REPLY_MS = 2000;
// Zones are 90° (45° each side); the cone is drawn a little wider so a bush
// exactly on a zone edge still looks inside it.
export const CUCKOO_CONE_DRAW_HALF_ANGLE = 50;

// Used by later milestones; defined here so all tunables live in one place.
export const LEVEL_TIMER_SECONDS = 180;

// Level 1 layout (DESIGN.md): B = bush, A = avatar start, . = open square.
export const LEVEL_1_LAYOUT = [
  'B.B.B.B',
  '.......',
  'B.....B',
  '...A...',
  'B.....B',
  '.......',
  'B.B.B.B',
];

// Rendering layout (pixels).
export const TILE_SIZE = 80;
export const BOARD_MARGIN = 40;
export const CHAT_RESERVED_HEIGHT = 140; // space below the grid for the chat box
export const CANVAS_WIDTH = GRID_SIZE * TILE_SIZE + BOARD_MARGIN * 2;
export const CANVAS_HEIGHT = GRID_SIZE * TILE_SIZE + BOARD_MARGIN * 2 + CHAT_RESERVED_HEIGHT;

export const COLORS = {
  background: 0xf3efe2,
  tile: 0xe6dfc8,
  gridLine: 0xb8ad8c,
  bush: 0x3f9a3f,
  avatar: 0x2f6fd6,
  pathPreview: 0xf2c14e,
  selection: 0xf2c14e,
  bird: 0xe0662d,
  cone: 0xe0662d,
  chatBox: 0xffffff,
  chatBorder: 0x8a8166,
  text: '#3a3527',
  hintText: '#9a9077',
};

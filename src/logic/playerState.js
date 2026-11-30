// Central single-state player model (D-04). Every input path must go through this.

export const PlayerState = Object.freeze({
  Idle: 'Idle',
  Moving: 'Moving',
  Typing: 'Typing',
  ActionBusy: 'ActionBusy', // "search" or "cuckoo" in progress (Milestone 2+)
});

const ALLOWED = {
  [PlayerState.Idle]: [PlayerState.Moving, PlayerState.Typing],
  [PlayerState.Moving]: [PlayerState.Idle],
  [PlayerState.Typing]: [PlayerState.Idle, PlayerState.ActionBusy],
  [PlayerState.ActionBusy]: [PlayerState.Idle],
};

export function createPlayerState(initial = PlayerState.Idle) {
  let state = initial;
  return {
    get current() {
      return state;
    },
    is: (s) => state === s,
    canTransition: (to) => ALLOWED[state].includes(to),
    // Returns true if the transition happened, false if it was not allowed.
    transition(to) {
      if (!ALLOWED[state].includes(to)) return false;
      state = to;
      return true;
    },
  };
}

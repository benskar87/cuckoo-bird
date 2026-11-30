import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createPlayerState, PlayerState } from '../src/logic/playerState.js';

test('starts Idle', () => {
  assert.equal(createPlayerState().current, PlayerState.Idle);
});

test('Idle <-> Moving is allowed', () => {
  const s = createPlayerState();
  assert.equal(s.transition(PlayerState.Moving), true);
  assert.equal(s.current, PlayerState.Moving);
  assert.equal(s.transition(PlayerState.Idle), true);
});

test('cannot type or start an action while moving', () => {
  const s = createPlayerState(PlayerState.Moving);
  assert.equal(s.transition(PlayerState.Typing), false);
  assert.equal(s.transition(PlayerState.ActionBusy), false);
  assert.equal(s.current, PlayerState.Moving);
});

test('cannot move while typing or busy', () => {
  assert.equal(createPlayerState(PlayerState.Typing).transition(PlayerState.Moving), false);
  assert.equal(createPlayerState(PlayerState.ActionBusy).transition(PlayerState.Moving), false);
});

test('Moving -> Moving is rejected (no overlapping walks)', () => {
  assert.equal(createPlayerState(PlayerState.Moving).transition(PlayerState.Moving), false);
});

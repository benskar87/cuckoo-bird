import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createChatInput } from '../src/logic/chatInput.js';

const typeAll = (chat, keys) => keys.map((k) => chat.handleKey(k));

test('letters are stored lowercase (capitals do not matter)', () => {
  const chat = createChatInput();
  typeAll(chat, [...'SeArCh']);
  assert.equal(chat.text, 'search');
});

test('non-letter keys are ignored', () => {
  const chat = createChatInput();
  const results = typeAll(chat, [' ', '1', 'Shift', 'ArrowLeft', 'é', 'Tab', 'Escape']);
  assert.ok(results.every((r) => r.type === 'none'));
  assert.equal(chat.text, '');
});

test('Backspace deletes; deleting the last letter reports emptied', () => {
  const chat = createChatInput();
  typeAll(chat, ['a', 'b']);
  assert.deepEqual(chat.handleKey('Backspace'), { type: 'changed', text: 'a' });
  assert.deepEqual(chat.handleKey('Backspace'), { type: 'emptied' });
  assert.deepEqual(chat.handleKey('Backspace'), { type: 'none' });
});

test('Enter submits the word and clears the box; Enter on empty does nothing', () => {
  const chat = createChatInput();
  assert.deepEqual(chat.handleKey('Enter'), { type: 'none' });
  typeAll(chat, [...'Search']);
  assert.deepEqual(chat.handleKey('Enter'), { type: 'submit', word: 'search' });
  assert.equal(chat.text, '');
});

test('text stops growing at the max length', () => {
  const chat = createChatInput({ maxLength: 3 });
  typeAll(chat, [...'abcd']);
  assert.equal(chat.text, 'abc');
});

// Pure chat-box text buffer (D-05). Takes KeyboardEvent.key strings.
// Accepts letters a-z only (stored lowercase), Backspace and Enter.
//
// handleKey() returns one of:
//   { type: 'none' }               key ignored (or nothing changed)
//   { type: 'changed', text }      text changed and is not empty
//   { type: 'emptied' }            the last letter was deleted
//   { type: 'submit', word }       Enter on non-empty text; the buffer is cleared

import { CHAT_MAX_LENGTH } from '../config.js';

export function createChatInput({ maxLength = CHAT_MAX_LENGTH } = {}) {
  let text = '';

  return {
    get text() {
      return text;
    },
    clear() {
      text = '';
    },
    handleKey(key) {
      if (/^[a-z]$/i.test(key)) {
        if (text.length >= maxLength) return { type: 'none' };
        text += key.toLowerCase();
        return { type: 'changed', text };
      }
      if (key === 'Backspace') {
        if (!text) return { type: 'none' };
        text = text.slice(0, -1);
        return text ? { type: 'changed', text } : { type: 'emptied' };
      }
      if (key === 'Enter') {
        if (!text) return { type: 'none' };
        const word = text;
        text = '';
        return { type: 'submit', word };
      }
      return { type: 'none' };
    },
  };
}

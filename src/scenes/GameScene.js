// Phaser rendering + input wiring.
// All game rules live in src/logic; this scene only converts pixels to cells,
// forwards pointer and key events, draws state, and runs tweens and timers.

import * as Phaser from 'phaser';
import {
  LEVEL_1_LAYOUT,
  TILE_SIZE,
  BOARD_MARGIN,
  STEP_DURATION_MS,
  SEARCH_DURATION_MS,
  SEARCH_SLIDE_MS,
  CHAT_WOBBLE_MS,
  COLORS,
  DEBUG_DRAG_LOG,
  DEBUG_SHOW_BIRD,
} from '../config.js';
import { parseLayout, findUnreachableBushes, cellKey } from '../logic/grid.js';
import { createGameController } from '../logic/gameController.js';

const CHAT_HINT = 'Click a bush next to you, type search, press Enter';

export class GameScene extends Phaser.Scene {
  constructor() {
    super('GameScene');
  }

  create() {
    this.grid = parseLayout(LEVEL_1_LAYOUT);
    const unreachable = findUnreachableBushes(this.grid);
    if (unreachable.length) console.error('Unreachable bushes in layout:', unreachable);

    this.game_ = createGameController(this.grid);

    this.drawBoard();
    this.previewGfx = this.add.graphics();

    const start = this.cellCenter(this.grid.start);
    const avatarSize = TILE_SIZE * 0.55;
    // Drawn before the bushes so a searching avatar is hidden inside its bush.
    this.avatar = this.add.rectangle(start.x, start.y, avatarSize, avatarSize, COLORS.avatar);

    this.drawBushes();
    this.selectionGfx = this.add.graphics();
    if (DEBUG_SHOW_BIRD) this.drawBirdMarker();
    this.createChatBox();

    this.input.mouse.disableContextMenu();
    this.input.on('pointerdown', this.onPointerDown, this);
    this.input.on('pointermove', this.onPointerMove, this);
    this.input.on('pointerup', this.onPointerUp, this);
    this.input.on('pointerupoutside', this.onPointerLeave, this);
    this.input.on('gameout', this.onPointerLeave, this);
    // Plain DOM key events: Phaser's keyboard queue replayed keys that arrived
    // in the same frame (fast typing showed "xyz" as "xxyxyxyz").
    this.onKeyDown = this.onKeyDown.bind(this);
    window.addEventListener('keydown', this.onKeyDown);
    this.events.once('shutdown', () => window.removeEventListener('keydown', this.onKeyDown));
  }

  // ---- coordinate helpers ----

  cellCenter(cell) {
    return {
      x: BOARD_MARGIN + cell.x * TILE_SIZE + TILE_SIZE / 2,
      y: BOARD_MARGIN + cell.y * TILE_SIZE + TILE_SIZE / 2,
    };
  }

  // Pointer position in grid units (1 = one square); floor() gives the square.
  pointerPoint(pointer) {
    return {
      x: (pointer.x - BOARD_MARGIN) / TILE_SIZE,
      y: (pointer.y - BOARD_MARGIN) / TILE_SIZE,
    };
  }

  // ---- drawing ----

  drawBoard() {
    const g = this.add.graphics();
    const size = this.grid.width * TILE_SIZE;
    g.fillStyle(COLORS.tile, 1);
    g.fillRect(BOARD_MARGIN, BOARD_MARGIN, size, size);
    g.lineStyle(2, COLORS.gridLine, 1);
    for (let i = 0; i <= this.grid.width; i++) {
      const p = BOARD_MARGIN + i * TILE_SIZE;
      g.lineBetween(p, BOARD_MARGIN, p, BOARD_MARGIN + size);
      g.lineBetween(BOARD_MARGIN, p, BOARD_MARGIN + size, p);
    }
  }

  drawBushes() {
    this.bushSprites = new Map();
    for (const bush of this.grid.bushes) {
      const { x, y } = this.cellCenter(bush);
      this.bushSprites.set(cellKey(bush), this.add.circle(x, y, TILE_SIZE * 0.38, COLORS.bush));
    }
  }

  drawBirdMarker() {
    const { x, y } = this.cellCenter(this.game_.birdBush);
    this.add.circle(x, y, 6, COLORS.bird);
  }

  drawPreview() {
    this.previewGfx.clear();
    const preview = this.game_.preview;
    if (!preview) return;
    this.previewGfx.fillStyle(COLORS.pathPreview, 0.55);
    const inset = 6;
    for (const cell of preview.steps) {
      this.previewGfx.fillRect(
        BOARD_MARGIN + cell.x * TILE_SIZE + inset,
        BOARD_MARGIN + cell.y * TILE_SIZE + inset,
        TILE_SIZE - inset * 2,
        TILE_SIZE - inset * 2,
      );
    }
  }

  // Temporary ring on the selected bush; gone once a search starts.
  drawSelection() {
    this.selectionGfx.clear();
    const bush = this.game_.selectedBush;
    if (!bush) return;
    const { x, y } = this.cellCenter(bush);
    this.selectionGfx.lineStyle(4, COLORS.selection, 1);
    this.selectionGfx.strokeCircle(x, y, TILE_SIZE * 0.45);
  }

  redraw() {
    this.drawPreview();
    this.drawSelection();
    this.drawChat();
  }

  // ---- chat box ----

  createChatBox() {
    const boardBottom = BOARD_MARGIN + this.grid.height * TILE_SIZE;
    const width = this.grid.width * TILE_SIZE;
    const height = 48;
    const y = boardBottom + 24;

    this.chat = this.add.container(BOARD_MARGIN, y);
    const box = this.add.rectangle(0, 0, width, height, COLORS.chatBox).setOrigin(0, 0);
    box.setStrokeStyle(2, COLORS.chatBorder);
    const style = { fontFamily: 'sans-serif', fontSize: '22px', color: COLORS.text };
    this.chatText = this.add.text(16, height / 2, '', style).setOrigin(0, 0.5);
    this.chatHint = this.add
      .text(16, height / 2, CHAT_HINT, { ...style, fontSize: '18px', color: COLORS.hintText })
      .setOrigin(0, 0.5);
    this.chat.add([box, this.chatText, this.chatHint]);

    this.statusText = this.add.text(BOARD_MARGIN, y + height + 14, '', {
      fontFamily: 'sans-serif',
      fontSize: '20px',
      color: COLORS.text,
    });
    this.drawChat();
  }

  drawChat() {
    const text = this.game_.chatText;
    this.chatText.setText(text ? `${text}|` : '');
    this.chatHint.setVisible(!text && !this.game_.won);
  }

  wobbleChat() {
    this.tweens.killTweensOf(this.chat);
    this.chat.x = BOARD_MARGIN;
    this.tweens.add({
      targets: this.chat,
      x: BOARD_MARGIN + 8,
      duration: CHAT_WOBBLE_MS / 6,
      yoyo: true,
      repeat: 2,
      ease: 'Sine.easeInOut',
      onComplete: () => (this.chat.x = BOARD_MARGIN),
    });
  }

  setStatus(message) {
    this.statusText.setText(message);
  }

  // ---- input ----

  onPointerDown(pointer) {
    this.game_.pointerDown(this.pointerPoint(pointer), pointer.button);
    this.redraw();
  }

  onPointerMove(pointer) {
    if (!pointer.isDown) return;
    const point = this.pointerPoint(pointer);
    const crossed = this.game_.pointerMove(point);
    if (DEBUG_DRAG_LOG && crossed.length) {
      const fmt = (c) => `${c.x},${c.y}`;
      const preview = this.game_.preview;
      console.log(
        `[drag] to (${point.x.toFixed(2)},${point.y.toFixed(2)}) crossed [${crossed.map(fmt).join(' ')}]`,
        `path [${preview.steps.map(fmt).join(' ')}]`,
        preview.stopped ? `STOPPED: ${preview.stopReason}` : '',
      );
    }
    this.drawPreview();
  }

  onPointerUp(pointer) {
    const started = this.game_.pointerUp(this.pointerPoint(pointer));
    this.redraw();
    if (started) this.walkNextStep();
  }

  onPointerLeave() {
    const started = this.game_.pointerLeave();
    this.redraw();
    if (started) this.walkNextStep();
  }

  onKeyDown(event) {
    if ((event.repeat && event.key !== 'Backspace') || event.ctrlKey || event.metaKey || event.altKey) return;
    const result = this.game_.key(event.key);
    if (result.type === 'none') return;
    if (event.key === 'Backspace' || event.key === ' ') event.preventDefault();
    if (result.type === 'text') this.setStatus('');
    if (result.type === 'typo') this.wobbleChat();
    if (result.type === 'search') this.playSearch(result.bush);
    this.redraw();
  }

  // ---- walking ----

  walkNextStep() {
    const target = this.game_.nextStep();
    if (!target) return;
    const { x, y } = this.cellCenter(target);
    this.tweens.add({
      targets: this.avatar,
      x,
      y,
      duration: STEP_DURATION_MS,
      ease: 'Linear',
      onComplete: () => {
        this.game_.arriveStep();
        this.walkNextStep();
      },
    });
  }

  // ---- search ----

  // Slide into the bush, shake it, slide back out: SEARCH_DURATION_MS in total.
  playSearch(bush) {
    this.setStatus('');
    const sprite = this.bushSprites.get(cellKey(bush));
    const into = this.cellCenter(bush);
    const back = this.cellCenter(this.game_.avatarCell);
    const shakeMs = SEARCH_DURATION_MS - SEARCH_SLIDE_MS * 2;
    const shakeStep = 60;

    this.tweens.chain({
      tweens: [
        { targets: this.avatar, x: into.x, y: into.y, duration: SEARCH_SLIDE_MS },
        {
          targets: sprite,
          x: into.x + 4,
          duration: shakeStep,
          yoyo: true,
          repeat: Math.max(0, Math.round(shakeMs / (shakeStep * 2)) - 1),
          ease: 'Sine.easeInOut',
          onComplete: () => (sprite.x = into.x),
        },
        { targets: this.avatar, x: back.x, y: back.y, duration: SEARCH_SLIDE_MS },
      ],
      onComplete: () => this.finishSearch(bush),
    });
  }

  finishSearch(bush) {
    const result = this.game_.completeSearch();
    if (!result) return;
    if (result.found) this.showWin(bush);
    else this.setStatus('Nothing here');
    this.redraw();
  }

  showWin(bush) {
    const { x, y } = this.cellCenter(bush);
    const birdSprite = this.add.circle(x, y, 12, COLORS.bird);
    this.tweens.add({ targets: birdSprite, y: y - TILE_SIZE * 0.6, duration: 400, ease: 'Back.easeOut' });

    const cx = BOARD_MARGIN + (this.grid.width * TILE_SIZE) / 2;
    const cy = BOARD_MARGIN + (this.grid.height * TILE_SIZE) / 2;
    this.add.rectangle(cx, cy, 420, 110, COLORS.chatBox, 0.95).setStrokeStyle(3, COLORS.chatBorder);
    this.add
      .text(cx, cy - 16, 'You found the bird!', { fontFamily: 'sans-serif', fontSize: '32px', color: COLORS.text })
      .setOrigin(0.5);
    this.add
      .text(cx, cy + 26, 'Reload the page to play again', {
        fontFamily: 'sans-serif',
        fontSize: '18px',
        color: COLORS.hintText,
      })
      .setOrigin(0.5);
    this.setStatus('');
  }
}

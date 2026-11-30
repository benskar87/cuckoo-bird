// Phaser rendering + input wiring for Milestone 1.
// All movement rules live in src/logic; this scene only converts pixels to
// cells, forwards pointer events, draws state, and tweens the avatar.

import * as Phaser from 'phaser';
import {
  LEVEL_1_LAYOUT,
  TILE_SIZE,
  BOARD_MARGIN,
  STEP_DURATION_MS,
  COLORS,
  DEBUG_DRAG_LOG,
} from '../config.js';
import { parseLayout, findUnreachableBushes } from '../logic/grid.js';
import { createMovementController } from '../logic/movementController.js';

export class GameScene extends Phaser.Scene {
  constructor() {
    super('GameScene');
  }

  create() {
    this.grid = parseLayout(LEVEL_1_LAYOUT);
    const unreachable = findUnreachableBushes(this.grid);
    if (unreachable.length) console.error('Unreachable bushes in layout:', unreachable);

    this.movement = createMovementController(this.grid);

    this.drawBoard();
    this.previewGfx = this.add.graphics();
    this.drawBushes();

    const start = this.cellCenter(this.grid.start);
    const avatarSize = TILE_SIZE * 0.55;
    this.avatar = this.add.rectangle(start.x, start.y, avatarSize, avatarSize, COLORS.avatar);

    this.input.mouse.disableContextMenu();
    this.input.on('pointerdown', this.onPointerDown, this);
    this.input.on('pointermove', this.onPointerMove, this);
    this.input.on('pointerup', this.onPointerUp, this);
    this.input.on('pointerupoutside', this.onPointerLeave, this);
    this.input.on('gameout', this.onPointerLeave, this);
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
    for (const bush of this.grid.bushes) {
      const { x, y } = this.cellCenter(bush);
      this.add.circle(x, y, TILE_SIZE * 0.38, COLORS.bush);
    }
  }

  drawPreview() {
    this.previewGfx.clear();
    const preview = this.movement.preview;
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

  // ---- input ----

  onPointerDown(pointer) {
    this.movement.pointerDown(this.pointerPoint(pointer), pointer.button);
    this.drawPreview();
  }

  onPointerMove(pointer) {
    if (!pointer.isDown) return;
    const point = this.pointerPoint(pointer);
    const crossed = this.movement.pointerMove(point);
    if (DEBUG_DRAG_LOG && crossed.length) {
      const fmt = (c) => `${c.x},${c.y}`;
      const preview = this.movement.preview;
      console.log(
        `[drag] to (${point.x.toFixed(2)},${point.y.toFixed(2)}) crossed [${crossed.map(fmt).join(' ')}]`,
        `path [${preview.steps.map(fmt).join(' ')}]`,
        preview.stopped ? `STOPPED: ${preview.stopReason}` : '',
      );
    }
    this.drawPreview();
  }

  onPointerUp(pointer) {
    const started = this.movement.pointerUp(this.pointerPoint(pointer));
    this.drawPreview();
    if (started) this.walkNextStep();
  }

  onPointerLeave() {
    const started = this.movement.pointerLeave();
    this.drawPreview();
    if (started) this.walkNextStep();
  }

  // ---- walking ----

  walkNextStep() {
    const target = this.movement.nextStep();
    if (!target) return;
    const { x, y } = this.cellCenter(target);
    this.tweens.add({
      targets: this.avatar,
      x,
      y,
      duration: STEP_DURATION_MS,
      ease: 'Linear',
      onComplete: () => {
        this.movement.arriveStep();
        this.walkNextStep();
      },
    });
  }
}

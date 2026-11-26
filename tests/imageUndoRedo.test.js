import test from 'node:test';
import assert from 'node:assert/strict';
import {
  checkHasMaskPixels,
  CanvasHistoryManager,
  stepImageHistory
} from '../src/utils/maskUtils.js';

test('checkHasMaskPixels - accurately detects mask strokes in pixel data', () => {
  // Empty / null cases
  assert.equal(checkHasMaskPixels(null), false);
  assert.equal(checkHasMaskPixels({}), false);
  assert.equal(checkHasMaskPixels({ data: new Uint8ClampedArray(16) }), false);

  // Buffer with only transparent or near-zero alpha (alpha <= 10)
  const transparent = new Uint8ClampedArray(40);
  transparent[3] = 5;
  transparent[7] = 10;
  assert.equal(checkHasMaskPixels({ data: transparent }), false);

  // Buffer with painted pixel (alpha > 10)
  const painted = new Uint8ClampedArray(40);
  painted[3] = 165; // Mask alpha
  assert.equal(checkHasMaskPixels({ data: painted }), true);

  // Painted pixel deep inside buffer
  const paintedDeep = new Uint8ClampedArray(400);
  paintedDeep[399] = 255;
  assert.equal(checkHasMaskPixels({ data: paintedDeep }), true);
});

test('CanvasHistoryManager - full undo and redo cycle for canvas drawing', () => {
  const manager = new CanvasHistoryManager(5);

  assert.equal(manager.canUndo, false);
  assert.equal(manager.canRedo, false);

  const snapshot0 = { id: 0, tag: 'blank' };
  const snapshot1 = { id: 1, tag: 'stroke-1' };
  const snapshot2 = { id: 2, tag: 'stroke-2' };

  // 1. First stroke starts: push initial blank state
  manager.push(snapshot0);
  assert.equal(manager.canUndo, true);
  assert.equal(manager.canRedo, false);

  // 2. Second stroke starts: push stroke-1 state
  manager.push(snapshot1);
  assert.equal(manager.canUndo, true);
  assert.equal(manager.canRedo, false);

  // 3. User hits Undo (current canvas is at stroke-2)
  const undoneState = manager.undo(snapshot2);
  assert.deepEqual(undoneState, snapshot1);
  assert.equal(manager.canUndo, true);
  assert.equal(manager.canRedo, true);

  // 4. User hits Undo again (current canvas is at stroke-1)
  const secondUndone = manager.undo(snapshot1);
  assert.deepEqual(secondUndone, snapshot0);
  assert.equal(manager.canUndo, false);
  assert.equal(manager.canRedo, true);

  // 5. User hits Redo (current canvas is at blank)
  const redoneState = manager.redo(snapshot0);
  assert.deepEqual(redoneState, snapshot1);
  assert.equal(manager.canUndo, true);
  assert.equal(manager.canRedo, true);

  // 6. User paints a NEW stroke: Redo stack must be invalidated/cleared
  const snapshotNew = { id: 99, tag: 'new-stroke' };
  manager.push(snapshotNew);
  assert.equal(manager.canUndo, true);
  assert.equal(manager.canRedo, false); // Redo is cleared!
});

test('CanvasHistoryManager - respects maximum history capacity', () => {
  const manager = new CanvasHistoryManager(3);

  manager.push({ step: 1 });
  manager.push({ step: 2 });
  manager.push({ step: 3 });
  manager.push({ step: 4 }); // step 1 should be shifted out

  assert.equal(manager.undoStack.length, 3);
  assert.deepEqual(manager.undoStack[0], { step: 2 });
  assert.deepEqual(manager.undoStack[2], { step: 4 });
});

test('stepImageHistory - correctly steps back (undo) and forward (redo) through image history', () => {
  const history = [
    { id: 'img-3', name: 'Inpaint Result' },  // Index 0: newest
    { id: 'img-2', name: 'Img2Img Result' },  // Index 1: middle
    { id: 'img-1', name: 'Original Upload' }  // Index 2: oldest
  ];

  // At img-3 (newest):
  // Step back (undo image change) -> goes to img-2
  const prev1 = stepImageHistory(history, 'img-3', 'back');
  assert.equal(prev1.id, 'img-2');

  // Step back again -> goes to img-1
  const prev2 = stepImageHistory(history, 'img-2', 'back');
  assert.equal(prev2.id, 'img-1');

  // At img-1 (oldest), cannot step back further
  const prevNone = stepImageHistory(history, 'img-1', 'back');
  assert.equal(prevNone, null);

  // At img-1 (oldest):
  // Step forward (redo image change) -> goes to img-2
  const next1 = stepImageHistory(history, 'img-1', 'forward');
  assert.equal(next1.id, 'img-2');

  // Step forward again -> goes to img-3
  const next2 = stepImageHistory(history, 'img-2', 'forward');
  assert.equal(next2.id, 'img-3');

  // At img-3 (newest), cannot step forward further
  const nextNone = stepImageHistory(history, 'img-3', 'forward');
  assert.equal(nextNone, null);

  // If currentId is not in history (e.g. initial reference image view), forward gives newest item
  const forwardFromUnset = stepImageHistory(history, null, 'forward');
  assert.equal(forwardFromUnset.id, 'img-3');
});

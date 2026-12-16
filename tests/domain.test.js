import test from 'node:test';
import assert from 'node:assert/strict';
import { initial, addEntry, powers, reconcile, award, hatchStage, validate, portalAvailable } from '../src/domain.js';

test('confirmed discoveries are distinct; treats and repeated food do not remove or multiply them', () => {
  const save = initial(); const now = new Date(2026, 11, 13, 12);
  addEntry(save, 'apple', now, true); addEntry(save, 'banana', now, true);
  addEntry(save, 'chocolate', now, true); addEntry(save, 'broccoli', now, false);
  assert.deepEqual(powers(save, '2026-12-13'), { groups: ['fruit'], readiness: 17, celebrate: false });
  save.diaryEntries = save.diaryEntries.filter(e => e.foodId !== 'apple' && e.foodId !== 'banana');
  assert.equal(powers(save, '2026-12-13').readiness, 0);
});
test('calendar rollover retains inventory and the uncompleted checkpoint', () => {
  const save = initial(); award(save, new Date(2026, 11, 12));
  save.adventureProgress.checkpoint = 2;
  reconcile(save, new Date(2026, 11, 13));
  assert.equal(save.currentDay, '2026-12-13');
  assert.equal(save.inventory.length, 1); assert.equal(save.adventureProgress.checkpoint, 2);
});
test('room settings and pose survive validated JSON round trip', () => {
  const save = initial(); save.roomLayout = { night: true, starGames: 2 }; save.equippedItems = ['pose-cheer']; save.settings.audio = false;
  const restored = validate(JSON.parse(JSON.stringify(save)));
  assert.deepEqual(restored.roomLayout, save.roomLayout); assert.deepEqual(restored.equippedItems, ['pose-cheer']); assert.equal(restored.settings.audio, false);
});
test('evening access needs no food and override works before evening', () => {
  const save = initial();
  assert.equal(portalAvailable(save, new Date(2026, 11, 13, 19, 30)), true);
  assert.equal(portalAvailable(save, new Date(2026, 11, 13, 10)), false);
  assert.equal(portalAvailable(save, new Date(2026, 11, 13, 10), true), true);
});
test('reward is idempotent and hatching uses calendar days independently of diary', () => {
  const save = initial(); const now = new Date(2026, 11, 10, 23, 55);
  award(save, now); award(save, new Date(2026, 11, 11));
  assert.equal(save.inventory.length, 1);
  assert.equal(hatchStage(save.inventory[0], new Date(2026, 11, 13, 0, 5)), 3);
});
test('unsupported save schemas are rejected without changing the supplied save', () => {
  const broken = { ...initial(), schemaVersion: 99 };
  assert.throws(() => validate(broken), /Invalid backup version/);
  assert.equal(broken.schemaVersion, 99);
});

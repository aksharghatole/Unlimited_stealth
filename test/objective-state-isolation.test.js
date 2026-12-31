import test from 'node:test';
import assert from 'node:assert/strict';
import { Facility, FLOOR_COUNT } from '../js/facility.js';
import { TileType } from '../js/lab.js';

const center = p => ({ x: (p.x + .5) * 40, y: (p.y + .5) * 40 });

test('objective mutations in one run never leak into another live run', () => {
  for (let seed = 0; seed < 500; seed++) {
    for (let floor = 1; floor <= FLOOR_COUNT; floor++) {
      const activeRun = new Facility(seed, floor);
      const untouchedRun = new Facility(seed, floor);

      for (const relay of activeRun.relays) {
        assert.equal(activeRun.interact(center(relay))?.ok, true);
      }
      if (activeRun.bypass) {
        assert.equal(activeRun.interact(center(activeRun.bypass))?.ok, true);
      } else {
        assert.equal(activeRun.interact(center(activeRun.card))?.ok, true);
      }

      assert.equal(activeRun.exitOpen, true, `active run should complete: ${seed}/${floor}`);
      assert.equal(untouchedRun.exitOpen, false, `other run must stay locked: ${seed}/${floor}`);
      assert.equal(untouchedRun.keycardTaken, false);
      assert.equal(untouchedRun.route, null);
      assert.ok(untouchedRun.relays.every(relay => relay.active === false));
      if (untouchedRun.bypass) {
        assert.equal(untouchedRun.bypass.active, false);
        assert.equal(untouchedRun.isWall(untouchedRun.bypass.gate.x, untouchedRun.bypass.gate.y), true);
      }
      assert.ok(untouchedRun.items.every(item => item.collected === false));
      assert.equal(untouchedRun.map[untouchedRun.exit.y][untouchedRun.exit.x], TileType.DOOR_LOCKED,
        `other run's elevator tile must remain locked: ${seed}/${floor}`);
    }
  }
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { Facility, FLOOR_COUNT } from '../js/facility.js';
import { clearSight } from '../js/security.js';

const center = (p, lab) => ({
  x: (p.x + 0.5) * lab.tileSize,
  y: (p.y + 0.5) * lab.tileSize
});

test('objective interaction range never bypasses opaque geometry across 500 seeds', () => {
  let occludedPositions = 0;

  for (let seed = 0; seed < 500; seed++) {
    for (let floor = 1; floor <= FLOOR_COUNT; floor++) {
      const lab = new Facility(seed, floor);
      const reachable = lab.reachable();

      for (const target of lab.objectiveTargets()) {
        let foundForTarget = false;

        for (const id of reachable) {
          const [x, y] = id.split(',').map(Number);
          if (lab.isWall(x, y)) continue;

          const tileCenter = center({ x, y }, lab);
          for (const dx of [-15, 0, 15]) {
            for (const dy of [-15, 0, 15]) {
              const player = { x: tileCenter.x + dx, y: tileCenter.y + dy };
              if (lab.distanceTo(player, target) > 55) continue;
              if (clearSight(lab, player, center(target, lab))) continue;

              foundForTarget = true;
              occludedPositions++;
              assert.equal(
                lab.canUse(player, target),
                false,
                `occluded interaction seed=${seed} floor=${floor} target=${target.type}`
              );
            }
          }
        }

        // Some generated objectives have no in-range wall-separated floor
        // position; the global assertion below ensures the matrix exercises
        // real occlusion cases rather than passing vacuously.
        if (foundForTarget) assert.ok(true);
      }
    }
  }

  assert.ok(occludedPositions > 0, 'the seeded matrix must exercise occluded interaction positions');
});

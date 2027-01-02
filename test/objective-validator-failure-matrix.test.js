import test from 'node:test';
import assert from 'node:assert/strict';
import { Facility, FLOOR_COUNT } from '../js/facility.js';
import { TileType } from '../js/lab.js';

const center = tile => ({
  x: (tile.x + .5) * 40,
  y: (tile.y + .5) * 40
});

function interactionApproaches(lab, target) {
  const approaches = [];
  for (const id of lab.reachable()) {
    const [x, y] = id.split(',').map(Number);
    if (lab.isWall(x, y)) continue;
    if (lab.canUse(center({ x, y }), target)) approaches.push({ x, y });
  }
  return approaches;
}

test('objective validation rejects sectors after every usable approach to a required interaction is blocked', () => {
  for (let seed = 0; seed < 125; seed++) {
    for (let floor = 2; floor <= FLOOR_COUNT; floor++) {
      const lab = new Facility(seed, floor);
      assert.equal(lab.validateObjectives(), true, `generated sector should validate: ${seed}/${floor}`);

      const required = [
        ...lab.relays,
        lab.card,
        ...(lab.bypass ? [lab.bypass] : [])
      ];

      for (const target of required) {
        const approaches = interactionApproaches(lab, target);
        assert.ok(approaches.length > 0, `required interaction needs a usable approach: ${seed}/${floor}`);

        const originalTiles = approaches.map(({ x, y }) => ({
          x,
          y,
          tile: lab.map[y][x]
        }));

        for (const { x, y } of approaches) lab.map[y][x] = TileType.WALL;

        assert.equal(
          lab.validateObjectives(),
          false,
          `validator must reject an unreachable required interaction: ${seed}/${floor} at ${target.x},${target.y}`
        );

        for (const { x, y, tile } of originalTiles) lab.map[y][x] = tile;
        assert.equal(lab.validateObjectives(), true, `restored sector should validate: ${seed}/${floor}`);
      }
    }
  }
});

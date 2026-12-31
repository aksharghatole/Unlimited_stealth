import test from 'node:test';
import assert from 'node:assert/strict';
import { Facility } from '../js/facility.js';
import { Player } from '../js/player.js';
import { clearSight, sees } from '../js/security.js';

const center = p => ({ x: (p.x + 0.5) * 40, y: (p.y + 0.5) * 40 });

test('opening a maintenance bypass changes collision and security visibility together', () => {
  for (let seed = 0; seed < 500; seed++) {
    for (const floor of [3, 5]) {
      const lab = new Facility(seed, floor);
      assert.ok(lab.bypass, `missing bypass for seed=${seed} floor=${floor}`);

      const gate = lab.bypass.gate;
      const sidePairs = [
        [{ x: gate.x - 1, y: gate.y }, { x: gate.x + 1, y: gate.y }],
        [{ x: gate.x, y: gate.y - 1 }, { x: gate.x, y: gate.y + 1 }]
      ].filter(([a, b]) => !lab.isWall(a.x, a.y) && !lab.isWall(b.x, b.y));
      assert.equal(sidePairs.length, 1, `gate must connect exactly two walkable sides: seed=${seed} floor=${floor}`);

      const [near, far] = sidePairs[0];
      const observer = center(near);
      const subject = center(far);
      const heading = Math.atan2(subject.y - observer.y, subject.x - observer.x);
      const camera = { ...observer, heading };
      const gateCenter = center(gate);
      const playerAtGate = new Player(gateCenter.x, gateCenter.y);

      assert.equal(playerAtGate._collides(playerAtGate.x, playerAtGate.y, lab), true,
        'a locked bypass must block player collision');
      assert.equal(clearSight(lab, observer, subject), false,
        'a locked bypass must block line of sight');
      assert.equal(sees(camera, subject, lab, 200, Math.PI / 2), false,
        'security must not see through a locked bypass');

      for (const relay of lab.relays) {
        assert.equal(lab.interact(center(relay))?.ok, true,
          `relay prerequisite failed: seed=${seed} floor=${floor}`);
      }
      assert.equal(lab.interact(center(lab.bypass))?.ok, true,
        `bypass failed to open: seed=${seed} floor=${floor}`);

      assert.equal(playerAtGate._collides(playerAtGate.x, playerAtGate.y, lab), false,
        'an opened bypass must become traversable');
      assert.equal(clearSight(lab, observer, subject), true,
        'an opened bypass must restore line of sight');
      assert.equal(sees(camera, subject, lab, 200, Math.PI / 2), true,
        'security visibility must use the same opened passage geometry');
    }
  }
});

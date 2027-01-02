import test from 'node:test';
import assert from 'node:assert/strict';
import { Facility } from '../js/facility.js';
import { useConsole } from '../js/console.js';
import { useSecret } from '../js/secrets.js';
import { useAnnex } from '../js/annex.js';

const center = (lab, tile) => ({
  x: (tile.x + .5) * lab.tileSize,
  y: (tile.y + .5) * lab.tileSize
});

function facilityWithOptionalInteractions(floor = 5) {
  for (let seed = 0; seed < 1000; seed++) {
    const lab = new Facility(seed, floor);
    if (lab.console && lab.secret && lab.annex) return lab;
  }
  assert.fail('expected a seeded sector with all optional interactions');
}

test('out-of-range optional interactions fail without changing sector state', () => {
  const lab = facilityWithOptionalInteractions();
  const remote = center(lab, lab.spawn);

  assert.equal(lab.canUse(remote, lab.console, 45), false);
  assert.equal(useConsole(lab, remote, []), null);
  assert.equal(lab.console.used, false);

  assert.equal(lab.canUse(remote, lab.secret.approach, 24), false);
  assert.equal(useSecret(lab, remote), null);
  assert.equal(lab.secret.opened, false);
  assert.equal(lab.secret.read, false);

  assert.equal(lab.canUse(remote, lab.annex.approach, 24), false);
  assert.equal(useAnnex(lab, remote), null);
  assert.equal(lab.annex.opened, false);
  assert.equal(lab.items.includes(lab.annex.supply), false);
});

test('a console with no connected security devices retains its one-use override', () => {
  // Sector three has a console but no cameras or tripwires.
  const lab = facilityWithOptionalInteractions(3);
  const player = center(lab, lab.console);

  const unavailable = useConsole(lab, player, []);
  assert.equal(unavailable?.ok, false);
  assert.match(unavailable?.message ?? '', /no security devices connected/i);
  assert.equal(lab.console.used, false);

  const camera = {
    disabledFor: 0,
    disable(seconds) {
      this.disabledFor = Math.max(this.disabledFor, seconds);
    }
  };
  const activated = useConsole(lab, player, [camera]);
  assert.equal(activated?.ok, true);
  assert.equal(lab.console.used, true);
  assert.ok(camera.disabledFor > 0);

  const repeated = useConsole(lab, player, [camera]);
  assert.equal(repeated?.ok, false);
  assert.match(repeated?.message ?? '', /override spent/i);
  assert.equal(lab.console.used, true);
});

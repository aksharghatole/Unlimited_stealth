import test from 'node:test';
import assert from 'node:assert/strict';
import { Facility } from '../js/facility.js';

const center = tile => ({
  x: (tile.x + .5) * 40,
  y: (tile.y + .5) * 40
});

test('power-distribution sectors support a reachable quiet security-terminal objective across 500 seeds', () => {
  for (let seed = 0; seed < 500; seed++) {
    const lab = new Facility(seed, 2);
    assert.ok(lab.terminal, 'sector must generate its security terminal');
    assert.equal(lab.terminal.active, false);
    assert.equal(lab.validateObjectives(), true, 'terminal approach must remain reachable');
    assert.ok(lab.canReachInteraction(lab.terminal, lab.reachable()));
    assert.match(lab.hint, /SECURITY TERMINAL|restore power/i);

    // A terminal cannot authorize the elevator before its power feed is restored.
    lab.interact(center(lab.terminal));
    assert.equal(lab.exitOpen, false);
    assert.equal(lab.terminal.active, false);
    assert.equal(lab.route, null);

    for (const relay of lab.relays) {
      assert.equal(lab.interact(center(relay))?.ok, true);
    }
    assert.equal(lab.interact(center(lab.terminal))?.ok, true);
    assert.equal(lab.terminal.active, true);
    assert.equal(lab.route, 'terminal');
    assert.equal(lab.keycardTaken, false, 'terminal route must not consume the access card');
    assert.equal(lab.exitOpen, true);
    assert.equal(lab.reachedExit(center(lab.exit)), true);
    assert.equal(lab.objectiveTargets().length, 0);

    const restarted = new Facility(seed, 2);
    assert.equal(restarted.terminal.active, false, 'terminal state resets on a new run');
    assert.equal(restarted.exitOpen, false);
    assert.equal(restarted.route, null);
    assert.equal(restarted.keycardTaken, false);
  }
});

test('the quiet card route remains available and does not activate the security terminal', () => {
  for (let seed = 0; seed < 500; seed++) {
    const lab = new Facility(seed, 2);
    for (const relay of lab.relays) assert.equal(lab.interact(center(relay))?.ok, true);
    assert.equal(lab.collect(center(lab.card)), true);
    assert.equal(lab.route, 'card');
    assert.equal(lab.terminal.active, false);
    assert.equal(lab.keycardTaken, true);
    assert.equal(lab.exitOpen, true);
  }
});

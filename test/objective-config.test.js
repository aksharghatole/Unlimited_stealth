import test from 'node:test';
import assert from 'node:assert/strict';
import { Facility, FLOOR_COUNT } from '../js/facility.js';
import { SECTORS, sectorSpec } from '../js/objectives.js';

test('shared sector objective definitions cannot be mutated between generated runs', () => {
  assert.equal(Object.isFrozen(SECTORS), true);
  assert.equal(SECTORS.length, FLOOR_COUNT);

  for (let floor = 1; floor <= FLOOR_COUNT; floor++) {
    const spec = sectorSpec(floor);
    assert.equal(Object.isFrozen(spec), true, `sector ${floor} definition must be immutable`);
    assert.throws(() => { spec.relays = 99; }, TypeError);
    assert.throws(() => { spec.bypass = !spec.bypass; }, TypeError);

    const first = new Facility(42, floor);
    const second = new Facility(42, floor);
    assert.equal(first.spec, second.spec);
    assert.equal(first.relays.length, spec.relays);
    assert.equal(Boolean(first.bypass), spec.bypass);
    assert.equal(second.relays.length, spec.relays);
    assert.equal(Boolean(second.bypass), spec.bypass);
  }

  assert.throws(() => { SECTORS.push({ name: 'Injected', relays: 99, bypass: true }); }, TypeError);
  assert.equal(SECTORS.length, FLOOR_COUNT);
});

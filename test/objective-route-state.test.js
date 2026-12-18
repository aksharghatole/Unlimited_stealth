import test from 'node:test';
import assert from 'node:assert/strict';
import { Facility } from '../js/facility.js';
import { clearSight } from '../js/security.js';

const center = (lab, p) => ({x:(p.x+.5)*lab.tileSize,y:(p.y+.5)*lab.tileSize});

test('card-first authorization preserves route when maintenance gate opens later', () => {
  for (let seed=0; seed<500; seed++) for (const floor of [3,5]) {
    const lab = new Facility(seed,floor);
    for (const relay of lab.relays) assert.equal(lab.interact(center(lab,relay)).ok,true);
    assert.equal(lab.collect(center(lab,lab.card)),true);
    assert.equal(lab.route,'card');
    assert.equal(lab.isWall(lab.bypass.gate.x,lab.bypass.gate.y),true);
    const result = lab.interact(center(lab,lab.bypass));
    assert.equal(result.ok,true);
    assert.equal(result.noisy,true);
    assert.equal(lab.route,'card');
    assert.equal(lab.isWall(lab.bypass.gate.x,lab.bypass.gate.y),false);
    assert.equal(lab.reachedExit(center(lab,lab.exit)),true);
    assert.equal(lab.collect(center(lab,lab.card)),false);
    assert.equal(lab.interact(center(lab,lab.bypass)),null);
    const fresh = new Facility(seed,floor);
    assert.equal(fresh.route,null);
    assert.equal(fresh.exitOpen,false);
    assert.equal(fresh.bypass.active,false);
    assert.ok(fresh.relays.every(r=>!r.active));
  }
});

test('maintenance gate collision and sight agree before and after authorization', () => {
  for (let seed=0; seed<500; seed++) for (const floor of [3,5]) {
    const lab = new Facility(seed,floor);
    const g=lab.bypass.gate;
    const horizontal=g.x%6===0;
    const a=center(lab,{x:g.x-(horizontal?1:0),y:g.y-(horizontal?0:1)});
    const b=center(lab,{x:g.x+(horizontal?1:0),y:g.y+(horizontal?0:1)});
    assert.equal(lab.isWall(g.x,g.y),true);
    assert.equal(clearSight(lab,a,b),false);
    for (const relay of lab.relays) assert.equal(lab.interact(center(lab,relay)).ok,true);
    assert.equal(lab.interact(center(lab,lab.bypass)).ok,true);
    assert.equal(lab.isWall(g.x,g.y),false);
    assert.equal(clearSight(lab,a,b),true);
    assert.equal(lab.route,'bypass');
    assert.equal(lab.collect(center(lab,lab.card)),false);
  }
});

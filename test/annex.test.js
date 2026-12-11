import test from 'node:test';
import assert from 'node:assert/strict';
import {Facility} from '../js/facility.js';
import {useAnnex} from '../js/annex.js';
import {Inventory} from '../js/inventory.js';
const key=p=>p.x+','+p.y;
test('annex is sealed until local interaction, then reachable without opening elevator',()=>{
 let count=0;
 for(let seed=0;seed<100;seed++)for(let floor=1;floor<=5;floor++){
  const f=new Facility(seed,floor),a=f.annex;
  assert.deepEqual(a,new Facility(seed,floor).annex);
  if(!a)continue;
  count++;assert.ok(floor>=3);
  assert.ok(f.reachable().has(key(a.approach)));
  assert.ok(!f.reachable().has(key(a.supply)));
  assert.equal(useAnnex(f,{x:-100,y:-100}),null);
  assert.ok(useAnnex(f,{x:(a.approach.x+.5)*40,y:(a.approach.y+.5)*40}).ok);
  assert.ok(f.reachable().has(key(a.supply)));
  assert.equal(f.exitOpen,false);
  assert.ok(f.validateObjectives());
  assert.equal(useAnnex(f,{x:(a.approach.x+.5)*40,y:(a.approach.y+.5)*40}),null);
  const inv=new Inventory();assert.ok(inv.collectCell(a.supply));assert.equal(inv.collectCell(a.supply),false);
  for(let x=0;x<f.width;x++)assert.ok(f.isWall(x,f.height-1));
 }
 assert.ok(count>200);
});

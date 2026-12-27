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

test('optional annex evidence is locally readable once without consuming progression resources across seeds', async()=>{
 let count=0;
 const {annexEncounter}=await import('../js/annex.js');
 for(let seed=0;seed<500;seed++)for(let floor=1;floor<=5;floor++){
  const lab=new Facility(seed,floor),annex=lab.annex;
  if(!annex)continue;
  count++;
  const approach={x:(annex.approach.x+.5)*lab.tileSize,y:(annex.approach.y+.5)*lab.tileSize};
  const reader={x:(annex.supply.x+.5)*lab.tileSize,y:(annex.supply.y+1.5)*lab.tileSize};
  const inventory=new Inventory(),charges=inventory.charges;
  assert.equal(inventory.records.size,0);
  assert.equal(lab.exitOpen,false);
  assert.equal(useAnnex(lab,approach)?.ok,true);
  assert.equal(lab.exitOpen,false);
  assert.equal(lab.route,null);
  const note=annexEncounter(lab,reader);
  assert.ok(note?.ok,'annex note should be readable for seed '+seed+' floor '+floor);
  assert.equal(note.note.id,'A'+floor);
  assert.equal(inventory.rememberNote(note.note),true);
  assert.equal(annexEncounter(lab,reader),null,'note must not be emitted twice');
  assert.equal(inventory.rememberNote(note.note),false,'inventory must not duplicate recovered notes');
  assert.equal(inventory.notes.size,1);
  assert.equal(inventory.records.size,0);
  assert.equal(inventory.charges,charges);
  assert.equal(lab.exitOpen,false);
  assert.equal(lab.route,null);
  assert.ok(lab.validateObjectives());
 }
 assert.ok(count>500);
});

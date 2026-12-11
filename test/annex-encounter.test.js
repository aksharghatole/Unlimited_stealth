import test from 'node:test';
import assert from 'node:assert/strict';
import {Facility} from '../js/facility.js';
import {useAnnex,annexEncounter} from '../js/annex.js';
import {Inventory} from '../js/inventory.js';
const center=p=>({x:(p.x+.5)*40,y:(p.y+.5)*40});
test('annex encounters require opening and proximity and persist once per sector',()=>{
 const inv=new Inventory();
 for(let floor=3;floor<=5;floor++){
  const f=new Facility(42,floor),a=f.annex;
  assert.ok(a);
  const p=center({x:a.supply.x,y:a.supply.y+1});
  assert.equal(annexEncounter(f,p),null);
  assert.ok(useAnnex(f,center(a.approach)).ok);
  assert.equal(annexEncounter(f,center(f.spawn)),null);
  assert.ok(f.reachable().has(a.supply.x+','+(a.supply.y+1)));
  const result=annexEncounter(f,p);
  assert.ok(inv.rememberNote(result.note));
  assert.equal(annexEncounter(f,p),null);
 }
 assert.equal(inv.notes.size,3);assert.equal(inv.records.size,0);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {Facility} from '../js/facility.js';
import {Inventory} from '../js/inventory.js';
import {useSecret} from '../js/secrets.js';
test('hidden logs persist in run journal without altering archive ending',()=>{
 const inv=new Inventory(),ending=inv.ending();
 for(let floor=3;floor<=5;floor++){
  let f;
  for(let seed=0;seed<100;seed++){f=new Facility(seed,floor);if(f.secret)break;}
  assert.ok(f.secret);
  const p={x:(f.secret.approach.x+.5)*40,y:(f.secret.approach.y+.5)*40};
  assert.equal(useSecret(f,p).note,undefined);
  const result=useSecret(f,p);
  assert.ok(inv.rememberNote(result.note));
  assert.equal(inv.rememberNote(result.note),false);
  assert.equal(useSecret(f,p),null);
 }
 assert.equal(inv.notes.size,3);
 assert.equal(inv.records.size,0);
 assert.equal(inv.ending(),ending);
 assert.equal(inv.rememberNote(null),false);
});

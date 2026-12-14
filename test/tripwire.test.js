import test from 'node:test';
import assert from 'node:assert/strict';
import {Facility} from '../js/facility.js';
import {stepTripwire} from '../js/tripwire.js';
test('tripwires are deterministic and avoid required objectives and debris',()=>{
 let count=0;
 for(let seed=0;seed<100;seed++)for(let floor=1;floor<=5;floor++){
 const f=new Facility(seed,floor);
 assert.deepEqual(f.tripwires,new Facility(seed,floor).tripwires);
 for(const p of f.tripwires){
 count++;assert.ok(floor>=4);assert.ok(f.reachable().has(p.x+','+p.y));
 assert.ok(![f.spawn,f.card,f.exit,...f.relays,...f.items,...f.debris].some(q=>q.x===p.x&&q.y===p.y));
 }
 }
 assert.ok(count>100);
});
test('crouching is safe, standing triggers once and leaving rearms',()=>{
 const lab={tileSize:40,tripwires:[{x:1,y:1}]},p={x:60,y:60,crouching:true};
 assert.equal(stepTripwire(lab,p),null);
 p.crouching=false;assert.deepEqual(stepTripwire(lab,p),{x:60,y:60});
 assert.equal(stepTripwire(lab,p),null);
 stepTripwire(lab,{...p,x:20});assert.ok(stepTripwire(lab,p));
});

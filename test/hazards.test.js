import test from 'node:test';
import assert from 'node:assert/strict';
import {Facility} from '../js/facility.js';
import {stepDebris} from '../js/hazards.js';
test('debris is deterministic, reachable and avoids objectives',()=>{
 for(let seed=0;seed<100;seed++)for(let floor=1;floor<=5;floor++){
 const f=new Facility(seed,floor);
 assert.deepEqual(f.debris,new Facility(seed,floor).debris);
 for(const p of f.debris){
 assert.ok(floor>=3);assert.ok(f.reachable().has(p.x+','+p.y));
 assert.ok(![f.spawn,f.card,f.exit,...f.relays,...f.items].some(q=>q.x===p.x&&q.y===p.y));
 }
 }
});
test('debris makes noise on entry only, crouching is silent',()=>{
 const lab={tileSize:40,debris:[{x:1,y:1}]},p={x:60,y:60,moving:true,crouching:false};
 assert.deepEqual(stepDebris(lab,p),{x:60,y:60});
 assert.equal(stepDebris(lab,p),null);
 stepDebris(lab,{...p,x:20});
 assert.equal(stepDebris(lab,{...p,crouching:true}),null);
 stepDebris(lab,{...p,x:20});
 assert.ok(stepDebris(lab,p));
});

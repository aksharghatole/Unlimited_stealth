import test from 'node:test';
import assert from 'node:assert/strict';
import {Facility} from '../js/facility.js';
import {useDuct} from '../js/duct.js';
test('ducts link existing reachable hideouts deterministically',()=>{
 let count=0;
 for(let seed=0;seed<100;seed++)for(let floor=1;floor<=5;floor++){
 const f=new Facility(seed,floor);
 assert.deepEqual(f.duct,new Facility(seed,floor).duct);
 if(!f.duct)continue;
 count++;assert.ok(floor>=3);
 for(const p of [f.duct.a,f.duct.b]){
 assert.ok(f.hideouts.some(q=>q.x===p.x&&q.y===p.y));
 assert.ok(f.reachable().has(p.x+','+p.y));
 }
 }
 assert.ok(count>100);
});
test('duct requires crouch and proximity, is reversible and leaves exit locked',()=>{
 const lab={tileSize:40,duct:{a:{x:1,y:1},b:{x:8,y:1}},exitOpen:false};
 const p={x:60,y:60,crouching:false};
 assert.equal(useDuct(lab,p),null);
 p.crouching=true;p.x=20;assert.equal(useDuct(lab,p),null);
 p.x=60;assert.ok(useDuct(lab,p).ok);assert.equal(p.x,340);
 assert.ok(useDuct(lab,p).ok);assert.equal(p.x,60);assert.equal(lab.exitOpen,false);
});

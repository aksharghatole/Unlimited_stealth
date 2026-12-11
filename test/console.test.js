import test from 'node:test';
import assert from 'node:assert/strict';
import {Facility} from '../js/facility.js';
import {SecurityCamera} from '../js/security.js';
import {useConsole,OVERRIDE_DURATION} from '../js/console.js';
test('override is reachable and deterministic in 500 sectors',()=>{
 for(let seed=0;seed<100;seed++)for(let floor=1;floor<=5;floor++){
  const f=new Facility(seed,floor);
  assert.deepEqual(f.console,new Facility(seed,floor).console);
  if(floor===1){assert.equal(f.console,null);continue;}
  assert.ok(f.console);
  assert.ok(f.reachable().has(f.console.x+','+f.console.y));
  assert.ok(!f.isWall(f.console.x,f.console.y));
  assert.ok(![f.card,f.spawn,...f.items,...f.relays,...f.cover].some(p=>p.x===f.console.x&&p.y===f.console.y));
 }
});
test('override requires proximity, preserves charge if offline, and works once',()=>{
 const f=new Facility(42,3),p={x:(f.console.x+.5)*40,y:(f.console.y+.5)*40};
 const cameras=f.cameras.map(s=>new SecurityCamera(s,f));
 assert.equal(useConsole(f,{x:-100,y:-100},cameras),null);
 cameras.forEach(c=>c.disable(2));
 assert.equal(useConsole(f,p,cameras).ok,false);
 assert.equal(f.console.used,false);
 cameras[0].disabledFor=0;
 const result=useConsole(f,p,cameras);
 assert.equal(result.ok,true);assert.equal(result.noisy,true);
 assert.ok(cameras.every(c=>c.disabledFor===OVERRIDE_DURATION));
 assert.equal(useConsole(f,p,cameras).ok,false);
});

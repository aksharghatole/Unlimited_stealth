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

test('security override expires and cameras resume detection without resetting the spent console',()=>{
 for(let seed=0;seed<100;seed++)for(const floor of [2,3,4,5]){
  const f=new Facility(seed,floor);
  const cameras=f.cameras.map(spec=>new SecurityCamera(spec,f));
  assert.ok(cameras.length>0);
  const terminal={x:(f.console.x+.5)*f.tileSize,y:(f.console.y+.5)*f.tileSize};
  const result=useConsole(f,terminal,cameras);
  assert.equal(result?.ok,true,`override seed=${seed} floor=${floor}`);
  assert.equal(result.noisy,true);
  for(const camera of cameras){
   assert.equal(camera.disabledFor,OVERRIDE_DURATION);
   // Keep the simulated player inside the camera's tile so generated cover
   // cannot accidentally turn this timer test into a line-of-sight test.
   const target={x:camera.x,y:camera.y+10,crouching:false};
   assert.equal(camera.tick(2,target,f),false,'disabled camera must not detect during override');
   assert.equal(camera.disabledFor,OVERRIDE_DURATION-2);
   assert.equal(camera.tick(OVERRIDE_DURATION-2,target,f),false,'override should expire without an alert on the expiry tick');
   assert.equal(camera.disabledFor,0);
   assert.equal(camera.tick(2,target,f),true,'camera must resume detection after the override expires');
  }
  assert.equal(useConsole(f,terminal,cameras).ok,false,'spent console cannot be reused after expiry');
  assert.equal(f.console.used,true);
 }
});

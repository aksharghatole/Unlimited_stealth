import test from 'node:test';
import assert from 'node:assert/strict';
import {Facility} from '../js/facility.js';
import {useSecret,SECRET_NOTES} from '../js/secrets.js';
test('optional recesses are reachable, deterministic and preserve sealed boundaries',()=>{
 let count=0;
 for(let seed=0;seed<100;seed++)for(let floor=1;floor<=5;floor++){
  const f=new Facility(seed,floor),s=f.secret;
  assert.deepEqual(s,new Facility(seed,floor).secret);
  if(!s)continue;
  count++;assert.ok(floor>=3);
  assert.ok(f.reachable().has(s.approach.x+','+s.approach.y));
  assert.ok(f.isWall(s.x,s.y));
  const p={x:(s.approach.x+.5)*40,y:(s.approach.y+.5)*40};
  assert.equal(useSecret(f,{x:-100,y:-100}),null);
  assert.equal(useSecret(f,p).ok,true);
  assert.equal(useSecret(f,p).message,SECRET_NOTES[floor]);
  assert.equal(useSecret(f,p),null);
  assert.ok(f.isWall(s.x,s.y));assert.ok(f.validateObjectives());
 }
 assert.ok(count>100);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { Guard,guardRole,hearsSprint,sees,GUARD_PROFILES } from '../js/security.js';
import { Facility } from '../js/facility.js';
import { Player } from '../js/player.js';
const center=p=>({x:(p.x+.5)*40,y:(p.y+.5)*40});
const arena=()=>({tileSize:40,map:Array.from({length:8},(_,y)=>Array.from({length:9},(_,x)=>x===0||y===0||x===8||y===7?1:0)),isWall(x,y){return this.map[y]?.[x]!==0;},isOpaque(x,y){return this.isWall(x,y);}});
const path=[{x:1,y:1},{x:2,y:1}];
test('scout sees farther and wider, but is slower than standard patrol',()=>{
 const lab=arena(),p=new Guard(path,3),s=new Guard(path,3,'scout');
 const target={x:p.x+230,y:p.y+20};
 assert.equal(sees(p,target,lab,p.profile.range,p.profile.angle),false);
 assert.equal(sees(s,target,lab,s.profile.range,s.profile.angle),true);
 assert.ok(s.speed<p.speed);assert.ok(s.profile.angle>p.profile.angle);
 assert.ok(s.profile.suspicion<p.profile.suspicion);
});
test('tracker investigates sprint movement, not walking or noise beyond sealed walls',()=>{
 const lab=arena(),g=new Guard(path,3,'tracker');
 const p={...center({x:1,y:3}),moving:true,sprinting:true,crouching:false};
 assert.equal(hearsSprint(g,p,lab),true);
 assert.equal(hearsSprint(g,{...p,sprinting:false},lab),false);
 assert.equal(hearsSprint(g,{...p,crouching:true},lab),false);
 assert.equal(hearsSprint(new Guard(path,3),p,lab),false);
 for(let x=1;x<8;x++)lab.map[2][x]=1;
 assert.equal(hearsSprint(g,p,lab),false);
 lab.map[2][1]=0;
 g.tick(.05,p,lab);assert.equal(g.state,'SEARCH');
 assert.deepEqual(g.goal,{x:1,y:3});
});
test('tracker retains pursuit longer and follows collision-safe paths',()=>{
 const lab=arena(),g=new Guard(path,3,'tracker');
 const p={...center({x:3,y:1}),moving:false};
 for(let i=0;i<22;i++)g.tick(.05,p,lab);
 assert.equal(g.state,'CHASE');assert.equal(g.memory,4);
 const distant={...center({x:7,y:6}),crouching:true};
 for(let i=0;i<55;i++){g.tick(.05,distant,lab);assert.equal(lab.isWall(Math.floor(g.x/40),Math.floor(g.y/40)),false);}
 assert.equal(g.state,'CHASE');
});
test('sprint state requires actual motion and clears on crouch or blocked movement',()=>{
 const lab=arena(),p=new Player(60,60);p.canMove=true;
 p.update(.05,{d:true,shift:true},lab);assert.equal(p.sprinting,true);
 p.update(.05,{d:true,shift:true,c:true},lab);assert.equal(p.sprinting,false);
 p.x=50;p.y=60;p.update(.05,{a:true,shift:true},lab);assert.equal(p.sprinting,false);
 p.canMove=false;p.update(.05,{d:true,shift:true},lab);assert.equal(p.sprinting,false);
});
test('seeded sector rosters preserve counts and onboard special roles gradually',()=>{
 for(let seed=0;seed<30;seed++)for(let floor=1;floor<=5;floor++){
  const lab=new Facility(seed,floor);
  const roles=lab.patrols.map((_,i)=>guardRole(floor,i));
  assert.equal(roles.length,floor+1);
  assert.equal(roles.includes('scout'),floor>=2);
  assert.equal(roles.includes('tracker'),floor>=3);
  assert.ok(roles.every(r=>Object.hasOwn(GUARD_PROFILES,r)));
 }
});

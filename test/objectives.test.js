import test from 'node:test';
import assert from 'node:assert/strict';
import { Facility,FLOOR_COUNT } from '../js/facility.js';
import { clearSight,findRoute,sees,lureNearest } from '../js/security.js';
import { Inventory } from '../js/inventory.js';
import { Player } from '../js/player.js';
import { Guard } from '../js/security.js';
import { useConsole } from '../js/console.js';
import { useSecret } from '../js/secrets.js';
import { useAnnex } from '../js/annex.js';
const center=p=>({x:(p.x+.5)*40,y:(p.y+.5)*40});
const key=p=>p.x+','+p.y;
test('500 seeded sectors validate and complete using the quiet route without resources',()=>{
 for(let seed=0;seed<500;seed++)for(let floor=1;floor<=FLOOR_COUNT;floor++){
  const f=new Facility(seed,floor),fresh=new Facility(seed,floor),inv=new Inventory();
  assert.ok(f.validateObjectives());
  const closed=f.reachable();
  for(const target of [...f.relays,f.card,...(f.bypass?[f.bypass]:[])])assert.ok(f.canReachInteraction(target,closed),`seed ${seed}, floor ${floor}: interaction ${target.x},${target.y}`);
  assert.deepEqual(f.map,fresh.map);
  assert.equal(f.collect(center(f.spawn)),false);
  if(f.relays.length){
   assert.equal(f.interact(center(f.card)).ok,false);
   if(f.bypass)assert.equal(f.interact(center(f.bypass)).ok,false);
   assert.equal(f.exitOpen,false);
  }
  for(const r of f.relays){assert.ok(f.interact(center(r)).ok);assert.equal(f.exitOpen,false);}
  assert.ok(f.interact(center(f.card)).ok);assert.equal(f.route,'card');
  assert.ok(f.reachedExit(center(f.exit)));assert.equal(inv.charges,1);
  if(f.bypass)assert.ok(f.isWall(f.bypass.gate.x,f.bypass.gate.y));
  for(const i of f.items)assert.ok(f.reachable().has(key(i)));
  assert.equal(fresh.exitOpen,false);assert.ok(fresh.relays.every(r=>!r.active));
 }
});
test('both bypass sectors open a real shortcut, without spending a jammer cell',()=>{
 for(let seed=0;seed<500;seed++)for(const floor of [3,5]){
  const f=new Facility(seed,floor),g=f.bypass.gate,inv=new Inventory();
  const horizontal=f.isWall(g.x,g.y-1)&&f.isWall(g.x,g.y+1);
  const a=horizontal?{x:g.x-1,y:g.y}:{x:g.x,y:g.y-1};
  const b=horizontal?{x:g.x+1,y:g.y}:{x:g.x,y:g.y+1};
  const p=new Player(center(g).x,center(g).y);
  assert.ok(p._collides(p.x,p.y,f),`closed bypass must collide at seed ${seed}/${floor}`);
  assert.equal(clearSight(f,center(a),center(b)),false,`closed bypass must block sight at seed ${seed}/${floor}`);
  const before=findRoute(f,a,b).length;assert.ok(before>3);
  for(const r of f.relays)assert.ok(f.interact(center(r)).ok);
  const result=f.interact(center(f.bypass));assert.ok(result.ok&&result.noisy);
  assert.equal(f.route,'bypass');assert.equal(f.keycardTaken,false);assert.equal(inv.charges,1);
  assert.equal(p._collides(p.x,p.y,f),false);
  assert.ok(clearSight(f,center(a),center(b)),`opened bypass must restore sight at seed ${seed}/${floor}`);
  assert.equal(findRoute(f,a,b).length,3);assert.ok(f.reachedExit(center(f.exit)));
 }
});
test('research grid requires both feeds, no remote interaction, and no duplicate unlock',()=>{
 const f=new Facility(40,4);
 assert.equal(f.relays.length,2);assert.equal(f.interact(center(f.spawn)),null);
 assert.ok(f.interact(center(f.relays[0])).ok);assert.equal(f.collect(center(f.card)),false);
 assert.ok(f.interact(center(f.relays[1])).ok);assert.ok(f.collect(center(f.card)));
 assert.equal(f.collect(center(f.card)),false);
});
test('route hint explains that the maintenance bypass is noisy',()=>{
 const f=new Facility(42,3);
 assert.match(f.hint,/access card \(quiet\)/i);
 assert.match(f.hint,/maintenance bypass \(noisy\)/i);
});
test('500 seeded maintenance bypasses are validated as genuine shorter routes',()=>{
 for(let seed=0;seed<500;seed++)for(const floor of [3,5]){
  const f=new Facility(seed,floor),g=f.bypass.gate;
  const horizontal=!f.isWall(g.x-1,g.y)&&!f.isWall(g.x+1,g.y);
  const a=horizontal?{x:g.x-1,y:g.y}:{x:g.x,y:g.y-1};
  const b=horizontal?{x:g.x+1,y:g.y}:{x:g.x,y:g.y+1};
  assert.ok(f.validateObjectives(),`seed ${seed}, floor ${floor}`);
  assert.ok(f.routeDistance(a,b)>2,`closed gate must require a detour: ${seed}/${floor}`);
  assert.equal(f.routeDistance(a,b,{bypass:true}),2,`open gate must connect adjacent rooms: ${seed}/${floor}`);
 }
});
test('500 seeded sectors start fresh after completed objective routes',()=>{
 for(let seed=0;seed<500;seed++)for(let floor=1;floor<=FLOOR_COUNT;floor++){
  const completed=new Facility(seed,floor);
  for(const relay of completed.relays)assert.ok(completed.interact(center(relay)).ok);
  if(completed.bypass){
   const result=completed.interact(center(completed.bypass));
   assert.ok(result.ok&&result.noisy,'bypass completion seed='+seed+' floor='+floor);
   assert.equal(completed.route,'bypass');
  }else{
   assert.ok(completed.interact(center(completed.card)).ok);
   assert.equal(completed.route,'card');
  }
  assert.equal(completed.exitOpen,true);
  assert.equal(completed.relays.every(r=>r.active),true);
  const restarted=new Facility(seed,floor);
  assert.equal(restarted.exitOpen,false,'exit reset seed='+seed+' floor='+floor);
  assert.equal(restarted.keycardTaken,false,'card reset seed='+seed+' floor='+floor);
  assert.equal(restarted.route,null,'route reset seed='+seed+' floor='+floor);
  assert.equal(restarted.relays.every(r=>!r.active),true,'relay reset seed='+seed+' floor='+floor);
  if(restarted.bypass)assert.equal(restarted.bypass.active,false,'bypass reset seed='+seed+' floor='+floor);
  assert.deepEqual(restarted.map,new Facility(seed,floor).map);
 }
});
test('guards and cameras respect closed and opened maintenance-gate visibility across 500 seeds',()=>{
 for(let seed=0;seed<500;seed++)for(const floor of [3,5]){
  const f=new Facility(seed,floor),gate=f.bypass.gate;
  const horizontal=f.isWall(gate.x,gate.y-1)&&f.isWall(gate.x,gate.y+1);
  const a=horizontal?{x:gate.x-1,y:gate.y}:{x:gate.x,y:gate.y-1};
  const b=horizontal?{x:gate.x+1,y:gate.y}:{x:gate.x,y:gate.y+1};
  const origin=center(a),target=center(b);
  const heading=Math.atan2(target.y-origin.y,target.x-origin.x);
  const guard={...origin,heading,crouching:false};
  const camera={...origin,heading,crouching:false};
  assert.equal(sees(guard,target,f,220,.6),false,`guard sees through closed gate: ${seed}/${floor}`);
  assert.equal(sees(camera,target,f,190,.45),false,`camera sees through closed gate: ${seed}/${floor}`);
  for(const relay of f.relays)assert.ok(f.interact(center(relay)).ok);
  assert.ok(f.interact(center(f.bypass)).ok);
  assert.equal(sees(guard,target,f,220,.6),true,`guard cannot see through opened gate: ${seed}/${floor}`);
  assert.equal(sees(camera,target,f,190,.45),true,`camera cannot see through opened gate: ${seed}/${floor}`);
 }
});

test('guard pathfinding cannot cross a sealed bypass and uses it once opened across 500 seeds',()=>{
 for(let seed=0;seed<500;seed++)for(const floor of [3,5]){
  const f=new Facility(seed,floor),gate=f.bypass.gate;
  const horizontal=f.isWall(gate.x,gate.y-1)&&f.isWall(gate.x,gate.y+1);
  const a=horizontal?{x:gate.x-1,y:gate.y}:{x:gate.x,y:gate.y-1};
  const b=horizontal?{x:gate.x+1,y:gate.y}:{x:gate.x,y:gate.y+1};
  const sealed=findRoute(f,a,b);
  assert.ok(sealed.length>3,`sealed route should detour: ${seed}/${floor}`);
  assert.ok(!sealed.some(p=>p.x===gate.x&&p.y===gate.y),`guard route crossed sealed gate: ${seed}/${floor}`);
  for(const relay of f.relays)assert.ok(f.interact(center(relay)).ok);
  assert.ok(f.interact(center(f.bypass)).ok);
  const opened=findRoute(f,a,b);
  assert.equal(opened.length,3,`guard should use opened shortcut: ${seed}/${floor}`);
  assert.ok(opened.some(p=>p.x===gate.x&&p.y===gate.y),`guard route omitted open gate: ${seed}/${floor}`);
 }
});

test('guard movement selects an opened maintenance gate as its next waypoint across 500 seeds',()=>{
 for(let seed=0;seed<500;seed++)for(const floor of [3,5]){
  const f=new Facility(seed,floor),gate=f.bypass.gate;
  const horizontal=f.isWall(gate.x,gate.y-1)&&f.isWall(gate.x,gate.y+1);
  const a=horizontal?{x:gate.x-1,y:gate.y}:{x:gate.x,y:gate.y-1};
  const b=horizontal?{x:gate.x+1,y:gate.y}:{x:gate.x,y:gate.y+1};
  for(const relay of f.relays)assert.ok(f.interact(center(relay)).ok);
  assert.ok(f.interact(center(f.bypass)).ok);
  const guard=new Guard([a,b],floor);
  guard.goal=b;
  guard.moveToGoal(0,f,guard.speed);
  assert.deepEqual(
   {x:Math.floor(guard.waypoint.x/40),y:Math.floor(guard.waypoint.y/40)},
   gate,
   `guard next waypoint should be the open gate: ${seed}/${floor}`
  );
 }
});


test('noisy bypass alerts the nearest reachable guard across 500 seeds',()=>{
 for(let seed=0;seed<500;seed++)for(const floor of [3,5]){
  const f=new Facility(seed,floor),gate=f.bypass.gate;
  for(const relay of f.relays)assert.ok(f.interact(center(relay)).ok);
  const result=f.interact(center(f.bypass));
  assert.ok(result.ok&&result.noisy,`bypass must announce noise: ${seed}/${floor}`);
  const horizontal=f.isWall(gate.x,gate.y-1)&&f.isWall(gate.x,gate.y+1);
  const nearTile=horizontal?{x:gate.x-1,y:gate.y}:{x:gate.x,y:gate.y-1};
  const makeGuard=tile=>({
   x:(tile.x+.5)*f.tileSize,y:(tile.y+.5)*f.tileSize,state:'PATROL',goal:null,
   investigate(point,lab){this.state='SEARCH';this.goal={x:Math.floor(point.x/lab.tileSize),y:Math.floor(point.y/lab.tileSize)};}
  });
  const guards=[makeGuard(nearTile),makeGuard(f.spawn)];
  const distances=guards.map(g=>Math.hypot(g.x-center(f.bypass).x,g.y-center(f.bypass).y));
  const nearest=distances[0]<=distances[1]?0:1;
  assert.equal(lureNearest(guards,center(f.bypass),f,Infinity),true,`noise should reach a guard: ${seed}/${floor}`);
  assert.equal(guards[nearest].state,'SEARCH',`nearest guard should investigate: ${seed}/${floor}`);
  assert.equal(guards.filter(g=>g.state==='SEARCH').length,1,`one guard should respond to one noise event: ${seed}/${floor}`);
 }
});


test('objective discovery hides completed and competing routes across seeded sectors',()=>{
 for(let seed=0;seed<500;seed++) for(const floor of [3,5]){
  const cardRun=new Facility(seed,floor);
  assert.deepEqual(cardRun.objectiveTargets().map(t=>t.type).sort(),['bypass','card',...cardRun.relays.map(()=> 'relay')].sort());
  for(const relay of cardRun.relays) assert.equal(cardRun.interact(center(relay))?.ok,true);
  assert.deepEqual(cardRun.objectiveTargets().map(t=>t.type).sort(),['bypass','card'].sort());
  assert.equal(cardRun.collect(center(cardRun.card)),true);
  assert.deepEqual(cardRun.objectiveTargets(),[],'card authorization must clear all remaining exit prompts');

  const bypassRun=new Facility(seed,floor);
  for(const relay of bypassRun.relays) assert.equal(bypassRun.interact(center(relay))?.ok,true);
  assert.deepEqual(bypassRun.objectiveTargets().map(t=>t.type).sort(),['bypass','card'].sort());
  assert.equal(bypassRun.interact(center(bypassRun.bypass))?.ok,true);
  assert.deepEqual(bypassRun.objectiveTargets(),[],'bypass activation must clear all remaining exit prompts');
 }
});


test('a new run resets every stateful objective, optional interaction and pickup',()=>{
 let seed=0,completed;
 for(;seed<1000;seed++){
  completed=new Facility(seed,5);
  if(completed.console&&completed.secret&&completed.annex)break;
 }
 assert.ok(seed<1000,'seed should include all optional stateful interactions');
 const inventory=new Inventory();
 for(const relay of completed.relays)assert.equal(completed.interact(center(relay))?.ok,true);
 assert.equal(completed.interact(center(completed.bypass))?.ok,true);
 assert.equal(completed.route,'bypass');
 assert.equal(completed.exitOpen,true);

 const camera={disabledFor:0,disable(seconds){this.disabledFor=Math.max(this.disabledFor,seconds);}};
 assert.equal(useConsole(completed,center(completed.console),[camera])?.ok,true);
 assert.equal(completed.console.used,true);
 assert.ok(camera.disabledFor>0);

 assert.equal(useSecret(completed,center(completed.secret.approach))?.ok,true);
 assert.equal(useSecret(completed,center(completed.secret.approach))?.ok,true);
 assert.equal(completed.secret.opened,true);
 assert.equal(completed.secret.read,true);

 assert.equal(useAnnex(completed,center(completed.annex.approach))?.ok,true);
 assert.equal(completed.annex.opened,true);
 assert.equal(completed.annex.supply.collected,false);
 const archive=completed.items.find(item=>item.type==='archive');
 const cell=completed.items.find(item=>item.type==='cell');
 assert.equal(inventory.read(archive),true);
 assert.equal(inventory.collectCell(cell),true);
 assert.equal(archive.collected,true);
 assert.equal(cell.collected,true);

 const restarted=new Facility(seed,5);
 const freshInventory=new Inventory();
 assert.equal(restarted.exitOpen,false);
 assert.equal(restarted.keycardTaken,false);
 assert.equal(restarted.route,null);
 assert.ok(restarted.relays.every(relay=>!relay.active));
 assert.equal(restarted.bypass.active,false);
 assert.equal(restarted.console.used,false);
 assert.equal(restarted.secret.opened,false);
 assert.equal(restarted.secret.read,false);
 assert.equal(restarted.annex.opened,false);
 assert.equal(restarted.annex.supply.collected,false);
 assert.ok(restarted.items.every(item=>!item.collected));
 assert.equal(freshInventory.charges,1);
 assert.equal(freshInventory.records.size,0);
 assert.equal(freshInventory.notes.size,0);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { Facility,FLOOR_COUNT } from '../js/facility.js';
import { clearSight,findRoute } from '../js/security.js';
import { Inventory } from '../js/inventory.js';
import { Player } from '../js/player.js';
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
 for(let seed=0;seed<100;seed++)for(const floor of [3,5]){
  const f=new Facility(seed,floor),g=f.bypass.gate,inv=new Inventory();
  const horizontal=f.isWall(g.x,g.y-1)&&f.isWall(g.x,g.y+1);
  const a=horizontal?{x:g.x-1,y:g.y}:{x:g.x,y:g.y-1};
  const b=horizontal?{x:g.x+1,y:g.y}:{x:g.x,y:g.y+1};
  const p=new Player(center(g).x,center(g).y);
  assert.ok(p._collides(p.x,p.y,f));assert.equal(clearSight(f,center(a),center(b)),false);
  const before=findRoute(f,a,b).length;assert.ok(before>3);
  for(const r of f.relays)assert.ok(f.interact(center(r)).ok);
  const result=f.interact(center(f.bypass));assert.ok(result.ok&&result.noisy);
  assert.equal(f.route,'bypass');assert.equal(f.keycardTaken,false);assert.equal(inv.charges,1);
  assert.equal(p._collides(p.x,p.y,f),false);assert.ok(clearSight(f,center(a),center(b)));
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


test('nearby objective prompts explain relay progress and route tradeoffs',()=>{
 const relayLab=new Facility(42,4);
 const relay=relayLab.relays[0];
 assert.match(relayLab.interactionHint(center(relay)),/Restore power relay \(0\/2 complete\)/);
 relayLab.interact(center(relay));
 assert.match(relayLab.interactionHint(center(relayLab.relays[1])),/Restore power relay \(1\/2 complete\)/);
 relayLab.interact(center(relayLab.relays[1]));
 assert.match(relayLab.interactionHint(center(relayLab.card)),/access card \(quiet route\)/i);
 const bypassLab=new Facility(42,3);
 for(const r of bypassLab.relays)bypassLab.interact(center(r));
 assert.match(bypassLab.interactionHint(center(bypassLab.bypass)),/noisy; alerts security/i);
 assert.match(bypassLab.interactionHint(center(bypassLab.spawn)),/Open maintenance bypass \(noisy; alerts security\)/i);
});

test('objective prompts never advertise an interaction through an opaque wall',()=>{
 const lab=new Facility(42,3);
 const target=lab.card;
 const candidates=[];
 for(let y=0;y<lab.height;y++)for(let x=0;x<lab.width;x++){
  if(lab.isWall(x,y))continue;
  const p=center({x,y});
  if(!lab.canUse(p,target))candidates.push(p);
 }
 assert.ok(candidates.length>0);
 for(const p of candidates){
  const hint=lab.interactionHint(p);
  // Other objectives may legitimately be visible; the blocked card itself
  // must never be advertised as usable through an opaque wall.
  assert.doesNotMatch(hint,/Take amber access card/i);
  if(hint!==lab.hint)assert.ok(lab.objectiveTargets().some(t=>lab.canUse(p,t)));
}
});

test('contextual prompts explain power prerequisites before card and bypass use',()=>{
 const lab=new Facility(42,5);
 const uniquePosition=type=>{
  for(let y=0;y<lab.height;y++)for(let x=0;x<lab.width;x++){
   if(lab.isWall(x,y))continue;
   const p=center({x,y});
   const usable=lab.objectiveTargets().filter(t=>lab.canUse(p,t));
   if(usable.length===1&&usable[0].type===type)return p;
  }
  return null;
 };
 const cardSpot=uniquePosition('card');
 const bypassSpot=uniquePosition('bypass');
 assert.ok(cardSpot,'card has a clear, unambiguous interaction position');
 assert.ok(bypassSpot,'bypass has a clear, unambiguous interaction position');
 assert.match(lab.interactionHint(cardSpot),/restore all power relays first/i);
 assert.match(lab.interactionHint(bypassSpot),/restore all power relays first/i);
 assert.ok(lab.interact(center(lab.relays[0])).ok);
 assert.match(lab.interactionHint(cardSpot),/access card \(quiet route\)/i);
 assert.match(lab.interactionHint(bypassSpot),/noisy; alerts security/i);
});


test('opening a bypass after quiet authorization keeps the chosen route but still reports noise',()=>{
 const lab=new Facility(73,5);
 for(const relay of lab.relays)assert.equal(lab.interact(center(relay)).ok,true);
 assert.equal(lab.interact(center(lab.card)).ok,true);
 assert.equal(lab.route,'card');
 const result=lab.interact(center(lab.bypass));
 assert.equal(result.ok,true);
 assert.equal(result.noisy,true);
 assert.equal(lab.bypass.active,true);
 assert.equal(lab.route,'card');
 assert.equal(lab.exitOpen,true);
 assert.equal(lab.interact(center(lab.bypass)),null,'an opened bypass cannot be triggered twice');
});

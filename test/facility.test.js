import test from 'node:test';
import assert from 'node:assert/strict';
import { useAnnex } from '../js/annex.js';
import { Facility, FLOOR_COUNT } from '../js/facility.js';
import { Scientist } from '../js/scientist.js';
import { Player } from '../js/player.js';

const key = p => p.x+','+p.y;
const center = p => ({x:(p.x+.5)*40,y:(p.y+.5)*40});

test('every generated sector is connected, has a reachable card and unlockable exit', () => {
  for(let seed=0;seed<500;seed++) for(let floor=1;floor<=FLOOR_COUNT;floor++){
    const lab=new Facility(seed,floor);
    const seen=lab.reachable();
    assert.ok(seen.has(key(lab.card)));
    assert.ok(!seen.has(key(lab.exit)));
    const p=new Player(...Object.values(center(lab.spawn)));
    assert.equal(p._collides(p.x,p.y,lab),false);
    assert.equal(lab.collect(p),false);
    assert.equal(lab.reachedExit(center(lab.exit)),false);
    for(const r of lab.relays)assert.ok(lab.interact(center(r)).ok);
    assert.equal(lab.collect(center(lab.card)),true);
    assert.equal(lab.collect(center(lab.card)),false);
    assert.ok(lab.reachable().has(key(lab.exit)));
    assert.equal(lab.reachedExit(center(lab.exit)),true);
    // Optional annex must remain inaccessible until its independent hatch opens.
    if(lab.annex){
      assert.ok(!lab.reachable().has(key(lab.annex.supply)));
      assert.ok(useAnnex(lab,center(lab.annex.approach)).ok);
    }
    const unlocked=lab.reachable();
    for(let y=0;y<lab.height;y++) for(let x=0;x<lab.width;x++)
      if(!lab.isWall(x,y)) assert.ok(unlocked.has(x+','+y));
  }
});

test('seed replay is deterministic and floors increase patrol count',()=>{
  for(let n=1;n<=FLOOR_COUNT;n++){
    const a=new Facility(42,n), b=new Facility(42,n);
    assert.deepEqual(a.map,b.map); assert.deepEqual(a.patrols,b.patrols);
    assert.equal(a.patrols.length,n+1);
  }
  assert.notDeepEqual(new Facility(42,1).map,new Facility(43,1).map);
});

test('patrol paths never cross solid tiles, including the locked elevator',()=>{
  for(let seed=0;seed<20;seed++) for(let floor=1;floor<=FLOOR_COUNT;floor++){
    const lab=new Facility(seed,floor);
    for(const path of lab.patrols){
      const guard=new Scientist(path);
      for(let i=0;i<600;i++){
        guard.update(.05);
        assert.equal(lab.isWall(Math.floor(guard.x/40),Math.floor(guard.y/40)),false);
      }
    }
  }
});

test('powered maintenance bypass opens a reachable alternate exit route across seeds',()=>{
  for(let seed=0;seed<500;seed++) for(const floor of [3,5]){
    const lab=new Facility(seed,floor);
    assert.ok(lab.bypass);
    for(const relay of lab.relays) assert.equal(lab.interact(center(relay)).ok,true);
    const result=lab.interact(center(lab.bypass));
    assert.equal(result?.ok,true,`bypass interaction seed=${seed} floor=${floor}`);
    assert.equal(lab.route,'bypass');
    assert.equal(lab.exitOpen,true);
    assert.ok(lab.reachable().has(key(lab.exit)));
    assert.equal(lab.reachedExit(center(lab.exit)),true);
    assert.equal(lab.bypass.active,true);
    assert.ok(lab.reachable().has(key(lab.bypass.gate)));
  }
});


test('powered bypass rejects early use; unpowered containment allows immediate use',()=>{
  for(let seed=0;seed<500;seed++) for(const floor of [3,5]){
    const lab=new Facility(seed,floor);
    assert.ok(lab.bypass);
    assert.equal(lab.relays.length,floor===5?1:0);
    const result=lab.interact(center(lab.bypass));
    if(floor===3){
      assert.equal(result?.ok,true);
      assert.equal(lab.route,'bypass');
      assert.equal(lab.exitOpen,true);
      continue;
    }
    assert.equal(result?.ok,false,`bypass must require power seed=${seed} floor=${floor}`);
    assert.match(result?.message??'',/restore all power relays/i);
    assert.equal(lab.bypass.active,false);
    assert.equal(lab.route,null);
    assert.equal(lab.exitOpen,false);
    for(const relay of lab.relays)assert.equal(lab.interact(center(relay)).ok,true);
    assert.equal(lab.interact(center(lab.bypass)).ok,true);
    assert.equal(lab.route,'bypass');
    assert.ok(lab.reachedExit(center(lab.exit)));
  }
});
test('required objective prompts include the touchscreen Use control across sectors',()=>{
  for(let floor=1;floor<=FLOOR_COUNT;floor++){
    const lab=new Facility(42,floor);
    assert.match(lab.hint,/E \/ USE/);
    for(const relay of lab.relays){
      assert.equal(lab.interact(center(relay)).ok,true);
      if(!lab.powered)assert.match(lab.hint,/E \/ USE/);
    }
    if(!lab.exitOpen)assert.match(lab.hint,/E \/ USE/);
  }
});

test('optional archive and supply pickups are not prerequisites for either exit route across seeds',()=>{
  const completeWithoutPickups=(lab,route,seed,floor)=>{
    const optionalBefore=lab.items.map(item=>({...item}));
    assert.ok(optionalBefore.some(item=>item.type==='archive'));
    assert.ok(optionalBefore.some(item=>item.type==='cell'));
    assert.ok(optionalBefore.every(item=>item.collected===false));

    for(const relay of lab.relays){
      const result=lab.interact(center(relay));
      assert.equal(result?.ok,true,`relay interaction seed=${seed} floor=${floor}`);
    }
    if(route==='bypass'){
      assert.ok(lab.bypass);
      const result=lab.interact(center(lab.bypass));
      assert.equal(result?.ok,true,`bypass interaction seed=${seed} floor=${floor}`);
    }else{
      assert.equal(lab.collect(center(lab.card)),true,`card interaction seed=${seed} floor=${floor}`);
    }

    assert.equal(lab.route,route);
    assert.equal(lab.exitOpen,true);
    assert.equal(lab.reachedExit(center(lab.exit)),true);
    assert.deepEqual(lab.items,optionalBefore,'completion must not collect or mutate optional pickups');
  };

  for(let seed=0;seed<500;seed++){
    for(let floor=1;floor<=FLOOR_COUNT;floor++){
      completeWithoutPickups(new Facility(seed,floor),'card',seed,floor);
    }
    for(const floor of [3,5]){
      completeWithoutPickups(new Facility(seed,floor),'bypass',seed,floor);
    }
  }
});

test('card authorization fails atomically until every required power relay is restored',()=>{
  for(let seed=0;seed<500;seed++) for(const floor of [2,4,5]){
    const lab=new Facility(seed,floor);
    assert.ok(lab.relays.length>0);
    const before={
      relays:lab.relays.map(relay=>relay.active),
      keycardTaken:lab.keycardTaken,
      route:lab.route,
      exitOpen:lab.exitOpen,
      exitTile:lab.map[lab.exit.y][lab.exit.x]
    };

    const rejected=lab.interact(center(lab.card));
    assert.equal(rejected?.ok,false,`early card authorization seed=${seed} floor=${floor}`);
    assert.match(rejected?.message??'',/restore all power relays/i);
    assert.deepEqual(lab.relays.map(relay=>relay.active),before.relays);
    assert.equal(lab.keycardTaken,before.keycardTaken);
    assert.equal(lab.route,before.route);
    assert.equal(lab.exitOpen,before.exitOpen);
    assert.equal(lab.map[lab.exit.y][lab.exit.x],before.exitTile);

    for(const relay of lab.relays){
      assert.equal(lab.interact(center(relay))?.ok,true);
    }
    assert.equal(lab.powered,true);
    assert.equal(lab.interact(center(lab.card))?.ok,true);
    assert.equal(lab.route,'card');
    assert.equal(lab.exitOpen,true);
    assert.equal(lab.keycardTaken,true);
    assert.ok(lab.reachedExit(center(lab.exit)));
  }
});


test('choosing one exit route permanently closes the competing route across seeded bypass sectors',()=>{
  for(let seed=0;seed<500;seed++) for(const floor of [3,5]){
    const cardRun=new Facility(seed,floor);
    for(const relay of cardRun.relays)assert.equal(cardRun.interact(center(relay))?.ok,true);
    assert.equal(cardRun.interact(center(cardRun.card))?.ok,true);
    assert.equal(cardRun.route,'card');
    assert.equal(cardRun.exitOpen,true);
    assert.equal(cardRun.interact(center(cardRun.bypass)),null,'card route must close bypass interaction');
    assert.equal(cardRun.bypass.active,false);
    assert.equal(cardRun.isWall(cardRun.bypass.gate.x,cardRun.bypass.gate.y),true,'unused bypass gate stays sealed');

    const bypassRun=new Facility(seed,floor);
    for(const relay of bypassRun.relays)assert.equal(bypassRun.interact(center(relay))?.ok,true);
    assert.equal(bypassRun.interact(center(bypassRun.bypass))?.ok,true);
    assert.equal(bypassRun.route,'bypass');
    assert.equal(bypassRun.exitOpen,true);
    assert.equal(bypassRun.interact(center(bypassRun.card)),null,'bypass route must close card authorization');
    assert.equal(bypassRun.keycardTaken,false);
    assert.equal(bypassRun.route,'bypass');
  }
});


test('500 seeded sectors complete every required objective from an unambiguous reachable approach',()=>{
  const approachFor=(lab,target)=>{
    for(const id of lab.reachable()){
      const [x,y]=id.split(',').map(Number);
      if(lab.isWall(x,y))continue;
      const player=center({x,y});
      const selected=lab.objectiveTargets()
        .filter(candidate=>lab.canUse(player,candidate))
        .sort((a,b)=>lab.distanceTo(player,a)-lab.distanceTo(player,b))[0];
      if(selected?.ref===target)return player;
    }
    return null;
  };
  const restoreRelays=lab=>{
    for(const relay of lab.relays){
      const approach=approachFor(lab,relay);
      assert.ok(approach,'each remaining relay needs a reachable, unambiguous approach');
      assert.equal(lab.interact(approach)?.ok,true);
      assert.equal(relay.active,true);
    }
  };

  for(let seed=0;seed<500;seed++)for(let floor=1;floor<=FLOOR_COUNT;floor++){
    const quiet=new Facility(seed,floor);
    restoreRelays(quiet);
    const cardApproach=approachFor(quiet,quiet.card);
    assert.ok(cardApproach,`card approach seed=${seed} floor=${floor}`);
    assert.equal(quiet.interact(cardApproach)?.ok,true);
    assert.equal(quiet.route,'card');
    assert.ok(quiet.reachedExit(center(quiet.exit)));

    if(quiet.bypass){
      const noisy=new Facility(seed,floor);
      restoreRelays(noisy);
      const bypassApproach=approachFor(noisy,noisy.bypass);
      assert.ok(bypassApproach,`bypass approach seed=${seed} floor=${floor}`);
      const result=noisy.interact(bypassApproach);
      assert.equal(result?.ok,true);
      assert.equal(result?.noisy,true);
      assert.equal(noisy.route,'bypass');
      assert.ok(noisy.reachedExit(center(noisy.exit)));
    }
  }
});

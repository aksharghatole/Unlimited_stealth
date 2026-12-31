import test from 'node:test';
import assert from 'node:assert/strict';
import { Facility, FLOOR_COUNT } from '../js/facility.js';

const key = p => p.x+','+p.y;
const center = p => ({x:(p.x+.5)*40,y:(p.y+.5)*40});

function approachPosition(lab,target,reachable){
  for(const id of reachable){
    const [x,y]=id.split(',').map(Number);
    if(lab.isWall(x,y))continue;
    const player=center({x,y});
    if(lab.canUse(player,target))return player;
  }
  return null;
}

function restorePowerFromReachablePositions(lab,seed,floor){
  const reachable=lab.reachable();
  for(const relay of lab.relays){
    const player=approachPosition(lab,relay,reachable);
    assert.ok(player, `relay has no reachable interaction position seed=${seed} floor=${floor}`);
    const result=lab.interact(player);
    assert.equal(result?.ok,true,`relay interaction failed seed=${seed} floor=${floor}`);
    assert.equal(relay.active,true,`wrong nearby interaction selected seed=${seed} floor=${floor}`);
  }
}

test('required objectives can be used from reachable floor positions across 500 seeds',()=>{
  for(let seed=0;seed<500;seed++){
    for(let floor=1;floor<=FLOOR_COUNT;floor++){
      const cardRun=new Facility(seed,floor);
      restorePowerFromReachablePositions(cardRun,seed,floor);
      let reachable=cardRun.reachable();
      const cardPosition=approachPosition(cardRun,cardRun.card,reachable);
      assert.ok(cardPosition,`card has no reachable approach seed=${seed} floor=${floor}`);
      assert.equal(cardRun.interact(cardPosition)?.ok,true);
      assert.equal(cardRun.route,'card');
      assert.equal(cardRun.exitOpen,true);
      assert.ok(cardRun.reachable().has(key(cardRun.exit)));

      if(cardRun.bypass){
        const bypassRun=new Facility(seed,floor);
        restorePowerFromReachablePositions(bypassRun,seed,floor);
        reachable=bypassRun.reachable();
        const bypassPosition=approachPosition(bypassRun,bypassRun.bypass,reachable);
        assert.ok(bypassPosition,`bypass has no reachable approach seed=${seed} floor=${floor}`);
        assert.equal(bypassRun.interact(bypassPosition)?.ok,true);
        assert.equal(bypassRun.route,'bypass');
        assert.equal(bypassRun.exitOpen,true);
        assert.ok(bypassRun.reachable().has(key(bypassRun.exit)));
      }
    }
  }
});

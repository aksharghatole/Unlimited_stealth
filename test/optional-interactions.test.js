import test from 'node:test';
import assert from 'node:assert/strict';
import { Facility, FLOOR_COUNT } from '../js/facility.js';
import { useConsole } from '../js/console.js';
import { useSecret } from '../js/secrets.js';
import { useAnnex } from '../js/annex.js';

const center = p => ({x:(p.x+.5)*40,y:(p.y+.5)*40});

function reachableApproach(lab,target,range) {
  for (const id of lab.reachable()) {
    const [x,y]=id.split(',').map(Number);
    if (lab.isWall(x,y)) continue;
    const player=center({x,y});
    if (lab.canUse(player,target,range)) return player;
  }
  return null;
}

test('500 seeded sectors keep optional security and story interactions reachable and independent',()=>{
  for(let seed=0;seed<500;seed++) for(let floor=2;floor<=FLOOR_COUNT;floor++) {
    const lab=new Facility(seed,floor);
    const initial={route:lab.route,exitOpen:lab.exitOpen,keycardTaken:lab.keycardTaken};

    if(lab.console) {
      const player=reachableApproach(lab,lab.console,45);
      assert.ok(player,`console must have a reachable interaction position: ${seed}/${floor}`);
      const camera={disabledFor:0,disable(seconds){this.disabledFor=Math.max(this.disabledFor,seconds);}};
      const result=useConsole(lab,player,[camera]);
      assert.equal(result?.ok,true,`console must activate: ${seed}/${floor}`);
      assert.equal(lab.console.used,true);
      assert.ok(camera.disabledFor>0);
    }

    if(lab.secret) {
      const player=reachableApproach(lab,lab.secret.approach,24);
      assert.ok(player,`observation log must have a reachable interaction position: ${seed}/${floor}`);
      assert.equal(useSecret(lab,player)?.ok,true,`observation panel must open: ${seed}/${floor}`);
      const read=useSecret(lab,player);
      assert.equal(read?.ok,true,`observation log must be readable: ${seed}/${floor}`);
      assert.ok(read.note?.id);
    }

    if(lab.annex) {
      const player=reachableApproach(lab,lab.annex.approach,24);
      assert.ok(player,`supply annex must have a reachable interaction position: ${seed}/${floor}`);
      assert.equal(useAnnex(lab,player)?.ok,true,`supply annex must open: ${seed}/${floor}`);
      assert.equal(lab.annex.opened,true);
      assert.ok(lab.items.includes(lab.annex.supply));
    }

    assert.deepEqual(
      {route:lab.route,exitOpen:lab.exitOpen,keycardTaken:lab.keycardTaken},
      initial,
      `optional interactions must not authorize or consume a required exit route: ${seed}/${floor}`
    );
  }
});

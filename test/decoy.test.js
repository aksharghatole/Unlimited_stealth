import test from 'node:test';
import assert from 'node:assert/strict';
import {decoyTarget} from '../js/decoy.js';
const player={x:60,y:60,heading:0};
const lab={tileSize:40,isWall:(x,y)=>x<0||y<0||x>=10||y>=10};
test('decoy follows facing direction and respects range',()=>{
 assert.deepEqual(decoyTarget(player,lab),{x:220,y:60});
 const p=decoyTarget({...player,heading:Math.PI/2},lab);
 assert.ok(Math.abs(p.x-60)<.001);assert.equal(p.y,220);
});
test('decoy stops before walls and rejects insufficient throw distance',()=>{
 assert.deepEqual(decoyTarget(player,{...lab,isWall:x=>x>=3}),{x:115,y:60});
 assert.equal(decoyTarget(player,{...lab,isWall:x=>x>=2}),null);
});

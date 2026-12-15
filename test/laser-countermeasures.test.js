import test from 'node:test';
import assert from 'node:assert/strict';
import {Inventory} from '../js/inventory.js';
import {useConsole} from '../js/console.js';
import {stepTripwire,tickTripwires} from '../js/tripwire.js';
test('jammer disables nearby laser without cameras, consumes one cell and rearms',()=>{
 const lab={tileSize:40,tripwires:[{x:1,y:1},{x:20,y:1}],isOpaque:()=>false};
 const p={x:60,y:60,crouching:false},inv=new Inventory();
 assert.equal(inv.jam(p,[],lab),1);assert.equal(inv.charges,0);
 assert.equal(stepTripwire(lab,p),null);
 tickTripwires(lab,8);assert.ok(stepTripwire(lab,p));
});
test('console can disable lasers even with no cameras',()=>{
 const lab={console:{used:false},canUse:()=>true,tripwires:[{x:1,y:1}]};
 assert.ok(useConsole(lab,{},[]).ok);assert.equal(lab.tripwires[0].disabledFor,18);
 assert.equal(useConsole(lab,{},[]).ok,false);
});

test('spent console distinguishes active relief from restored security',()=>{
 const lab={console:{used:false},canUse:()=>true,tripwires:[{x:1,y:1}]};
 useConsole(lab,{},[]);
 tickTripwires(lab,5.5);
 assert.match(useConsole(lab,{},[]).message,/13s/);
 tickTripwires(lab,13);
 assert.match(useConsole(lab,{},[]).message,/security restored/);
});

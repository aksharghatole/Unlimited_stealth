import test from 'node:test';
import assert from 'node:assert/strict';
import {Inventory,nearbyItem,MAX_CHARGES} from '../js/inventory.js';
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

 test('jammer retains charge when every nearby laser is already offline',()=>{
 const lab={tileSize:40,tripwires:[{x:1,y:1,disabledFor:3}],isOpaque:()=>false};
 const inv=new Inventory(),p={x:60,y:60};
 assert.equal(inv.jam(p,[],lab),0);
 assert.equal(inv.charges,1);
 assert.equal(lab.tripwires[0].disabledFor,3);
 tickTripwires(lab,3);
 assert.equal(inv.jam(p,[],lab),1);
 assert.equal(inv.charges,0);
});
 test('unused console retains override until security rearms',()=>{
 const lab={console:{used:false},canUse:()=>true,tripwires:[{x:1,y:1,disabledFor:2}]};
 assert.equal(useConsole(lab,{},[]).ok,false);
 assert.equal(lab.console.used,false);
 tickTripwires(lab,2);
 assert.equal(useConsole(lab,{},[]).ok,true);
 assert.equal(lab.console.used,true);
});

test('console reports disconnected security without spending override',()=>{
 const lab={console:{used:false},canUse:()=>true,tripwires:[]};
 const result=useConsole(lab,{},[]);
 assert.equal(result.ok,false);
 assert.match(result.message,/No security devices connected/);
 assert.equal(lab.console.used,false);
});

 test('sector override never shortens existing security relief',()=>{
 const lab={console:{used:false},canUse:()=>true,tripwires:[{disabledFor:25},{disabledFor:0}]};
 const camera={disabledFor:30,disable(seconds){this.disabledFor=seconds;}};
 assert.equal(useConsole(lab,{},[camera]).ok,true);
 assert.equal(camera.disabledFor,30);
 assert.equal(lab.tripwires[0].disabledFor,25);
 assert.equal(lab.tripwires[1].disabledFor,18);
});

 test('full jammer capacity does not block nearby evidence',()=>{
 const cell={type:'cell',x:1,y:1},archive={type:'archive',id:'01',x:2,y:1};
 const lab={tileSize:40,isOpaque:()=>false,distanceTo:(_,i)=>i===cell?10:20};
 const p={x:60,y:60},inv=new Inventory();
 assert.equal(nearbyItem([cell,archive],p,lab,52,inv),cell);
 inv.charges=MAX_CHARGES;
 assert.equal(nearbyItem([cell,archive],p,lab,52,inv),archive);
 assert.equal(nearbyItem([cell],p,lab,52,inv),cell);
});

 test('duplicate archive cannot obstruct unread evidence',()=>{
 const inv=new Inventory(),p={x:60,y:60};
 assert.equal(inv.read({type:'archive',id:'01'}),true);
 const duplicate={type:'archive',id:'01',x:1,y:1},fresh={type:'archive',id:'02',x:2,y:1};
 const lab={tileSize:40,isOpaque:()=>false,distanceTo:(_,i)=>i===duplicate?10:20};
 assert.equal(nearbyItem([duplicate,fresh],p,lab,52,inv),fresh);
 assert.equal(nearbyItem([duplicate],p,lab,52,inv),null);
});

 test('unknown archive cannot obstruct valid evidence',()=>{
 const inv=new Inventory(),p={x:60,y:60};
 const invalid={type:'archive',id:'unknown',x:1,y:1},fresh={type:'archive',id:'02',x:2,y:1};
 const lab={tileSize:40,isOpaque:()=>false,distanceTo:(_,i)=>i===invalid?10:20};
 assert.equal(nearbyItem([invalid,fresh],p,lab,52,inv),fresh);
 assert.equal(nearbyItem([invalid],p,lab,52,inv),null);
});

 test('unsupported pickups cannot obstruct valid cells',()=>{
 const inv=new Inventory(),p={x:60,y:60};
 const invalid={type:'unknown',x:1,y:1},cell={type:'cell',x:2,y:1};
 const lab={tileSize:40,isOpaque:()=>false,distanceTo:(_,i)=>i===invalid?10:20};
 assert.equal(nearbyItem([null,invalid,cell],p,lab,52,inv),cell);
 assert.equal(nearbyItem([null,invalid],p,lab,52,inv),null);
});

 test('invalid pickup coordinates never reach distance or visibility checks',()=>{
 const inv=new Inventory(),p={x:60,y:60},cell={type:'cell',x:2,y:1};
 const invalid=[{type:'cell',x:NaN,y:1},{type:'cell',x:1,y:Infinity},{type:'cell',x:'1',y:1},{type:'cell'}];
 const lab={tileSize:40,isOpaque:()=>false,distanceTo:(_,i)=>{assert.equal(i,cell);return 20;}};
 assert.equal(nearbyItem([...invalid,cell],p,lab,52,inv),cell);
 assert.equal(nearbyItem(invalid,p,lab,52,inv),null);
});

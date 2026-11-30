import test from 'node:test';
import assert from 'node:assert/strict';
import {TouchInput,bindHeldButton} from '../js/touch.js';
import {IntroDirector,IntroState} from '../js/intro.js';
import {Player} from '../js/player.js';
import {Lab,FREE_TILE} from '../js/lab.js';
test('multiple pointers and keyboard sources release independently',()=>{
 const input=new TouchInput();
 input.press(1,'w');input.press(2,'c');input.press(3,'w');
 input.release(1);assert.deepEqual(input.snapshot(),{w:true,c:true});
 input.release(3);assert.deepEqual(input.snapshot({w:true}),{w:true,c:true});
 input.clear();assert.deepEqual(input.snapshot(),{});
});
test('held touch actions move and crouch simultaneously',()=>{
 const input=new TouchInput(),lab=new Lab();
 const p=new Player((FREE_TILE.x+.5)*40,(FREE_TILE.y+.5)*40);p.canMove=true;
 input.press(1,'s');input.press(2,'c');const y=p.y;
 p.update(.05,input.snapshot(),lab);assert.ok(p.y>y);assert.ok(p.crouching);
 input.release(2);p.update(.05,input.snapshot(),lab);assert.equal(p.crouching,false);
});
test('pointer cancel clears only the cancelled pointer',()=>{
 const handlers={},input=new TouchInput();
 const button={dataset:{key:'w'},classList:{add(){},toggle(){}},setPointerCapture(){},addEventListener(k,fn){handlers[k]=fn;}};
 bindHeldButton(button,input);
 handlers.pointerdown({pointerId:1,button:0,preventDefault(){}});
 input.press(2,'c');handlers.pointercancel({pointerId:1});
 assert.deepEqual(input.snapshot(),{c:true});
});
test('restraints can be completed with five taps, but not before the intro starts',()=>{
 const d=new IntroDirector();d.registerStruggle(999);assert.equal(d.currentStep(),null);
 d.start();d.update(4);assert.equal(d.currentStep().id,IntroState.RESTRAINTS);
 for(let i=0;i<4;i++)d.registerStruggle(60);
 assert.equal(d.currentStep().id,IntroState.RESTRAINTS);
 d.registerStruggle(60);assert.equal(d.currentStep().id,IntroState.FREE);
 d.registerStruggle(999);assert.equal(d.currentStep().id,IntroState.FREE);
});

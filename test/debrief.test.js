import test from 'node:test';
import assert from 'node:assert/strict';
import { debrief } from '../js/debrief.js';
test('escape reports actual route and evidence',()=>{
  assert.equal(debrief({floor:5,route:'bypass',evidence:4,success:true}),'Escaped · Sector 5 · Maintenance bypass · 4/5 records');
});
test('fresh prologue does not inherit previous route',()=>{
  debrief({floor:5,route:'card',evidence:5,success:true});
  assert.equal(debrief({floor:0,evidence:0,success:false,cause:'scientist'}),'Detected by scientist · Prologue · Not completed · 0/5 records');
});
test('guard capture reports current sector and card route',()=>{
  assert.equal(debrief({floor:3,route:'card',evidence:2,success:false,cause:'guard'}),'Detected by guard · Sector 3 · Access card · 2/5 records');
});

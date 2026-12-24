import test from 'node:test';
import assert from 'node:assert/strict';
import { debrief, detectionCause, detectionAlertExpired } from '../js/debrief.js';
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
test('camera detection is named without exposing hidden patrol information',()=>{
  assert.equal(debrief({floor:2,route:'card',evidence:1,success:false,cause:'camera'}),'Detected by camera · Sector 2 · Access card · 1/5 records');
});
test('invalid evidence counts are bounded and unknown causes stay generic',()=>{
  assert.equal(debrief({floor:1,route:'unknown',evidence:99,success:false,cause:'unknown'}),'Detected by security · Sector 1 · Not completed · 5/5 records');
  assert.equal(debrief({floor:0,evidence:-2,success:false}),'Detected by security · Prologue · Not completed · 0/5 records');
});


test('camera-originated searches remain attributable until security settles',()=>{
  assert.equal(detectionAlertExpired({chasing:false,searching:true,detectionTime:0}),false);
  assert.equal(detectionCause({cameraAlert:true,guardCaptured:true}),'camera');
  assert.equal(detectionAlertExpired({chasing:true,searching:false,detectionTime:1.25}),false);
  assert.equal(detectionAlertExpired({chasing:false,searching:false,detectionTime:0}),true);
  assert.equal(detectionCause({cameraAlert:false,guardCaptured:true}),'guard');
});

test('a camera alert without a guard capture does not produce a detection cause',()=>{
  assert.equal(detectionCause({cameraAlert:true,guardCaptured:false}),null);
});

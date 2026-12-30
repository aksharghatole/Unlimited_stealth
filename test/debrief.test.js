import test from 'node:test';
import assert from 'node:assert/strict';
import { debrief, debriefDetails, detectionCause, detectionAlertExpired } from '../js/debrief.js';

test('escape debrief identifies the reached sector, route and evidence',()=>{
  assert.equal(debrief({floor:5,route:'bypass',evidence:4,success:true}),
    'Escaped · Sector 5\nROUTE TAKEN · Maintenance bypass\nEVIDENCE · 4/5 records');
});

test('fresh prologue debrief does not inherit a previous run route or evidence',()=>{
  const previous=debriefDetails({floor:5,route:'card',evidence:5,success:true});
  const fresh=debriefDetails({floor:0,evidence:0,success:false,cause:'scientist'});
  assert.equal(previous.route,'Access card');
  assert.equal(fresh.sector,'Prologue');
  assert.equal(fresh.route,'Not completed');
  assert.equal(fresh.evidence,'0/5 records');
  assert.equal(fresh.detection,'scientist');
  assert.equal(debrief({floor:0,evidence:0,success:false,cause:'scientist'}),
    'Detected by scientist · Prologue\nROUTE TAKEN · Not completed\nEVIDENCE · 0/5 records\nDETECTION · scientist');
});

test('guard capture reports the current sector and card route',()=>{
  assert.equal(debrief({floor:3,route:'card',evidence:2,success:false,cause:'guard'}),
    'Detected by guard · Sector 3\nROUTE TAKEN · Access card\nEVIDENCE · 2/5 records\nDETECTION · guard');
});

test('camera detection is named without exposing hidden patrol information',()=>{
  assert.equal(debrief({floor:2,route:'card',evidence:1,success:false,cause:'camera'}),
    'Detected by camera · Sector 2\nROUTE TAKEN · Access card\nEVIDENCE · 1/5 records\nDETECTION · camera');
});

test('invalid evidence counts are bounded and unknown causes stay generic',()=>{
  assert.equal(debrief({floor:1,route:'unknown',evidence:99,success:false,cause:'unknown'}),
    'Detected by security · Sector 1\nROUTE TAKEN · Not completed\nEVIDENCE · 5/5 records\nDETECTION · security');
  assert.equal(debrief({floor:0,evidence:-2,success:false}),
    'Detected by security · Prologue\nROUTE TAKEN · Not completed\nEVIDENCE · 0/5 records\nDETECTION · security');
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

test('a successful run omits detection and the next failed run uses only its own cause',()=>{
  const escaped=debriefDetails({floor:5,route:'bypass',evidence:4,success:true,cause:'camera'});
  const detected=debriefDetails({floor:2,route:'card',evidence:1,success:false,cause:'guard'});
  assert.equal(escaped.detection,null);
  assert.equal(detected.detection,'guard');
  assert.doesNotMatch(debrief({floor:5,route:'bypass',evidence:4,success:true,cause:'camera'}),/DETECTION/);
  assert.match(debrief({floor:2,route:'card',evidence:1,success:false,cause:'guard'}),/DETECTION · guard/);
});

test('only explicit boolean success can produce an escaped debrief',()=>{
  for(const success of ['true',1,{},new Boolean(true)]){
    const result=debriefDetails({floor:5,route:'bypass',evidence:4,success,cause:'camera'});
    assert.equal(result.outcome,'Detected by camera');
    assert.equal(result.detection,'camera');
    assert.match(debrief({floor:5,route:'bypass',evidence:4,success,cause:'camera'}),/^Detected by camera/);
  }
  const escaped=debriefDetails({floor:5,route:'bypass',evidence:4,success:true,cause:'camera'});
  assert.equal(escaped.outcome,'Escaped');
  assert.equal(escaped.detection,null);
});

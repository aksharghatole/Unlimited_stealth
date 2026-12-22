import test from 'node:test';
import assert from 'node:assert/strict';
import { detectionCause } from '../js/debrief.js';

test('camera alert is reported when it directly triggers a capture', () => {
  assert.equal(detectionCause({cameraAlert:true,guardCaptured:true}), 'camera');
});

test('a guard capture without a simultaneous camera alert stays attributed to the guard', () => {
  assert.equal(detectionCause({cameraAlert:false,guardCaptured:true}), 'guard');
});

test('an alert without a capture does not create a post-run detection cause', () => {
  assert.equal(detectionCause({cameraAlert:true,guardCaptured:false}), null);
});

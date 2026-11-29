import test from 'node:test';
import assert from 'node:assert/strict';
import { AudioEngine } from '../js/audio.js';

test('mute toggle persists before audio initialization and updates master gain', () => {
  const audio = new AudioEngine();
  assert.equal(audio.toggleMute(), true);
  audio.masterGain = { gain: { value: 0.4 } };

  assert.equal(audio.toggleMute(), false);
  assert.equal(audio.masterGain.gain.value, 0.4);
  assert.equal(audio.toggleMute(), true);
  assert.equal(audio.masterGain.gain.value, 0);
});

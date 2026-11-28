import test from 'node:test';
import assert from 'node:assert/strict';
import { clampGain, normalizePeerMix, effectiveGain } from '../public/voice-mix.js';

test('mix defaults, validates local settings, and never exceeds unity',()=>{
  assert.deepEqual(normalizePeerMix(),{gain:1,muted:false});
  assert.deepEqual(normalizePeerMix({gain:-10,muted:'yes'}),{gain:0,muted:false});
  assert.deepEqual(normalizePeerMix({gain:1.25,muted:true}),{gain:1,muted:true});
  assert.equal(clampGain(NaN),1);
  assert.equal(clampGain('0.33'),1);
  assert.equal(effectiveGain(.5,{gain:.6}),.3);
  assert.equal(effectiveGain(.5,{gain:0}),0);
});

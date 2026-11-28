import {test} from 'node:test';
import assert from 'node:assert/strict';
import {roomPosition,correction} from '../public/sync.js';
const state={position:22,updatedAt:4000,playing:true};
const player=(current=22,duration=100)=>({getCurrentTime:()=>current,getDuration:()=>duration});
test('a late join lands on room clock, not stored anchor',()=>{
  assert.equal(roomPosition(state,6000),24);
  assert.deepEqual(correction(state,player(),6000,true),{target:24,seek:true,play:true});
});
test('paused time stays fixed',()=>assert.deepEqual(correction({...state,playing:false},player(23),10000),{target:22,seek:true,play:false}));
test('small playback jitter does not jump and end does not replay',()=>{
  assert.equal(correction(state,player(22),4500).seek,false);
  assert.deepEqual(correction(state,player(100),104000),{target:100,seek:false,play:false});
});

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createVoice} from '../public/voice.js';
test('answer negotiates sending and a later microphone uses the agreed audio sender',async()=>{
 const saved={document:globalThis.document,RTCPeerConnection:globalThis.RTCPeerConnection,navigator:Object.getOwnPropertyDescriptor(globalThis,'navigator')};
 const pcs=[],sent=[];
 const track={kind:'audio',enabled:true,readyState:'live',stop(){this.readyState='ended';}};
 const description=d=>({...d,toJSON(){return {type:this.type,sdp:this.sdp};}});
 class Peer {
  constructor(){this.transceivers=[];this.signalingState='stable';this.connectionState='new';pcs.push(this);}
  addTransceiver(_kind,{direction}){
   const sender={track:null,async replaceTrack(next){this.track=next;}};
   const tx={mid:null,direction,stopped:false,receiver:{track:{kind:'audio'}},sender,stop(){this.stopped=true;}};
   this.transceivers.push(tx);return tx;
  }
  getTransceivers(){return this.transceivers;}
  async setRemoteDescription(d){
   this.remoteDescription=description(d);this.signalingState='have-remote-offer';
   // The browser associates the incoming m-line with its own receiving transceiver.
   const tx=this.addTransceiver('audio',{direction:'recvonly'});tx.mid='0';
  }
  async createAnswer(){return {type:'answer',sdp:'audio '+this.transceivers.find(t=>t.mid==='0').direction};}
  async setLocalDescription(d){this.localDescription=description(d);this.signalingState='stable';}
  async addIceCandidate(){}
  close(){this.connectionState='closed';}
 }
 globalThis.RTCPeerConnection=Peer;
 globalThis.document={createElement:()=>({remove(){}}),body:{append(){}}};
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{mediaDevices:{getUserMedia:async()=>({getAudioTracks:()=>[track],getTracks:()=>[track]})}}});
 const voice=createVoice(m=>sent.push(m),()=>{});
 try{
  voice.setPeers('local',['local','remote']);
  await voice.receive('remote',{description:{type:'offer',sdp:'audio sendrecv'}});
  assert.equal(sent.at(-1).data.description.sdp,'audio sendrecv');
  const negotiated=pcs[0].getTransceivers().find(t=>t.mid==='0');
  assert.equal(negotiated.sender.track,null);
  await voice.toggle();
  assert.equal(negotiated.sender.track,track,'enabling the microphone must send on the agreed m-line');
  assert.equal(sent.length,1,'an existing sendrecv session does not need a new offer to enable the microphone');
  await voice.toggle();assert.equal(negotiated.sender.track,null);assert.equal(track.readyState,'ended');
 }finally{
  voice.setPeers('local',[]);globalThis.document=saved.document;globalThis.RTCPeerConnection=saved.RTCPeerConnection;
  if(saved.navigator)Object.defineProperty(globalThis,'navigator',saved.navigator);else delete globalThis.navigator;
 }
});

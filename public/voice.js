import { clampGain, normalizePeerMix, effectiveGain } from './voice-mix.js';
export function createVoice(send,status){
  let stream=null, localId=null, online=new Set(), asking=false, pending=new Set();
  const peers=new Map(), levels=new Map();
  function applyMix(id){
    const audio=peers.get(id)?.audio; if(!audio)return;
    const mix=levels.get(id); audio.volume=effectiveGain(volume,mix); audio.muted=mix?.muted===true;
  }
  const stun={urls:'stun:stun.l.google.com:19302'};
  let turn, volume = 1;
  const configuration=()=>({iceServers:turn?[stun,turn]:[stun]});
  const emit=()=>{
    const connected=[...peers.values()].some(x=>x.pc.connectionState==='connected');
    const reason=connected?'голос подключён':!stream?'':online.size<2?'ждём второго участника':'соединяем голос…';
    status(reason,!!stream);
  };
  function drop(id){
    const p=peers.get(id); if(!p)return;
    peers.delete(id); p.pc.close(); p.audio.remove(); emit();
  }
  function ensure(id){
    if(peers.has(id))return peers.get(id);
    const pc=new RTCPeerConnection(configuration());
    const audio=document.createElement('audio');
    audio.autoplay=true; audio.playsInline=true; audio.hidden=true; document.body.append(audio);
    const p={pc,audio,tx:null,making:false,ignore:false,queue:[],polite:String(localId)>String(id)};
    peers.set(id,p);applyMix(id);
    pc.ontrack=e=>{audio.srcObject=e.streams[0]||new MediaStream([e.track]);void audio.play().catch(()=>{
      status('нажми на экран, чтобы услышать собеседника',!!stream);
      document.addEventListener('click',()=>void audio.play().catch(()=>{}),{once:true});
    });};
    pc.onicecandidate=e=>{if(e.candidate)send({type:'rtc',targetId:id,data:{candidate:e.candidate.toJSON()}});};
    pc.onconnectionstatechange=()=>{
      if(pc.connectionState==='failed'){drop(id);status('голос не соединился. попробуй включить микрофон заново',!!stream);}
      else emit();
    };
    return p;
  }
  async function bindLocalAudio(p){
    // An incoming offer creates its own negotiated transceiver. A pre-created
    // unassociated sender must not keep the microphone on a different m-line.
    const negotiated=p.pc.getTransceivers().find(t=>!t.stopped&&t.mid!==null&&t.receiver.track.kind==='audio');
    const tx=negotiated||p.tx||p.pc.addTransceiver('audio',{direction:'sendrecv'});
    if(p.tx&&p.tx!==tx&&p.tx.mid===null){await p.tx.sender.replaceTrack(null);p.tx.stop();}
    p.tx=tx;tx.direction='sendrecv';
    await tx.sender.replaceTrack(stream?.getAudioTracks()[0]||null);
  }
  async function offer(id) {
    if(!online.has(id)||!stream||pending.has(id))return;
    pending.add(id);
    try {
      const p=ensure(id);
      if(p.pc.signalingState!=='stable'||p.pc.localDescription)return;
      p.making=true;
      try{await bindLocalAudio(p);await p.pc.setLocalDescription(await p.pc.createOffer());send({type:'rtc',targetId:id,data:{description:p.pc.localDescription.toJSON()}});}
      finally{p.making=false;}
    } catch {status('не удалось подключить голос',!!stream);}
    finally {pending.delete(id);}
  }
  return {
    setConfig(relay){
      turn=relay?.urls && relay.username && relay.credential ? relay : undefined;
      for(const {pc} of peers.values())try{pc.setConfiguration(configuration());}catch{}
    },
    setVolume(level){
      volume=clampGain(level);
      for(const id of peers.keys())applyMix(id);
    },
    setPeerMix(id,mix){
      levels.set(id,normalizePeerMix(mix));
      applyMix(id);
    },
    setPeers(id,ids){
      localId=id; online=new Set(ids);
      for(const pid of peers.keys())if(pid===id||!online.has(pid))drop(pid);
      if(stream)for(const pid of ids)if(pid!==id)void offer(pid);
      emit();
    },
    async receive(id,data){
      if(!localId||id===localId||!online.has(id)||typeof RTCPeerConnection==='undefined')return;
      try{
        const p=ensure(id),{pc}=p;
        if(data.description){
          const d=data.description, collision=d.type==='offer'&&(p.making||pc.signalingState!=='stable');
          p.ignore=!p.polite&&collision;
          if(p.ignore)return;
          if(collision&&pc.signalingState==='have-local-offer')await pc.setLocalDescription({type:'rollback'});
          await pc.setRemoteDescription(d);
          if(d.type==='offer')await bindLocalAudio(p);
          for(const c of p.queue.splice(0))await pc.addIceCandidate(c).catch(()=>{});
          if(d.type==='offer'){
            await pc.setLocalDescription(await pc.createAnswer());
            send({type:'rtc',targetId:id,data:{description:pc.localDescription.toJSON()}});
          }
        }else if(data.candidate&&!p.ignore){
          if(pc.remoteDescription)await pc.addIceCandidate(data.candidate).catch(()=>{});
          else if(p.queue.length<64)p.queue.push(data.candidate);
        }
      }catch{status('не удалось подключить голос',!!stream);}
    },
    async toggle(){
      if(asking)return;
      if(stream){
        stream.getTracks().forEach(t=>t.stop());stream=null;
        for(const p of peers.values())void p.tx?.sender.replaceTrack(null).catch(()=>{});
        emit();return;
      }
      if(!navigator.mediaDevices?.getUserMedia||typeof RTCPeerConnection==='undefined'){
        status('для микрофона открой комнату по https',false);return;
      }
      asking=true;
      try{
        stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true},video:false});
        for(const p of peers.values())void p.tx?.sender.replaceTrack(stream.getAudioTracks()[0]).catch(()=>{});
        for(const id of online)if(id!==localId)void offer(id);
        emit();
      }catch{status('микрофон недоступен. проверь разрешение в браузере',false);}
      finally{asking=false;}
    },
  };
}

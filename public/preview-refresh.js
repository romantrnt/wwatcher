// Local design preview only. Public and native clients never poll this endpoint.
if(location.port==='19832'&&['127.0.0.1','localhost'].includes(location.hostname)){
 const initial=[...document.querySelectorAll('script[type=module][src],link[rel=stylesheet]')].map(e=>e.getAttribute('src')||e.getAttribute('href')).filter(x=>!x.includes('preview-refresh')&&!x.includes('/__design/')).join('|');
 let reading=false;
 setInterval(async()=>{if(document.hidden||reading)return;reading=true;try{
  const response=await fetch('/',{cache:'no-store'});if(!response.ok)return;const dom=new DOMParser().parseFromString(await response.text(),'text/html');
  const next=[...dom.querySelectorAll('script[type=module][src],link[rel=stylesheet]')].map(e=>e.getAttribute('src')||e.getAttribute('href')).filter(x=>!x.includes('preview-refresh')&&!x.includes('/__design/')).join('|');
  if(next!==initial)location.reload();
 }catch{}finally{reading=false;}},900);
}

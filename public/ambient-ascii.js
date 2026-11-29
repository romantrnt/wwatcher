// Both exact user-selected Devault films are local assets.
const film=document.getElementById('ambientAscii');
if(film){
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 function playback(){if(reduced.matches||document.hidden)film.pause();else film.play().catch(()=>{});}
 function theme(){
  const light=document.documentElement.dataset.theme==='light',name=light?'devault-light':'devault-tiles',src='/art/'+name+'.mp4';
  if(film.querySelector('source').getAttribute('src')!==src){film.poster='/art/'+name+'-poster.webp';film.querySelector('source').src=src;film.load();playback();}
 }
 new MutationObserver(theme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
 reduced.addEventListener('change',playback);document.addEventListener('visibilitychange',playback);theme();playback();
}

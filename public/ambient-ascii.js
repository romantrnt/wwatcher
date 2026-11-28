// Original looping field; character-density conversion follows Devault's Classic
// scheme (light cells use denser marks). No video fetch or remote runtime.
const layer = document.querySelector('#ambientAscii');
const ctx = layer?.getContext('2d');
if (ctx) {
  const marks = [' ', '.', ':', '-', '+', '=', '*', '#'];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let width=1,height=1,visible=true,frame=0,last=0;
  const step=11;
  function draw(ms) {
    ctx.clearRect(0,0,width,height);
    const cols=Math.ceil(width/step),rows=Math.ceil(height/step),t=ms/5600;
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='10px ui-monospace,monospace';
    const light = document.documentElement.dataset.theme==='light';
    const cool=light?'54,83,135':'131,176,221', warm=light?'138,92,39':'241,183,103';
    for(let iy=0;iy<rows;iy++){
      const y=iy/rows;
      for(let ix=0;ix<cols;ix++){
        const x=ix/cols;
        // Two broadly curved signal bands, parted around the actual title and controls.
        const wave=.71 + .13*Math.sin(5*x+t) + .05*Math.sin(11*x-t*.67);
        const high=.28+.10*Math.sin(4*x+t*.42);
        const edge=1-Math.exp(-Math.pow((x-.5)/.24,4)-Math.pow((y-.41)/.26,4));
        const k=(Math.exp(-Math.pow((y-wave)*24,2))*.73+Math.exp(-Math.pow((y-high)*30,2))*.25)*edge;
        const beat=.66+.30*Math.sin(ix*.56+iy*.42-t*4);
        const value=Math.min(7,Math.max(0,Math.floor(9*k*beat)));
        if(!value) continue;
        const color=Math.sin(x*8+t*.7)>.45?warm:cool;
        ctx.fillStyle='rgba('+color+','+(k*(light?.40:.50)).toFixed(2)+')';
        ctx.fillText(marks[value],ix*step+step/2,iy*step+step/2);
      }
    }
  }
  function loop(ms){
    frame=0;
    if(reduced.matches||!visible||document.hidden)return;
    if(ms-last>70){draw(ms);last=ms;}
    frame=requestAnimationFrame(loop);
  }
  function refresh(){
    if(frame)cancelAnimationFrame(frame);frame=0;
    if(!visible||document.hidden)return;
    draw(reduced.matches?0:performance.now());
    if(!reduced.matches)frame=requestAnimationFrame(loop);
  }
  new ResizeObserver(()=>{
    const r=layer.getBoundingClientRect();width=Math.round(r.width);height=Math.round(r.height);
    if(!width||!height)return;
    const dpr=Math.min(devicePixelRatio||1,1.5);
    layer.width=Math.round(width*dpr);layer.height=Math.round(height*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    refresh();
  }).observe(layer);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh();}).observe(layer);
  new MutationObserver(refresh).observe(document.documentElement,{attributeFilter:['data-theme']});
  reduced.addEventListener('change',refresh);
  document.addEventListener('visibilitychange',refresh);
}

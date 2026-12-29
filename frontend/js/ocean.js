// The ocean: water is life, good life is good sehat.
// Waves rise with the user's voice, swell while thinking, roll while speaking.
(()=>{const cv=$('ocean'),ctx=cv.getContext('2d');let W=0,H=0,t=0,amp=7,energy=0,raf=0;
 const calm=matchMedia('(prefers-reduced-motion: reduce)').matches; // a saathi, not a storm: honour reduced-motion
 const bubbles=Array.from({length:46},()=>({x:Math.random(),y:Math.random(),r:.8+Math.random()*2.6,s:.12+Math.random()*.5}));
 function size(){const d=Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=W*d;cv.height=H*d;ctx.setTransform(d,0,0,d,0,0)}
 size();addEventListener('resize',size);
 const layers=[
  {base:.46,a:.5,len:.0075,sp:.5,col:'rgba(125,211,252,.34)'},
  {base:.55,a:.72,len:.0060,sp:.75,col:'rgba(84,185,255,.42)'},
  {base:.65,a:1.0,len:.0048,sp:1.0,col:'rgba(22,119,255,.60)'},
  {base:.77,a:1.25,len:.0038,sp:1.3,col:'rgba(8,84,220,.82)'},
  {base:.90,a:1.5,len:.0030,sp:1.65,col:'rgba(4,55,170,.97)'}];
 function frame(){t+=calm?.004:.016;
  let target=state==='listening'?9+micLevel*105:state==='speaking'?30+Math.abs(Math.sin(t*3.4))*36:state==='thinking'?27+Math.abs(Math.sin(t*2.2))*10:7;
  if(calm)target=Math.min(target,16);
  amp+=(target-amp)*.055;energy+=(((state==='listening'||state==='speaking')?1:0)-energy)*.04;
  ctx.clearRect(0,0,W,H);
  const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#ffffff');
  sky.addColorStop(.42,'rgba(226,243,255,.65)');sky.addColorStop(1,'rgba(191,228,255,.95)');
  ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
  for(const L of layers){ctx.beginPath();
   for(let x=0;x<=W;x+=3){const y=H*L.base
     +Math.sin(x*L.len+t*L.sp*2.1)*amp*L.a
     +Math.sin(x*L.len*2.7-t*L.sp*3.3)*amp*L.a*.38
     +Math.sin(x*.021+t*4.2)*energy*5;
    x===0?ctx.moveTo(x,y):ctx.lineTo(x,y)}
   ctx.lineTo(W,H);ctx.lineTo(0,H);ctx.closePath();ctx.fillStyle=L.col;ctx.fill();
   ctx.strokeStyle='rgba(255,255,255,'+(.26+energy*.5)+')';ctx.lineWidth=1.4;ctx.stroke()}
  for(const b of bubbles){b.y-=b.s*(0.22+energy*1.7)/H*3;if(b.y<.48){b.y=1;b.x=Math.random()}
   ctx.beginPath();ctx.arc(b.x*W,b.y*H,b.r,0,7);
   ctx.fillStyle='rgba(255,255,255,'+(.10+energy*.42)+')';ctx.fill()}
  const glint=ctx.createRadialGradient(W*.5,H*.5,10,W*.5,H*.5,W*.6);
  glint.addColorStop(0,'rgba(255,255,255,'+(.16+energy*.24)+')');glint.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=glint;ctx.fillRect(0,0,W,H);
  raf=requestAnimationFrame(frame)}
 // Pause when hidden: saves the demo phone's battery, waves resume on return.
 document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelAnimationFrame(raf);else raf=requestAnimationFrame(frame)});
 raf=requestAnimationFrame(frame)})();


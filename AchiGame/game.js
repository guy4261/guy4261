const canvas=document.querySelector('canvas'), c=canvas.getContext('2d');
let W, H, sky;
function resize(){
  const scale=Math.min(innerHeight/475,innerWidth/560,1.65);
  const density=Math.min(devicePixelRatio||1,2);
  canvas.width=Math.round(innerWidth*density);
  canvas.height=Math.round(innerHeight*density);
  W=innerWidth/scale;
  H=innerHeight/scale;
  sky=H-475;
  c.setTransform(canvas.width/W,0,0,canvas.height/H,0,sky*canvas.height/H);
}
addEventListener('resize',resize);
resize();
const floor=378, px=176,speed=244;
const palette=['#ff969f','#ffb782','#ffe48f','#afe2ac','#9ddde4','#b9afe7'];
let state='title', world=0, elapsed, y, vy, support, points, items, last=null, sparks, diamondTotal;
const intro=document.querySelector('.intro'), hud=document.querySelector('.stats'), end=document.querySelector('.end');
const score=document.querySelector('#score'), time=document.querySelector('#time');
function reset(){
  loadedPad=null; state='running'; elapsed=world=vy=points=diamondTotal=0;
  y=floor; support=true; last=null; items=[]; sparks=[];
  buildCourse(); intro.hidden=end.hidden=true; hud.hidden=false; refresh();
}
function refresh(){score.textContent=String(points).padStart(3,'0');let t=Math.ceil(60-elapsed);time.textContent=Math.floor(t/60)+':'+String(t%60).padStart(2,'0')}
function buildCourse(){
  const finish=px+speed*60;
  function gem(x,height){
    if(x>finish)return;
    items.push({type:'gem',x,y:floor-height});
    diamondTotal++;
  }
  function row(x,h,n){for(let j=0;j<n;j++)gem(x+j*38,h)}
  function arch(x,h){for(let j=0;j<7;j++)gem(x+j*36,h+70*Math.sin(j*Math.PI/6))}
  function deck(x,h,w){
    items.push({type:'platform',x,y:floor-h,w});
    row(x+20,h+36,Math.floor(w/38));
  }
  function pad(x){items.push({type:'pad',x,y:floor-17,w:76})}
  const sequences=[
    x=>{arch(x,43);return 366},
    x=>{deck(x,62,168);deck(x+222,117,144);deck(x+422,166,184);return 760},
    x=>{row(x,35,6);row(x,76,6);return 360},
    x=>{pad(x);deck(x+158,174,192);deck(x+422,126,142);deck(x+630,72,184);return 980},
    x=>{deck(x,79,290);arch(x+310,104);deck(x+480,82,180);return 815},
    x=>{deck(x,48,118);deck(x+168,93,130);deck(x+350,48,112);deck(x+526,100,160);return 860},
    x=>{pad(x);arch(x+122,152);deck(x+288,177,215);return 670},
    x=>{deck(x,75,224);deck(x+295,136,240);deck(x+590,188,128);return 900}
  ];
  for(let x=395,i=0;x<=finish;i++)x+=sequences[i%sequences.length](x);
}
function jump(){if(support&&state==='running'){vy=-620;support=false}}
addEventListener('keydown',e=>{
  if(e.repeat||e.ctrlKey||e.metaKey||e.altKey)return;
  if(state==='title'||(state==='finished'&&e.key==='Enter')){e.preventDefault();reset()}
  else if(state==='running'&&e.key==='ArrowUp'){e.preventDefault();jump()}
});
intro.onclick=reset;
canvas.onpointerdown=jump;
document.querySelector('.replay').onclick=reset;
const squashTime=.08, extensionTime=.055, settleTime=.22;
let loadedPad=null;
function padOffset(pad){
  if(pad.impact===undefined)return 0;
  const age=elapsed-pad.impact;
  if(age<squashTime)return 11*Math.sin(age/squashTime*Math.PI/2);
  const release=age-squashTime;
  if(release<extensionTime)return 11-27*Math.sin(release/extensionTime*Math.PI/2);
  const settle=(release-extensionTime)/settleTime;
  return settle<1 ? -16*(1-settle)**2*Math.cos(settle*Math.PI*2) : 0;
}
function step(dt){
  elapsed=Math.min(60,elapsed+dt);world+=speed*dt;
  support=false;
  if(loadedPad){
    y=loadedPad.y+padOffset(loadedPad);
    if(elapsed-loadedPad.impact>=squashTime){
      vy=-880;
      loadedPad=null;
    }
  }else{
    const old=y;
    vy+=1540*dt;y+=vy*dt;
    let landing=floor, pad=null;
    for(const o of items){
      const x=o.x-world;
      if(o.type!=='gem'&&px+18>x&&px-18<x+o.w&&old<=o.y+.01&&y>=o.y&&o.y<=landing){
        landing=o.y;pad=o.type==='pad'?o:null;
      }
    }
    if(y>=landing){
      y=landing;vy=0;support=!pad;
      if(pad){pad.impact=elapsed;loadedPad=pad}
    }
  }
for(let o of items){if(o.type==='gem'&&!o.hit&&Math.abs(o.x-world-px)<35&&Math.abs(o.y-(y-31))<40){o.hit=true;points+=10;for(let i=0;i<6;i++)sparks.push({x:o.x,y:o.y,a:i*1.047,t:.4})}}
items=items.filter(o=>o.x+(o.w||20)-world> -40);sparks.forEach(s=>s.t-=dt);sparks=sparks.filter(s=>s.t>0);refresh();if(elapsed>=60-1e-8){
  elapsed=60; state='finished'; hud.hidden=true; end.hidden=false;
  document.querySelector('#total').textContent=points;
  const collected=points/10;
  document.querySelector('#collection').textContent=collected+' of '+diamondTotal+' diamonds ('+Math.round(100*collected/diamondTotal)+'%)';
}}
function path(d,fill,stroke,width=2){let p=new Path2D(d);c.fillStyle=fill;c.fill(p);if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p)}}
function oval(x,y,rx,ry,color){c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,7);c.fill()}
function repeat(period,rate,fn){let offset=world*rate%period;for(let i=-1;i<=Math.ceil(W/period);i++){c.save();c.translate(i*period-offset,0);fn(i);c.restore()}}
function scene(){let g=c.createLinearGradient(0,0,0,floor);g.addColorStop(0,'#b9b5e8');g.addColorStop(.65,'#ffe0d6');g.addColorStop(1,'#ffeac8');c.fillStyle=g;c.fillRect(0,-sky,W,H);oval(W*.77,110,58,58,'#ffe9ac');repeat(360,.09,()=>{path('M20 97 Q18 87 36 86 Q33 68 56 64 Q74 60 83 78 Q104 70 114 87 Q133 86 136 97Z','#fff4eb');path('M211 46 Q215 39 227 39 Q239 20 252 38 Q272 35 278 46Z','#f7e5f0')});
repeat(480,.17,()=>{path('M-60 310 L122 124 Q128 118 135 125 L253 247 L341 156 L530 333Z','#b9a6ce');path('M122 124 L71 179 L99 166 L110 173 L127 153 L152 166 L145 153 L178 172 L135 125Z','#fae1e8')});
repeat(530,.29,()=>{path('M-20 306 Q93 196 160 224 T322 240 Q440 174 550 248 L550 385 H-20Z','#c8bfd8');path('M-10 332 Q88 269 177 288 T370 288 Q461 240 540 282 V385 H-10Z','#9cc9bc')});
repeat(207,.44,()=>{for(let [x,h] of [[11,66],[40,91],[104,52],[165,77]]){c.save();c.translate(x,343);c.scale(h/80,h/80);path('M0 -80 L-12 -53 L-7 -54 L-20 -30 L-13 -32 L-27 -7 Q0 1 25 -7 L12 -33 L19 -30 L7 -55 L12 -52Z','#77afa9');c.restore()}});
repeat(360,.58,()=>{path('M-10 347 Q85 302 178 338 T370 335 V390 H-10Z','#bbdcaf')});
repeat(125,.79,()=>{for(let k=0;k<3;k++){let x=18+k*27,h=354+k*5;path('M'+x+' 380 q4 -13 0 -23','#7caa90','#7caa90');oval(x,h,3,3,k%2?'#ffb1a9':'#fff1a8')}});
c.fillStyle='#956c8c';c.fillRect(0,floor,W,H-floor);palette.forEach((col,i)=>{c.fillStyle=col;c.fillRect(0,floor+4+i*16,W,16)});repeat(55,1,()=>{path('M4 384 l7 0 -4 4 -7 0Z','#fff0cd')})}
function unicorn(){c.save();c.translate(px,y);let ink='#57405f',bob=support?Math.sin(world/12)*2:0;c.translate(0,bob-2);c.lineJoin='round';c.lineCap='round';
path('M-21 -42 Q-45 -64 -58 -36 Q-66 -17 -77 -23 Q-58 -3 -43 -29 Q-36 -44 -22 -32Z','#c799e6',ink);path('M-27 -43 Q-49 -57 -56 -34 Q-65 -15 -73 -22 Q-57 -12 -49 -33 Q-43 -45 -27 -38Z','#ffb0c4');
for(let i=0;i<4;i++){c.save();c.translate(i%2?11:-18,-23);c.rotate(support?Math.sin(world/14+i*2.3)*.56:(i%2?-.74:.62));path('M-5 -6 L-4 18 Q0 23 5 18 L7 -5Z',i<2?'#d9c3de':'#fffcf2',ink);path('M-4 14 L5 14 L5 19 Q0 23 -4 18Z','#a583bc');c.restore()}
path('M-28 -39 Q-24 -52 -6 -48 Q10 -47 16 -66 L24 -76 L27 -89 Q38 -86 37 -76 Q48 -74 47 -64 L57 -55 Q60 -46 49 -44 Q41 -43 33 -49 Q28 -32 17 -25 Q3 -15 -18 -23 Q-33 -26 -28 -39Z','#fffaf2',ink,2.8);
path('M34 -77 L47 -100 L43 -73Z','#ffde80',ink);path('M39 -83 l5 2 M41 -89 l4 1','transparent',ink,1);path('M28 -78 Q14 -86 9 -72 Q11 -65 4 -63 Q-5 -61 0 -53 Q-8 -49 -14 -50 Q3 -35 15 -50 Q26 -60 22 -67 Q28 -68 30 -73Z','#c08add',ink);path('M27 -76 Q16 -78 16 -67 Q18 -57 4 -52 Q15 -52 20 -63 Q21 -71 27 -72Z','#ffb3c3');oval(39,-66,2.8,3.7,ink);oval(39.8,-67,1,1,'white');oval(42,-57,4,2.4,'#ffbfc5');oval(52,-53,1.4,1.4,ink);path('M-14 -42 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2Z','#e2a1cd');c.restore()}
function draw(){scene();if(state==='title')return;for(let o of items){let x=o.x-world;if(x+(o.w||20)<0||x>W+20||o.hit)continue;c.save();c.translate(x,o.y);if(o.type==='gem'){path('M-11 -5 L-6 -12 H6 L12 -5 L0 11Z','#ad60d5','#634375');path('M-10 -5 L-6 -11 H0 L-3 -5Z','#ffe0ff');path('M-3 -5 H6 L0 10Z','#dd9cf2');path('M0 -11 H6 L11 -5 H5Z','#efc4ff')}else if(o.type==='platform'){c.save();let p=new Path2D();p.roundRect(0,0,o.w,24,11);c.clip(p);palette.forEach((v,i)=>{c.fillStyle=v;c.fillRect(0,i*4,o.w,4)});c.restore();c.strokeStyle='#846783';c.lineWidth=2;c.stroke(p)}else{const offset=padOffset(o);
c.save();c.translate(0,16);c.scale(1,(16-offset)/16);c.translate(0,-16);
path('M8 16 L62 16 L20 10 L59 5 L14 1','transparent','#765985',4);
c.restore();c.translate(0,offset);
path('M0 0 Q2 -5 8 -5 H66 Q75 -4 74 2 L71 5 H3Z','#ffd06e','#856183')}c.restore()}unicorn();for(let s of sparks){let d=(.4-s.t)*62;oval(s.x-world+Math.cos(s.a)*d,s.y+Math.sin(s.a)*d,2,2,'#fff7be')}}
function frame(now){
  let dt=last===null?0:(now-last)/1000;
  last=now;
  if(state==='title')world+=Math.min(dt,.1)*65;
  while(dt>.000001&&state==='running'){
    const slice=Math.min(dt,1/120);
    step(slice);dt-=slice;
  }
  draw();requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

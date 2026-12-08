const canvas=document.querySelector('canvas'), c=canvas.getContext('2d');
const art=createGameArt(c);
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
const px=176;
const { motion, roundSeconds, pointsPerDiamond } = gameSettings;
let state='title', world=0, elapsed, y, vy, support, points, items=[], last=null, sparks=[], diamondTotal;
let landscapeOffset=0, finishY, restAmount=1, restAge=0;
let restPose=randomRestPose();
const intro=document.querySelector('.intro'), hud=document.querySelector('.stats'), end=document.querySelector('.end');
const score=document.querySelector('#score'), time=document.querySelector('#time');
applyGameCopy(document);

function randomRestPose(previous){
  const choices=unicornRestPoses.filter(pose=>pose!==previous);
  return choices[Math.floor(Math.random()*choices.length)];
}

function beginRise(){
  if(state!=='title'&&state!=='finished')return;
  landscapeOffset+=world;
  world=0;
  items=[]; sparks=[];
  intro.hidden=end.hidden=true;
  state='starting';
}

function startRun(){
  loadedPad=null; state='running'; elapsed=world=vy=points=diamondTotal=0;
  y=floor; support=true; items=[]; sparks=[];
  buildCourse(); intro.hidden=end.hidden=true; hud.hidden=false; refresh();
}

function finishRun(){
  elapsed=roundSeconds;
  state='settling';
  restPose=randomRestPose(restPose);
  restAge=0;
  finishY=y;
  items=items.filter(item=>item.type!=='gem');
  sparks=[];
  hud.hidden=true;
  document.querySelector('#total').textContent=points;
  document.querySelector('#collection').textContent=collectionText(points/pointsPerDiamond,diamondTotal);
}
function refresh(){score.textContent=scoreText(points);time.textContent=timeText(roundSeconds-elapsed)}
function buildCourse(){
  const finish=px+motion.runSpeed*roundSeconds;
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
function jump(){if(support&&state==='running'){vy=-motion.jumpSpeed;support=false}}
addEventListener('keydown',e=>{
  if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.key==='Tab'||e.target.closest?.('a'))return;
  if(state==='title'||(state==='finished'&&e.key==='Enter')){e.preventDefault();beginRise()}
  else if(state==='running'&&e.key==='ArrowUp'){e.preventDefault();jump()}
});
intro.onclick=beginRise;
canvas.onpointerdown=jump;
document.querySelector('.replay').onclick=beginRise;
let loadedPad=null;
function step(dt){
  elapsed=Math.min(roundSeconds,elapsed+dt);world+=motion.runSpeed*dt;
  support=false;
  if(loadedPad){
    y=loadedPad.y+padOffset(elapsed-loadedPad.impact);
    if(elapsed-loadedPad.impact>=squashTime){
      vy=-880;
      loadedPad=null;
    }
  }else{
    const old=y;
    vy+=motion.gravity*dt;y+=vy*dt;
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
for(let o of items){if(o.type==='gem'&&!o.hit&&Math.abs(o.x-world-px)<35&&Math.abs(o.y-(y-31))<40){o.hit=true;points+=pointsPerDiamond;for(let i=0;i<6;i++)sparks.push({x:o.x,y:o.y,a:i*1.047,t:.4})}}
  items=items.filter(o=>o.x+(o.w||20)-world> -40);
  sparks.forEach(s=>s.t-=dt);
  sparks=sparks.filter(s=>s.t>0);
  refresh();
  if(elapsed>=roundSeconds-1e-8)finishRun();
}
function draw(){
  art.scene({ width: W, height: H, sky, world: landscapeOffset+world });
  for(const item of items){
    const x=item.x-world;
    if(x+(item.w||20)<0||x>W+20||item.hit)continue;
    c.save();
    c.translate(x,item.y);
    if(item.type==='gem')art.diamond();
    else if(item.type==='platform')art.platform(item.w);
    else art.springboard(padOffset(item.impact===undefined?Infinity:elapsed-item.impact));
    c.restore();
  }
  if(state==='running'){
    art.unicorn(px,y,world,support);
  }else{
    const settling=state==='settling';
    const footY=settling?blendPose(finishY,floor,easePose(restAmount)):floor;
    art.unicorn(px,footY,settling?world:0,settling?support:true,
      { pose: restPose, amount: restAmount, age: restAge });
  }
  for(const spark of sparks)art.spark(spark.x-world,spark.y,spark.a,spark.t);
}
function frame(now){
  let dt=last===null?0:(now-last)/1000;
  last=now;
  if(state==='running'){
    while(dt>.000001&&state==='running'){
      const slice=Math.min(dt,1/120);
      step(slice);dt-=slice;
    }
  }else{
    const animationStep=Math.min(dt,.1);
    const amount=animationStep/motion.restTransitionSeconds;
    restAge+=animationStep;
    if(state==='title')world+=animationStep*motion.introSpeed;
    if(state==='starting'){
      restAmount=Math.max(0,restAmount-amount);
      if(restAmount===0)startRun();
    }else if(state==='settling'){
      restAmount=Math.min(1,restAmount+amount);
      if(restAmount===1){
        state='finished';
        end.hidden=false;
      }
    }
  }
  draw();requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

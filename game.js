"use strict";
const dt = 1/120, goal = 1440;
function fresh(side){
  return {tick:0, x:0, v:side*.25, slope:0, side};
}
function step(p, dir){
  const t = ++p.tick * dt;
  const wobble = p.side * (.24*Math.cos(t*2) + .09*Math.sin(5*t));
  p.slope += (dir + .56*p.x + wobble - p.slope)*.094;
  p.v += (3.1*p.slope - 1.25*p.v)*dt;
  p.x += p.v*dt;
  if(Math.abs(p.x)>=1) return "lost";
  return p.tick>=goal ? "won" : "run";
}

const byId = id => document.getElementById(id);
const start=byId("start"), share=byId("share"), notice=byId("notice");
const left=byId("left"), right=byId("right"), ctx=byId("stage").getContext("2d");
const held=new Map();
let p=fresh(1), state="ready", dir=0, last=0, rest=0, end=0, tries=0, raf;
const seconds=()=> (Math.min(state==="lost"?119:120,Math.floor(p.tick/12))/10).toFixed(1).replace(".",",");

function inputs(){
  const active=new Set(held.values());
  left.classList.toggle("down",active.has(-1));
  right.classList.toggle("down",active.has(1));
  dir=Number(active.has(1))-Number(active.has(-1));
}
for(const [btn,side] of [[left,-1],[right,1]]){
  btn.onpointerdown=e=>{
    if(state!=="run"||e.button!==0)return;
    e.preventDefault();
    btn.setPointerCapture(e.pointerId);
    held.set(e.pointerId,side);
    inputs();
  };
  btn.onlostpointercapture=e=>{held.delete(e.pointerId);inputs()};
  btn.oncontextmenu=e=>e.preventDefault();
}
const keys={ArrowLeft:-1,KeyA:-1,ArrowRight:1,KeyD:1};
window.addEventListener("keydown",e=>{
  if(!keys[e.code]||state!=="run")return;
  e.preventDefault(); held.set(e.code,keys[e.code]); inputs();
});
window.addEventListener("keyup",e=>{held.delete(e.code);inputs()});
function mode(next,title,hint,label){
  held.clear(); inputs();
  state=next;
  left.hidden=right.hidden=state!=="run";
  start.hidden=state==="run";
  share.hidden=!["won","lost"].includes(state);
  byId("title").textContent=title;
  byId("hint").textContent=hint;
  notice.textContent="";
  start.textContent=label || "Ещё раз";
}
function pause(){
  if(state!=="run")return;
  cancelAnimationFrame(raf);
  mode("pause","Ужин на паузе","Пельмень пока никуда не денется.","Продолжить");
}
window.addEventListener("blur",pause);
document.addEventListener("visibilitychange",()=>{if(document.hidden)pause()});
start.onclick=()=>{
  cancelAnimationFrame(raf);
  if(state!=="pause")p=fresh(++tries%2?1:-1);
  mode("run","Берегись красных краёв","Наклоняй ложку кнопками или клавишами ← →");
  last=performance.now(); rest=0;
  raf=requestAnimationFrame(frame);
};
function frame(now){
  if(state==="run"){
    rest+=Math.min(.08,Math.max(0,(now-last)/1000));last=now;
    while(rest>=dt && state==="run"){
      rest-=dt;
      const result=step(p,dir);
      if(result==="run")continue;
      end=now;
      if(result==="won")mode(result,"Жора съел пельмень.","А где остальные 39?");
      else mode(result,"Пол сыт. Жора в шоке.", "Попробуй тормозить чуть раньше.");
    }
    byId("time").textContent=seconds();
    byId("progress").style.width=p.tick/goal*100+"%";
  }
  paint(Math.min(1,(now-end)/520));
  if(state==="run"||now-end<520)raf=requestAnimationFrame(frame);
}
share.onclick=async()=>{
  const run=p, url=location.href;
  const text=(state==="won"?"12 секунд! Жора поужинал.":"Пельмень продержался "+seconds()+" с. Поужинал пол.")+" А ты накормишь Жору?";
  if(navigator.share){
    try{await navigator.share({title:"Удержи пельмень!",text,url});return}
    catch(e){if(e.name==="AbortError")return}
  }
  try{
    await navigator.clipboard.writeText(text+" "+url);
    if(run===p)notice.textContent="Результат и ссылка скопированы.";
  }catch{
    if(run===p)notice.textContent="Скопируй для друга — "+text+" "+url;
  }
};

const ink="#24182f", yellow="#ffcf57", ice="#dcfff6";
function rect(c,x,y,w,h){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
function sparkle(c,x,y){
  rect(c,x-2,y,5,1);rect(c,x,y-3,1,7);rect("#fff",x,y,1,1);
}
function paint(f){
  rect("#422956",0,0,192,99);
  for(let i=0;i<192;i+=16){
    rect("#49305d",i,0,7,76);
    for(let j=0;j<4;j++)rect((i/16+j)%2?"#c45f64":"#ffd28d",i,75+j*7,16,7);
  }
  rect("#623660",0,70,192,4);rect(ink,0,74,192,2);
  sparkle(yellow,22,19);sparkle(ice,166,29);sparkle("#d18cc4",145,10);
  for(let i=0;i<18;i++)rect("#9569ac",i*37%192,i*23%63,2,2);
  // Ручка и чаша ложки.
  const k=p.slope*.16, edge=x=>49+Math.round(k*x);
  for(let y=54;y<99;y++){
    const x=96-k*(y-49);
    rect(ink,x-8,y,17,1);rect("#7688ac",x-6,y,13,1);rect(ice,x-4,y,3,1);
  }
  for(let x=-72;x<=72;x++){
    const a=Math.abs(x), y=edge(x), h=4+Math.round(16*(1-(a/72)**2));
    const i=96+x;
    rect(ink,i,y,1,h+3);
    if(a>70)continue;
    rect("#576890",i,y+2,1,h-1);
    rect("#97bace",i,y+2,1,Math.max(2,h-6));
    rect(a>=60?"#ff686a":ice,i,y+2,1,3);
    if(x>-38&&x<9)rect("#c1e1ed",i,y+h-7,1,2);
  }
  if(state==="won"){
    for(let i=0;i<52;i++)rect([yellow,ice,"#ff7890"][i%3],i*73%191,(i*29+f*59)%99,2,3);
    if(f>.55){heart(96,24);return}
  }
  const fly=state==="lost"?f:0, leap=state==="won"?f:0;
  const x=Math.round(96+60*p.x+Math.sign(p.x)*19*fly);
  const y=Math.round(edge(60*p.x)+fly*fly*(91-edge(60*p.x))-120*leap);
  // Пельмень с ушками и защипами.
  const r=(c,u,v,w,h)=>rect(c,x+u,y+v,w,h);
  const bands=[5,9,12,13,15,16,16,15,13,10];
  bands.forEach((b,j)=>r(ink,-b-2,2*j-24,b*2+4,6));
  bands.forEach((b,j)=>r(j>7?"#eda763":j?"#ffe3a1":"#fff6dc",-b,2*j-22,b*2,2));
  for(const s of [-1,1]){
    r("#fff6dc",s*9-2,-18,4,3);r("#dc935e",s*5-1,-19,2,4);
    r("#ff9589",s*10-2,-9,4,2);
    r(ink,s*6-1,-13,3,5);r("#fff",s*6,-13,1,2);
  }
  r("#fff6dc",-2,-20,4,5);
  if(Math.abs(p.x)>.65)r(ink,-2,-9,4,4);
  else{r(ink,-3,-9,6,1);r(ink,-1,-8,2,1)}
}
function heart(x,y){
  rect("#ff7590",x-12,y-9,9,4);rect("#ff7590",x+3,y-9,9,4);
  rect("#ff7590",x-15,y-6,30,8);
  for(let i=0;i<5;i++)rect("#ff7590",x-15+i*3,y+2+i*2,30-i*6,2);
  rect("#fff",x-10,y-6,5,3);
}
paint(0);

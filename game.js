const cv=document.getElementById('c'),ctx=cv.getContext('2d');
const $=id=>document.getElementById(id);
let W,H,dpr;
function resize(){dpr=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=W*dpr;cv.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0)}
addEventListener('resize',resize);resize();
const cols=['#ff6b6b','#4dabf7','#51cf66','#ffa94d','#cc5de8','#22b8cf','#f06595','#94d82d'];
const hairs=['#2b1d16','#5a3825','#e8c46a','#222','#a0522d','#8e44ad'];
let queue=[],chars=[],phase='idle',pt=0,bolts=[],flash=0,rain=[],mode=0,targets=[],strikeIdx=0,nextStrike=0,intensity=0;
function parse(){return $('names').value.split('\n').map(s=>s.trim()).filter(Boolean).slice(0,50)}
function build(){
  const n=parse();$('cnt').textContent=n.length+' người'+($('names').value.split('\n').filter(s=>s.trim()).length>50?' (chỉ lấy 50 đầu)':'');
  const sc=n.length>35?.6:n.length>20?.75:n.length>10?.9:1;
  chars=n.map((name,i)=>({name,x:Math.random()*W,y:H*.4+Math.random()*H*.55,dx:Math.random()<.5?-1:1,dy:0,t:Math.random()*9,c:cols[i%cols.length],h:hairs[i%hairs.length],sc,hit:0,turn:Math.random()*2}));
}
$('names').addEventListener('input',()=>{if(phase==='idle'){build()}else{phase='idle';reset();build()}});
function reset(){bolts=[];targets=[];$('res').style.display='none';$('go').textContent='⚡ BẮT ĐẦU';$('go').disabled=false;chars.forEach(c=>c.hit=0)}
$('toggle').onclick=()=>{const p=$('panel');p.style.display=p.style.display==='none'?'block':'none'};
$('go').onclick=()=>{
  if(phase==='done'){phase='idle';reset();build();return}
  if(phase!=='idle'||!chars.length)return;
  $('panel').style.display='none';
  phase='rain';pt=0;targets=[];strikeIdx=0;$('go').disabled=true;
  const k=Math.min(+$('bolts').value,chars.length);
  const pool=[...chars].sort(()=>Math.random()-.5);targets=pool.slice(0,k);queue=[];targets.forEach(t=>{const m=1+Math.floor(Math.random()*3);for(let i=0;i<m;i++)queue.push({near:t});queue.push({c:t})});
};
function mkBolt(c){
  const tx=c.x,ty=c.y-70*c.sc,pts=[[tx+(Math.random()-.5)*80,0]];
  const segs=14;
  for(let i=1;i<segs;i++){const f=i/segs;pts.push([pts[0][0]+(tx-pts[0][0])*f+(Math.random()-.5)*60,ty*f])}
  pts.push([tx,ty]);
  return{pts,life:.6,max:.6};
}
let last=performance.now();
function tick(now){
  const dt=Math.min((now-last)/1000,.05);last=now;
  update(dt);draw();requestAnimationFrame(tick);
}
function update(dt){
  pt+=dt;
  const running=phase==='rain'||phase==='strike';
  intensity+=((phase==='rain'||phase==='strike'?1:0)-intensity)*Math.min(1,dt*1.5);
  if(phase==='rain'&&pt>4){phase='strike';pt=0;nextStrike=0}
  if(phase==='strike'){
    nextStrike-=dt;
    if(strikeIdx<queue.length&&nextStrike<=0){
      const q=queue[strikeIdx++];
      if(q.c){q.c.hit=1;q.c.hitT=0;bolts.push(mkBolt(q.c));flash=1;nextStrike=1.1}
      else{
        const n=q.near,side=Math.random()<.5?-1:1;
        const mx=Math.max(20,Math.min(W-20,n.x+side*(50+Math.random()*110)));
        const my=Math.max(H*.38,Math.min(H-20,n.y+(Math.random()-.5)*40));
        bolts.push(mkBolt({x:mx,y:my+70,sc:1}));flash=.6;nextStrike=.8;
      }
    }
    if(strikeIdx>=queue.length&&nextStrike<-1.2&&targets.every(c=>c.gone)){phase='done';showRes()}
  }
  if(phase==='done'&&intensity<.02)intensity=0;
  if(phase==='done')intensity=Math.max(0,intensity-dt*.5);
  flash=Math.max(0,flash-dt*2.5);
  bolts.forEach(b=>b.life-=dt);bolts=bolts.filter(b=>b.life>0);
  // rain
  const want=Math.floor(intensity*260);
  while(rain.length<want)rain.push({x:Math.random()*W*1.2,y:-20,v:700+Math.random()*500,l:10+Math.random()*16});
  rain.forEach(r=>{r.y+=r.v*dt;r.x-=r.v*dt*.18});
  rain=rain.filter(r=>r.y<H&&rain.length<=want+30||r.y<H&&Math.random()>.1);
  if(intensity<.05)rain=rain.filter(r=>r.y<H);
  // chars
  const panic=running;
  chars.forEach(c=>{
    if(c.say){c.sayT+=dt;if(c.sayT>2.8)c.say=null}
    c.t+=dt*(c.hit?0:panic?14:5);
    if(c.hit){
      c.hitT=(c.hitT||0)+dt;
      if(c.fy===undefined)c.fy=c.y;
      const t=c.hitT,s=c.sc,land=c.fy-26*s;
      if(t>=1.2&&!c.cheered){c.cheered=true;cheer()}
      if(t<1.4){c.angY=undefined}
      else if(t<2.8){const e=Math.min(1,(t-1.4)/1.4),k=1-(1-e)*(1-e);c.angY=100+(land-100)*k}
      else if(t<3.4){c.angY=land}
      else{const p=t-3.4;c.angY=land-p*p*160-p*40;c.carried=true;c.t+=dt*6;c.y=c.angY+26*s;if(c.angY<-220)c.gone=true}
      return}
    c.turn-=dt;
    if(c.turn<=0){
      c.turn=panic?.3+Math.random()*.7:1+Math.random()*3;
      c.dx=(Math.random()-.5)*2;c.dy=(Math.random()-.5)*1.2;
      if(!panic&&Math.random()<.25){c.dx=0;c.dy=0}
    }
    const sp=(panic?260:45)*(c.sc*.4+.6);
    c.x+=c.dx*sp*dt;c.y+=c.dy*sp*dt;
    if(c.x<20){c.x=20;c.dx=Math.abs(c.dx)}
    if(c.x>W-20){c.x=W-20;c.dx=-Math.abs(c.dx)}
    const top=H*.35,bot=H-25;
    if(c.y<top){c.y=top;c.dy=Math.abs(c.dy)}
    if(c.y>bot){c.y=bot;c.dy=-Math.abs(c.dy)}
  });
}
function showRes(){
  const r=$('res');
  r.innerHTML='<div>⚡ Người trả bài hôm nay:</div>'+targets.map(c=>'<b>'+esc(c.name)+'</b>').join('')+'<div><button onclick="reopen()" style="width:auto;margin-top:8px;padding:8px 18px">🔄 Chơi lại</button></div>';
  r.style.display='block';$('go').disabled=false;$('go').textContent='🔄 CHƠI LẠI';
}
function cheer(){const T=['Thầy Sang kìa!','Thầy Sang xuống kìa!','Ôi, Thầy Sang!','Thầy Sang đến rồi!'];chars.filter(c=>!c.hit&&!c.gone).sort(()=>Math.random()-.5).slice(0,16).forEach(c=>{c.say=T[Math.floor(Math.random()*T.length)];c.sayT=-Math.random()*1.2})}
function reopen(){phase='idle';reset();build();$('panel').style.display='block'}
function esc(s){return s.replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]))}
function drawChar(c){
  const s=c.sc,x=c.x,y=c.y,moving=!c.hit&&(phase==='rain'||phase==='strike'||c.dx||c.dy);
  const sw=moving?Math.sin(c.t)*10*s:c.carried?Math.sin(c.t)*5*s:0,bob=moving?Math.abs(Math.sin(c.t))*4*s:0;
  const face=c.dx<0?-1:1;
  ctx.save();ctx.translate(x,y-bob);
  if(c.hit){ctx.rotate(0)}
  ctx.fillStyle='#00000040';ctx.beginPath();ctx.ellipse(0,bob+2,16*s,5*s,0,0,7);ctx.fill();
  const dead=c.hit;
  const skin=dead?'#4a3a33':'#ffe0bd',body=dead?'#2d2d2d':c.c;
  ctx.strokeStyle=dead?'#222':'#333';ctx.lineWidth=4*s;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(-5*s,-18*s);ctx.lineTo(-5*s+sw,0);ctx.moveTo(5*s,-18*s);ctx.lineTo(5*s-sw,0);ctx.stroke();
  ctx.fillStyle=body;ctx.beginPath();ctx.roundRect(-11*s,-42*s,22*s,26*s,6*s);ctx.fill();
  ctx.strokeStyle=skin;ctx.lineWidth=3.5*s;
  ctx.beginPath();ctx.moveTo(-11*s,-38*s);ctx.lineTo(-17*s,-28*s+(moving?sw*.6:0));ctx.moveTo(11*s,-38*s);ctx.lineTo(17*s,-28*s-(moving?sw*.6:0));ctx.stroke();
  ctx.fillStyle=skin;ctx.beginPath();ctx.arc(0,-58*s,17*s,0,7);ctx.fill();
  ctx.fillStyle=dead?'#111':c.h;ctx.beginPath();ctx.arc(0,-62*s,17*s,Math.PI,0);ctx.fill();
  if(dead){
    for(let i=-2;i<=2;i++){ctx.beginPath();ctx.moveTo(i*7*s-3*s,-74*s);ctx.lineTo(i*7*s,-88*s-Math.abs(i)*-3*s);ctx.lineTo(i*7*s+3*s,-74*s);ctx.fill()}
    ctx.strokeStyle='#fff';ctx.lineWidth=2*s;
    [[-7,-60],[7,-60]].forEach(([ex,ey])=>{ctx.beginPath();ctx.moveTo((ex-3)*s,(ey-3)*s);ctx.lineTo((ex+3)*s,(ey+3)*s);ctx.moveTo((ex+3)*s,(ey-3)*s);ctx.lineTo((ex-3)*s,(ey+3)*s);ctx.stroke()});
    ctx.beginPath();ctx.arc(0,-50*s,4*s,Math.PI,0);ctx.stroke();
    if(Math.random()<.3){ctx.fillStyle='#ffe600';ctx.font=(16*s)+'px sans-serif';ctx.fillText('⚡',(Math.random()-.5)*50*s,-40*s-Math.random()*50*s)}
  }else{
    const panic=phase==='rain'||phase==='strike';
    ctx.fillStyle='#222';
    ctx.beginPath();ctx.arc(-6*s+face*2*s,-58*s,2.4*s,0,7);ctx.arc(6*s+face*2*s,-58*s,2.4*s,0,7);ctx.fill();
    ctx.fillStyle='#ff9aa2aa';ctx.beginPath();ctx.arc(-10*s,-52*s,3*s,0,7);ctx.arc(10*s,-52*s,3*s,0,7);ctx.fill();
    ctx.strokeStyle='#722';ctx.lineWidth=1.5*s;ctx.beginPath();
    if(panic){ctx.ellipse(face*2*s,-50*s,3*s,4*s,0,0,7)}else{ctx.arc(face*2*s,-52*s,4*s,.1,Math.PI-.1)}
    ctx.stroke();
    if(panic){ctx.fillStyle='#6cf';ctx.beginPath();ctx.ellipse(16*s,-66*s,2*s,3.5*s,0,0,7);ctx.fill()}
  }
  ctx.restore();
  // name tag
  ctx.font='bold '+Math.max(10,13*s)+'px system-ui,sans-serif';ctx.textAlign='center';
  const ty=y-bob-(dead?96:80)*s,w=ctx.measureText(c.name).width+10;
  ctx.fillStyle=dead?'#ffd400':'#000000a0';ctx.beginPath();ctx.roundRect(x-w/2,ty-12,w,18,8);ctx.fill();
  ctx.fillStyle=dead?'#222':'#fff';ctx.fillText(c.name,x,ty+1);
  if(c.say&&c.sayT>0&&!dead){
    ctx.font='bold '+Math.max(10,12*s)+'px system-ui,sans-serif';
    const bw=ctx.measureText(c.say).width+14,by=ty-34,bx=Math.max(bw/2+4,Math.min(W-bw/2-4,x));
    ctx.fillStyle='#fff';ctx.beginPath();ctx.roundRect(bx-bw/2,by,bw,22,10);ctx.moveTo(x-5,by+22);ctx.lineTo(x,by+30);ctx.lineTo(x+5,by+22);ctx.fill();
    ctx.fillStyle='#c00';ctx.fillText(c.say,bx,by+15);
  }
}
function drawGate(x,fy,a,t){
  ctx.save();ctx.globalAlpha=a;
  const g=ctx.createLinearGradient(0,100,0,fy);g.addColorStop(0,'rgba(255,248,200,.65)');g.addColorStop(1,'rgba(255,248,200,0)');
  ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(x-40,100);ctx.lineTo(x+40,100);ctx.lineTo(x+90,fy+10);ctx.lineTo(x-90,fy+10);ctx.fill();
  const r=ctx.createRadialGradient(x,60,5,x,60,100);r.addColorStop(0,'rgba(255,255,255,.95)');r.addColorStop(1,'rgba(255,230,120,0)');
  ctx.fillStyle=r;ctx.fillRect(x-110,-50,220,220);
  ctx.strokeStyle='rgba(255,240,170,.7)';ctx.lineWidth=2;
  for(let i=0;i<10;i++){const q=t*.8+i*.628;ctx.beginPath();ctx.moveTo(x,60);ctx.lineTo(x+Math.cos(q)*85,60+Math.sin(q)*85);ctx.stroke()}
  ctx.shadowColor='#ffd400';ctx.shadowBlur=20;ctx.strokeStyle='#ffd400';ctx.lineWidth=6;ctx.fillStyle='rgba(255,255,255,.92)';
  ctx.beginPath();ctx.moveTo(x-38,105);ctx.lineTo(x-38,50);ctx.arc(x,50,38,Math.PI,0);ctx.lineTo(x+38,105);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.restore();
}
function drawAngel(x,y,s,t,side){
  const bob=Math.sin(t*8)*3*s,fl=Math.sin(t*14)*.3;
  ctx.save();ctx.translate(x,y+bob);
  ctx.shadowColor='#fff';ctx.shadowBlur=12;ctx.fillStyle='#fff';
  [-1,1].forEach(d=>{ctx.beginPath();ctx.ellipse(d*20*s,-40*s,20*s,8*s,d*(.7+fl),0,7);ctx.fill()});
  ctx.fillStyle='#f4f8ff';ctx.beginPath();ctx.roundRect(-11*s,-44*s,22*s,30*s,6*s);ctx.fill();
  ctx.beginPath();ctx.moveTo(-11*s,-18*s);ctx.lineTo(-15*s,-6*s);ctx.lineTo(15*s,-6*s);ctx.lineTo(11*s,-18*s);ctx.fill();
  ctx.shadowBlur=0;ctx.strokeStyle='#ffe0bd';ctx.lineWidth=3.5*s;ctx.lineCap='round';
  ctx.beginPath();ctx.moveTo(-side*9*s,-38*s);ctx.lineTo(-side*21*s,-14*s);ctx.stroke();
  ctx.fillStyle='#ffe0bd';ctx.beginPath();ctx.arc(0,-58*s,17*s,0,7);ctx.fill();
  ctx.fillStyle='#222';ctx.beginPath();ctx.arc(0,-62*s,17*s,Math.PI,0);ctx.fill();
  ctx.beginPath();ctx.arc(-6*s,-57*s,2.2*s,0,7);ctx.arc(6*s,-57*s,2.2*s,0,7);ctx.fill();
  ctx.strokeStyle='#722';ctx.lineWidth=1.5*s;ctx.beginPath();ctx.arc(0,-52*s,4*s,.1,Math.PI-.1);ctx.stroke();
  ctx.strokeStyle='#ffd400';ctx.lineWidth=3*s;ctx.shadowColor='#ffd400';ctx.shadowBlur=10;ctx.beginPath();ctx.ellipse(0,-80*s,12*s,4*s,0,0,7);ctx.stroke();
  ctx.restore();
  ctx.font='bold '+Math.max(10,12*s)+'px system-ui,sans-serif';ctx.textAlign='center';
  const w=ctx.measureText('Thầy Sang').width+10,ty=y+bob-96*s;
  ctx.fillStyle='#ffd400';ctx.beginPath();ctx.roundRect(x-w/2,ty-12,w,18,8);ctx.fill();
  ctx.fillStyle='#222';ctx.fillText('Thầy Sang',x,ty+1);
}
function draw(){
  const dark=intensity;
  const g=ctx.createLinearGradient(0,0,0,H);
  const m=(a,b)=>Math.round(a+(b-a)*dark);
  g.addColorStop(0,`rgb(${m(110,25)},${m(190,32)},${m(255,55)})`);
  g.addColorStop(1,`rgb(${m(190,40)},${m(235,55)},${m(190,50)})`);
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  // ground
  ctx.fillStyle=`rgb(${m(110,30)},${m(190,60)},${m(110,40)})`;ctx.fillRect(0,H*.33,W,H);
  // clouds
  const cl=dark>0.05?`rgba(${m(255,60)},${m(255,65)},${m(255,80)},.95)`:'rgba(255,255,255,.9)';
  ctx.fillStyle=cl;
  for(let i=0;i<7;i++){const cx=(i*W/6+(performance.now()/40*(i%2?1:-1)*.5)%W+W)%W,cy=30+(i%3)*18;
    ctx.beginPath();ctx.arc(cx,cy,34,0,7);ctx.arc(cx+30,cy+6,28,0,7);ctx.arc(cx-30,cy+8,26,0,7);ctx.fill()}
  chars.forEach(c=>{if(c.hit&&c.hitT>1&&!c.gone){const f=c.angY!==undefined&&c.angY<40?Math.min(1,Math.max(0,(c.angY+60)/100)):1;drawGate(c.x,c.fy,Math.min(1,(c.hitT-1)/.5)*f,c.hitT)}});
  [...chars].filter(c=>!c.gone).sort((a,b)=>a.y-b.y).forEach(drawChar);
  chars.forEach(c=>{if(c.hit&&c.angY!==undefined&&!c.gone){drawAngel(c.x-38*c.sc,c.angY,c.sc,c.hitT,-1);drawAngel(c.x+38*c.sc,c.angY,c.sc,c.hitT,1)}});
  // rain
  ctx.strokeStyle='rgba(180,210,255,.65)';ctx.lineWidth=1.3;ctx.beginPath();
  rain.forEach(r=>{ctx.moveTo(r.x,r.y);ctx.lineTo(r.x+r.l*.18,r.y-r.l)});ctx.stroke();
  // bolts
  bolts.forEach(b=>{
    const a=b.life/b.max;
    ctx.save();ctx.shadowColor='#9cf';ctx.shadowBlur=25;ctx.lineJoin='round';
    [[10,'rgba(120,170,255,'+a*.5+')'],[4,'rgba(255,255,255,'+a+')']].forEach(([w,col])=>{
      ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();b.pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.stroke()});
    ctx.restore();
  });
  if(flash>0){ctx.fillStyle=`rgba(255,255,255,${flash*.8})`;ctx.fillRect(0,0,W,H)}
  if(phase==='rain'||phase==='strike'){
    ctx.fillStyle='#fff';ctx.font='bold 22px system-ui';ctx.textAlign='center';
    ctx.fillText(phase==='rain'?'⛈️ Trời mưa rồi... chạy đi!':'⚡ SÉT ĐÁNH!',W/2,H-10);
  }
}
build();requestAnimationFrame(tick);

/* ===== Audit Hunt: Fact or Fraud — logic ===== */
{
'use strict';
const A=window.AH;
const $=s=>document.querySelector(s),$$=(s,r)=>[...(r||document).querySelectorAll(s)];
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const rnd=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const pick=a=>a[rnd(0,a.length-1)];
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=rnd(0,i);[a[i],a[j]]=[a[j],a[i]]}return a};
const num=n=>(n<0?'−':'')+String(Math.round(Math.abs(n))).replace(/\B(?=(\d{3})+(?!\d))/g,'.');
const money=n=>num(n)+'\u00a0₫';
const d2=n=>String(n).padStart(2,'0');
const dt=d=>d2(d)+'/11/2026';
const isSun=d=>new Date(2026,10,d).getDay()===0;
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
const r1=x=>x==null?'–':String(Math.round(x*10)/10).replace('.',',');
const pctS=x=>x==null?'–':Math.round(x)+'%';
const LS={get(k){try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const view=$('#view');

/* ---------- Trạng thái & lưu trữ ---------- */
const KEY='ah1-cur',ALL='ah1-all',NAMES='ah1-names',FBK='ah1-fb',RPK='ah1-rp',TIDK='ah1-tids';
const tid=n=>'T'+String(n).padStart(2,'0'),isT=p=>/^T\d+$/.test(p||'');
const genPid=()=>'AH-'+Array.from({length:4},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[rnd(0,31)]).join('');
const blank=()=>({v:1,ver:A.VERSION,pid:genPid(),startedAt:Date.now(),updatedAt:Date.now(),stage:'reg',profile:{year:-1,major:'',gender:''},consent:false,pre:null,post:null,lv:{},survey:null});
let ST=LS.get(KEY);
if(ST&&(!ST.pid||!ST.lv))ST=null;
let UID=null,DB=null,CAN_ADMIN=false,SYNC='local',MYRUNS={};
let ADMIN_OK=(()=>{try{return sessionStorage.getItem('ah1-adm')===A.ADMIN_HASH}catch(e){return false}})();
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const SNAME=A.MASCOT;
const nameOf=pid=>(LS.get(NAMES)||{})[pid]||'';
const setName=(pid,n)=>{const m=LS.get(NAMES)||{};m[pid]=n;LS.set(NAMES,m)};
async function cap(n){try{if(window.AHFB)return await window.AHFB.use(n);const C=window.claude;return C&&C.use?await C.use(n):null}catch(e){return null}}
let wBusy=false,wDirty=false;
async function cloudSave(){if(!DB||!UID)return;if(wBusy){wDirty=true;return}wBusy=true;
  try{do{wDirty=false;await DB.doc('responses/'+UID).set({runs:JSON.parse(JSON.stringify(MYRUNS)),at:Date.now()})}while(wDirty)}catch(e){console.warn('save',e&&e.code)}wBusy=false}
function save(){if(!ST)return;ST.updatedAt=Date.now();LS.set(KEY,ST);const all=LS.get(ALL)||{};all[ST.pid]=ST;LS.set(ALL,all);if(DB){MYRUNS[ST.pid]=ST;cloudSave()}hud()}

/* ---------- Âm thanh ---------- */
/* ---------- Màn hình dọc / ngang trên điện thoại ---------- */
const PHONE=matchMedia('(pointer:coarse)').matches&&Math.min(screen.width,screen.height)<760;
let ORI=PHONE&&LS.get('ah1-ori')==='l'?'l':'p';
const ROT=()=>document.documentElement.classList.contains('rot');
const VW=()=>ROT()?innerHeight:innerWidth,VH=()=>ROT()?innerWidth:innerHeight;
/* Máy tự khoá được (Android) thì xoay thật; không được (iPhone) thì xoay cả trang 90° khi máy đang cầm dọc */
function applyOri(){const want=PHONE&&ORI==='l'&&innerHeight>innerWidth;if(want===ROT())return;
  let w=document.getElementById('rotscr');
  if(want){if(!w){w=document.createElement('div');w.id='rotscr';document.body.prepend(w);
      ['header.top','#view','.sitefoot'].forEach(s=>{const n=document.querySelector(s);if(n)w.appendChild(n)})}
    document.documentElement.classList.add('rot')}
  else{document.documentElement.classList.remove('rot');if(w){[...w.children].forEach(n=>w.before(n));w.remove()}}
  dispatchEvent(new Event('resize'))}
function setOri(o){ORI=o;LS.set('ah1-ori',o);applyOri();syncSet();
  /* Thử khoá xoay thật (Android); máy không hỗ trợ thì giữ cách xoay cả trang ở trên */
  try{const so=screen.orientation,de=document.documentElement;
    if(o==='l'){const fs=!matchMedia('(display-mode: standalone)').matches&&!document.fullscreenElement&&de.requestFullscreen?de.requestFullscreen():null;
      Promise.resolve(fs).then(()=>so&&so.lock?so.lock('landscape'):null).catch(()=>{})}
    else{if(so&&so.unlock)so.unlock();if(document.fullscreenElement)document.exitFullscreen().catch(()=>{})}}catch(e){}}
addEventListener('resize',()=>applyOri());
const toTop=()=>{scrollTo({top:0});const w=document.getElementById('rotscr');if(w)w.scrollTop=0};
const AU={ctx:null,on:{mus:LS.get('ah1-mus')!==false,fx:LS.get('ah1-fx')!==false},timer:null,step:0,next:0,cyc:0,file:null,fname:''};
function ac(){try{if(!AU.ctx){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;const c=new C();AU.ctx=c;
  AU.master=c.createGain();AU.master.gain.value=.8;AU.master.connect(c.destination);
  AU.mus=c.createGain();AU.mus.gain.value=1;const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=2600;AU.mus.connect(lp);lp.connect(AU.master);
  AU.fxg=c.createGain();AU.fxg.connect(AU.master);
  const b=c.createBuffer(1,c.sampleRate,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;AU.nb=b}
  if(AU.ctx.state==='suspended')AU.ctx.resume().catch(()=>{});return AU.ctx}catch(e){return null}}
const hz=m=>440*2**((m-69)/12);
function tone(f,t,dur,type,g,dest,att){const c=AU.ctx,o=c.createOscillator(),v=c.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(g,t+(att||.005));v.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(v);v.connect(dest);o.start(t);o.stop(t+dur+.05);return o}
function noise(t,dur,g,ft,ff,dest){const c=AU.ctx,s=c.createBufferSource(),f=c.createBiquadFilter(),v=c.createGain();s.buffer=AU.nb;f.type=ft;f.frequency.value=ff;v.gain.setValueAtTime(g,t);v.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(f);f.connect(v);v.connect(dest);s.start(t);s.stop(t+dur+.05)}
/* Nhạc nền buổi sáng tự soạn (không dùng nhạc có bản quyền) */
const EI=60/92/2,CH=[[60,64,67,71],[57,60,64,67],[62,65,69,72],[55,59,62,65]],BS=[48,45,50,43];
const MEL=[[76,0,79,81,0,79,76,0],[72,0,74,76,0,0,74,0],[77,0,76,74,0,72,74,0],[71,72,74,0,79,0,0,0]];
function stepMusic(st,t){const bar=st>>3,e=st&7,M=AU.mus;
  if(e===0)CH[bar].forEach(m=>tone(hz(m),t,EI*8.4,'triangle',.018,M,.3));
  if(e===0||e===5)tone(hz(BS[bar]),t,EI*2.5,'sine',.08,M,.02);
  if(e%2)noise(t,.03,.008,'highpass',8000,M);
  const n=MEL[bar][e];if(n&&(AU.cyc%2||e<6)){tone(hz(n),t,EI*1.8,'sine',.045,M,.01);tone(hz(n+12),t,EI*.6,'triangle',.008,M,.005)}}
function musicOn(){if(!AU.on.mus)return;if(AU.file){AU.file.play().catch(()=>{});return}
  const c=ac();if(!c||AU.timer)return;AU.next=c.currentTime+.1;
  AU.timer=setInterval(()=>{if(AU.next<c.currentTime)AU.next=c.currentTime+.05;while(AU.next<c.currentTime+.3){stepMusic(AU.step,AU.next);AU.next+=EI;AU.step=(AU.step+1)%32;if(!AU.step)AU.cyc++}},90)}
function musicOff(){clearInterval(AU.timer);AU.timer=null;if(AU.file)AU.file.pause()}
['pointerup','keydown'].forEach(ev=>document.addEventListener(ev,()=>{if(AU.on.mus)musicOn()},true));
document.addEventListener('visibilitychange',()=>{if(document.hidden){musicOff();if(AU.ctx)AU.ctx.suspend().catch(()=>{})}else if(AU.ctx){AU.ctx.resume().catch(()=>{})}});
function syncTog(){[['tmus','mus'],['tfx','fx']].forEach(([id,k])=>{const b=$('#'+id);b.setAttribute('aria-pressed',AU.on[k]);b.querySelector('b').textContent=AU.on[k]?'Bật':'Tắt'});syncSet()}
function syncSet(){$$('#msrc button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===(AU.file?'mine':'def'))));
  $('#mname').textContent=AU.file?'Đang phát: '+AU.fname.slice(0,40):'Nhạc nhẹ có sẵn của game. Muốn nghe nhạc riêng thì chọn "Nhạc của bạn".';
  $$('#oseg button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===ORI)));$$('.oripick button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.v===ORI)))}
$('#tmus').onclick=()=>{AU.on.mus=!AU.on.mus;LS.set('ah1-mus',AU.on.mus);AU.on.mus?musicOn():musicOff();syncTog()};
$('#tfx').onclick=()=>{AU.on.fx=!AU.on.fx;LS.set('ah1-fx',AU.on.fx);syncTog();blip()};
const setp=$('#setp'),tset=$('#tset');
const setOpen=o=>{setp.hidden=!o;tset.setAttribute('aria-expanded',String(o))};
tset.onclick=e=>{e.stopPropagation();blip();setOpen(setp.hidden)};
document.addEventListener('click',e=>{if(!setp.hidden&&!setp.contains(e.target)&&e.target!==tset)setOpen(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!setp.hidden){setOpen(false);tset.focus()}});
$$('#msrc button').forEach(b=>b.onclick=()=>{if(b.dataset.v==='mine'){$('#mfile').click();return}
  musicOff();if(AU.file){URL.revokeObjectURL(AU.file.src);AU.file=null;AU.fname=''}AU.on.mus=true;LS.set('ah1-mus',true);syncTog();musicOn()});
$$('#oseg button').forEach(b=>b.onclick=()=>setOri(b.dataset.v));
$('#orig').hidden=!PHONE;
$('#mfile').onchange=e=>{const f=e.target.files&&e.target.files[0];if(!f)return;musicOff();if(AU.file)URL.revokeObjectURL(AU.file.src);
  AU.file=new Audio(URL.createObjectURL(f));AU.file.loop=true;AU.file.volume=.55;AU.fname=f.name.replace(/\.[^.]+$/,'');AU.on.mus=true;LS.set('ah1-mus',true);syncTog();musicOn();e.target.value=''};
const fxc=()=>AU.on.fx?ac():null;
function good(){const c=fxc();if(!c)return;const t=c.currentTime+.01;[84,88,91,96].forEach((m,i)=>tone(hz(m),t+i*.07,.4,'sine',.1,AU.fxg))}
function bad(){const c=fxc();if(!c)return;const t=c.currentTime+.01;
  /* buzzer "è-è" */[[0,.22],[.26,.42]].forEach(([d,l])=>{tone(110,t+d,l,'sawtooth',.16,AU.fxg,.01);tone(116.5,t+d,l,'square',.07,AU.fxg,.01)});
  /* tiếng song sắt đập xuống */[.18,.3].forEach(d=>{noise(t+d,.35,.35,'bandpass',1800,AU.fxg);[523,1180,1730].forEach(f=>tone(f,t+d,.6,'triangle',.05,AU.fxg,.002))});
  /* trống trầm */tone(70,t+.18,.35,'sine',.3,AU.fxg,.005);
  if(AU.file&&!AU.file.paused){const v=AU.file.volume;AU.file.volume=v*.3;setTimeout(()=>{AU.file.volume=v},900)}}
function blip(){const c=fxc();if(!c)return;const t=c.currentTime+.01;tone(hz(79),t,.12,'sine',.07,AU.fxg);tone(hz(84),t+.08,.16,'sine',.07,AU.fxg)}
function fanfare(){const c=fxc();if(!c)return;const t=c.currentTime+.02;[[72,0],[76,.12],[79,.24],[84,.36],[79,.6]].forEach(([m,d])=>tone(hz(m),t+d,.3,'triangle',.09,AU.fxg));[72,76,79,84].forEach(m=>tone(hz(m),t+.72,1.3,'triangle',.05,AU.fxg,.02))}
function stamp(ok,n){if(ok){good();starBurst(n||1)}else{bad();jail();const b=$('#board');if(b){b.classList.remove('shake');void b.offsetWidth;b.classList.add('shake')}}}
/* Đúng: sao bay về ô sao trên thanh trên */
function starBurst(n){const t=$('#hsc');t.hidden=false;
  if(!RM){const p=document.createElement('div');p.className='plus';p.innerHTML='+'+n+' '+STARI;document.body.appendChild(p);setTimeout(()=>p.remove(),1000);
    const r=t.getBoundingClientRect(),tx=r.left+r.width/2,ty=r.top+r.height/2,cx=VW()/2,cy=VH()*.45,k0=Math.min(8,4+n);
    for(let k=0;k<k0;k++){const s=document.createElement('div');s.className='flystar';s.innerHTML=STARI;document.body.appendChild(s);const a=k/k0*6.283+Math.random()*.5,rr=60+Math.random()*50,mx=cx+Math.cos(a)*rr,my=cy+Math.sin(a)*rr;
      const an=s.animate([{transform:`translate(${cx}px,${cy}px) scale(.2)`,opacity:0},{transform:`translate(${mx}px,${my}px) scale(1.3) rotate(120deg)`,opacity:1,offset:.35},{transform:`translate(${tx}px,${ty}px) scale(.45) rotate(360deg)`,opacity:.9}],{duration:850+k*70,easing:'cubic-bezier(.3,.6,.35,1)'});an.onfinish=()=>s.remove()}}
  setTimeout(()=>{hud();t.classList.remove('pop');void t.offsetWidth;t.classList.add('pop')},RM?0:950)}
/* Sai: khung sắt sập xuống */
function jail(){const j=$('#jail');$('#jface').innerHTML=`<svg viewBox="14 4 132 132">${ME('worry')}</svg>`;j.classList.remove('go');void j.offsetWidth;if(!RM)j.classList.add('go')}
/* Pháo hoa tổng kết */
function fireworks(ms){if(RM)return;const c=$('#fw'),x=c.getContext('2d');c.hidden=false;const dpr=Math.min(2,devicePixelRatio||1);c.width=VW()*dpr;c.height=VH()*dpr;x.scale(dpr,dpr);
  const P=[],cols=['#ff8fbd','#ffd36e','#9d8bea','#7fdcb3','#8fd0ff','#fff'],t0=performance.now();let last=0;
  const boom=()=>{const bx=VW()*(.15+Math.random()*.7),by=VH()*(.12+Math.random()*.35),col=pick(cols);for(let i=0;i<46;i++){const a=i/46*6.283,v=2+Math.random()*3.2;P.push({x:bx,y:by,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:1,c:Math.random()<.25?'#fff':col})}};
  const f=now=>{if(now-last>380&&now-t0<ms-900){boom();last=now}x.clearRect(0,0,VW(),VH());
    for(let i=P.length-1;i>=0;i--){const p=P[i];p.x+=p.vx;p.y+=p.vy;p.vy+=.05;p.vx*=.985;p.l-=.013;if(p.l<=0){P.splice(i,1);continue}x.globalAlpha=Math.max(0,p.l);x.fillStyle=p.c;x.fillRect(p.x-2,p.y-2,4,4)}
    x.globalAlpha=1;if(now-t0<ms||P.length)requestAnimationFrame(f);else c.hidden=true};requestAnimationFrame(f);
  const ctx=fxc();if(ctx){for(let k=0;k<6;k++)noise(ctx.currentTime+.1+k*.42,.5,.06,'bandpass',900+k*120,AU.fxg)}}

/* ---------- Nền thành phố pixel pastel ---------- */
const CT={c:$('#city'),W:0,H:180,sky:null,bld:null,stars:[],wins:[],ants:[],clouds:[],t:0,shoot:null,timer:null};
function cityBuild(){
  const H=CT.H,W=Math.max(200,Math.ceil(H*VW()/Math.max(1,VH())));CT.W=W;CT.c.width=W;CT.c.height=H;
  let sd=7;const r=()=>(sd=sd*16807%2147483647)/2147483647;
  const mk=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;return c};
  CT.sky=mk();let x=CT.sky.getContext('2d');
  const stops=[[0,[96,82,170]],[.42,[176,138,214]],[.7,[245,166,200]],[.88,[255,205,190]],[1,[255,226,206]]];
  const col=p=>{for(let i=1;i<stops.length;i++)if(p<=stops[i][0]){const [a,ca]=stops[i-1],[b,cb]=stops[i],k=(p-a)/(b-a);return ca.map((v,j)=>Math.round(v+(cb[j]-v)*k))}return stops[stops.length-1][1]};
  for(let y=0;y<H;y++){const c=col(y/H);x.fillStyle=`rgb(${c})`;x.fillRect(0,y,W,1);if(y%4===2){const c2=col(Math.min(1,(y+3)/H));x.fillStyle=`rgb(${c2})`;for(let i=(y>>2)%2;i<W;i+=2)x.fillRect(i,y,1,1)}}
  const mx=Math.round(W*.66),my=58;
  [[30,'rgba(255,240,246,.18)'],[23,'rgba(255,240,246,.25)'],[17,'#fff6dc']].forEach(([rr,f])=>{x.fillStyle=f;for(let yy=-rr;yy<=rr;yy++){const w=Math.round(Math.sqrt(rr*rr-yy*yy));x.fillRect(mx-w,my+yy,w*2,1)}});
  x.fillStyle='#ffeab8';x.fillRect(mx-6,my-4,4,3);x.fillRect(mx+4,my+5,3,2);
  CT.stars=Array.from({length:Math.round(W/3.2)},()=>({x:Math.floor(r()*W),y:Math.floor(r()*H*.52),p:r()*6.28,s:r()<.12?2:1}));
  CT.bld=mk();x=CT.bld.getContext('2d');CT.wins=[];CT.ants=[];
  const layers=[{c:'#b9a3e3',h:[45,85],w:[10,22],base:H-22,win:0},{c:'#8a73c8',h:[30,70],w:[12,26],base:H-10,win:.25},{c:'#5b4b9a',h:[22,60],w:[14,30],base:H,win:.45}];
  layers.forEach((L,li)=>{for(let bx=-4;bx<W;){const w=Math.round(L.w[0]+r()*(L.w[1]-L.w[0])),h=Math.round(L.h[0]+r()*(L.h[1]-L.h[0])),top=L.base-h;
    x.fillStyle=L.c;x.fillRect(bx,top,w,H-top);
    if(r()<.35){x.fillRect(bx+2,top-3,w-4,3)}
    if(r()<.22){const ax=bx+Math.floor(w/2);x.fillRect(ax,top-10,1,10);CT.ants.push({x:ax,y:top-11,p:r()*6})}
    if(L.win){for(let wy=top+3;wy<H-3;wy+=4)for(let wx=bx+2;wx<bx+w-2;wx+=3){if(r()<L.win)CT.wins.push({x:wx,y:wy,c:pick(['#ffe9a8','#ffd0e4','#c4ecff','#fff4d6']),on:r()<.75,l:li})}}
    bx+=w+Math.round(r()*3)}});
  CT.clouds=Array.from({length:4},(_,i)=>({x:r()*W,y:18+i*16+r()*10,w:18+r()*26,v:.06+r()*.08}));
}
function cityDraw(){const W=CT.W,H=CT.H,x=CT.c.getContext('2d'),t=CT.t;
  x.drawImage(CT.sky,0,0);
  CT.stars.forEach(s=>{const a=.45+.55*Math.sin(t*.35+s.p);if(a<.2)return;x.fillStyle=`rgba(255,250,240,${a.toFixed(2)})`;x.fillRect(s.x,s.y,s.s,s.s)});
  if(CT.shoot){const s=CT.shoot;for(let k=0;k<6;k++){x.fillStyle=`rgba(255,255,255,${(1-k/6).toFixed(2)})`;x.fillRect(Math.round(s.x-k*2),Math.round(s.y-k),2,1)}s.x+=4;s.y+=2;if(s.x>W||s.y>H*.5)CT.shoot=null}
  else if(Math.random()<.006)CT.shoot={x:Math.random()*W*.6,y:Math.random()*30};
  x.fillStyle='rgba(255,214,232,.85)';CT.clouds.forEach(c=>{c.x+=c.v;if(c.x>W+40)c.x=-c.w-10;const cx=Math.round(c.x),cy=Math.round(c.y);x.fillRect(cx,cy,Math.round(c.w),3);x.fillRect(cx+4,cy-2,Math.round(c.w*.5),2);x.fillRect(cx+2,cy+3,Math.round(c.w-6),1)});
  x.drawImage(CT.bld,0,0);
  if(Math.random()<.9)for(let k=0;k<3;k++){const w=pick(CT.wins);if(w)w.on=!w.on}
  CT.wins.forEach(w=>{if(!w.on)return;x.fillStyle=w.c;x.fillRect(w.x,w.y,w.l===2?2:1,2)});
  CT.ants.forEach(a=>{if(Math.sin(t*.8+a.p)>.2){x.fillStyle='#ff7fb0';x.fillRect(a.x-1,a.y,2,2)}});
  CT.t++}
function cityStart(){cityBuild();cityDraw();clearInterval(CT.timer);if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  CT.timer=setInterval(()=>{if(!document.hidden)cityDraw()},125)}
let rzT;addEventListener('resize',()=>{clearTimeout(rzT);rzT=setTimeout(()=>{cityBuild();cityDraw()},200)});

/* ---------- Mascot: Sếp Đẹp (em bé mặc vest, thiết kế riêng) ---------- */
function KID(u){u=u||'k';return `<svg class="kid" id="kid" data-mood="idle" viewBox="0 0 160 192" role="img" aria-label="${SNAME}, em bé mặc vest dẫn đường">
<defs><radialGradient id="${u}sk" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#ffeadc"/><stop offset="1" stop-color="#ffc9ad"/></radialGradient>
<linearGradient id="${u}su" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6e5ca6"/><stop offset="1" stop-color="#4b3d80"/></linearGradient></defs>
<ellipse cx="80" cy="185" rx="46" ry="6" fill="rgba(58,47,91,.28)"/>
<rect x="60" y="158" width="16" height="22" rx="6" fill="#3a2f5b"/><rect x="84" y="158" width="16" height="22" rx="6" fill="#3a2f5b"/>
<ellipse cx="66" cy="180" rx="13" ry="6" fill="#2a2140"/><ellipse cx="94" cy="180" rx="13" ry="6" fill="#2a2140"/>
<path d="M42 130Q42 112 62 108H98Q118 112 118 130L120 164Q80 174 40 164Z" fill="url(#${u}su)"/>
<path d="M67 108L80 136L93 108Z" fill="#fff"/>
<path d="M66 108L74 134L60 121Z" fill="#3e3270"/><path d="M94 108L86 134L100 121Z" fill="#3e3270"/>
<path d="M76 111H84L83 116L87 131L80 139L73 131L77 116Z" fill="#ff8fbd"/><rect x="76" y="110" width="8" height="6" rx="2" fill="#e2558f"/>
<circle cx="80" cy="148" r="2.4" fill="#ffd3e4"/><circle cx="80" cy="157" r="2.4" fill="#ffd3e4"/>
<path d="M44 118Q28 130 32 150Q40 156 46 150Q44 136 54 128Z" fill="url(#${u}su)"/><circle cx="37" cy="152" r="8.5" fill="url(#${u}sk)"/>
<g transform="rotate(12 124 140)"><rect x="110" y="124" width="28" height="36" rx="4" fill="#fff" stroke="#3a2f5b" stroke-width="2.4"/><rect x="117" y="120" width="14" height="7" rx="2" fill="#e2558f"/><path d="M115 136h18M115 143h18M115 150h11" stroke="#b9a3e3" stroke-width="2.4"/></g>
<path d="M116 118Q130 128 128 146Q122 152 116 148Q118 136 106 128Z" fill="url(#${u}su)"/><circle cx="122" cy="148" r="8.5" fill="url(#${u}sk)"/>
<circle cx="30" cy="70" r="11" fill="#ffc9ad"/><circle cx="30" cy="70" r="5.5" fill="#f4ab90"/><circle cx="130" cy="70" r="11" fill="#ffc9ad"/><circle cx="130" cy="70" r="5.5" fill="#f4ab90"/>
<circle cx="80" cy="66" r="51" fill="url(#${u}sk)"/>
<path d="M46 34Q60 20 80 18" stroke="rgba(255,255,255,.7)" stroke-width="4" fill="none" stroke-linecap="round"/>
<path d="M74 19Q78 6 90 10Q99 15 92 23Q86 27 83 21Q82 16 88 16" stroke="#7a4b2f" stroke-width="4.5" fill="none" stroke-linecap="round"/>
<path d="M66 20Q68 13 72 16" stroke="#7a4b2f" stroke-width="3.5" fill="none" stroke-linecap="round"/>
<ellipse cx="50" cy="86" rx="10" ry="6" fill="#ff9cc4" opacity=".55"/><ellipse cx="110" cy="86" rx="10" ry="6" fill="#ff9cc4" opacity=".55"/>
<g data-m="idle worry"><ellipse cx="62" cy="68" rx="8" ry="10" fill="#3a2f5b"/><ellipse cx="98" cy="68" rx="8" ry="10" fill="#3a2f5b"/><circle cx="65" cy="64" r="3" fill="#fff"/><circle cx="101" cy="64" r="3" fill="#fff"/><circle cx="60" cy="72" r="1.4" fill="#fff"/><circle cx="96" cy="72" r="1.4" fill="#fff"/></g>
<g data-m="happy" stroke="#3a2f5b" stroke-width="4.5" fill="none" stroke-linecap="round"><path d="M53 70Q62 58 71 70"/><path d="M89 70Q98 58 107 70"/></g>
<g data-m="think"><ellipse cx="65" cy="65" rx="7" ry="9" fill="#3a2f5b"/><ellipse cx="101" cy="65" rx="7" ry="9" fill="#3a2f5b"/><circle cx="68" cy="61" r="2.6" fill="#fff"/><circle cx="104" cy="61" r="2.6" fill="#fff"/><path d="M90 48L108 44" stroke="#7a4b2f" stroke-width="3.5" stroke-linecap="round"/><circle cx="132" cy="28" r="4" fill="#fff" stroke="#3a2f5b" stroke-width="2"/><circle cx="142" cy="16" r="6" fill="#fff" stroke="#3a2f5b" stroke-width="2"/></g>
<g data-m="wow"><circle cx="62" cy="67" r="12" fill="#fff" stroke="#3a2f5b" stroke-width="2.5"/><circle cx="98" cy="67" r="12" fill="#fff" stroke="#3a2f5b" stroke-width="2.5"/><circle cx="62" cy="68" r="6" fill="#3a2f5b"/><circle cx="98" cy="68" r="6" fill="#3a2f5b"/><circle cx="64" cy="65" r="2" fill="#fff"/><circle cx="100" cy="65" r="2" fill="#fff"/></g>
<g data-m="worry"><path d="M50 52L70 46M110 52L90 46" stroke="#7a4b2f" stroke-width="3.5" stroke-linecap="round"/><path d="M128 36C124 44 124 48 128 48C132 48 132 44 128 36Z" fill="#9fd8ff"/></g>
<g data-m="cool"><rect x="46" y="56" width="32" height="22" rx="9" fill="#3a2f5b"/><rect x="82" y="56" width="32" height="22" rx="9" fill="#3a2f5b"/><path d="M78 63H82M46 62L34 58M114 62L126 58" stroke="#3a2f5b" stroke-width="4"/><path d="M52 62L60 60M88 62L96 60" stroke="#ff9cc4" stroke-width="3" stroke-linecap="round"/></g>
<g data-m="proud"><ellipse cx="62" cy="70" rx="8" ry="7" fill="#3a2f5b"/><ellipse cx="98" cy="70" rx="8" ry="7" fill="#3a2f5b"/><path d="M52 66Q62 60 72 66L72 62H52Z" fill="#ffd2bb"/><path d="M88 66Q98 60 108 66L108 62H88Z" fill="#ffd2bb"/><path d="M52 66Q62 61 72 66M88 66Q98 61 108 66" stroke="#3a2f5b" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M136 40l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#ffd36e"/></g>
<path data-m="idle" d="M71 92Q80 100 89 92" stroke="#3a2f5b" stroke-width="3.6" fill="none" stroke-linecap="round"/>
<g data-m="happy"><path d="M67 89Q80 108 93 89Z" fill="#c93f73"/><path d="M74 99Q80 95 86 99Q80 104 74 99Z" fill="#ff9cc4"/></g>
<path data-m="think" d="M73 95L87 92" stroke="#3a2f5b" stroke-width="3.6" stroke-linecap="round"/>
<ellipse data-m="wow" cx="80" cy="97" rx="6.5" ry="8.5" fill="#c93f73"/>
<path data-m="worry" d="M69 97q5-5 11 0t11 0" stroke="#3a2f5b" stroke-width="3.4" fill="none" stroke-linecap="round"/>
<path data-m="cool proud" d="M70 94Q83 101 91 89" stroke="#3a2f5b" stroke-width="3.6" fill="none" stroke-linecap="round"/>
</svg>`}
function say(html,mood){const b=$('#bubble'),k=$('#kid');if(b)b.innerHTML=html;if(k){k.dataset.mood=mood||'idle';k.classList.remove('hop');void k.getBoundingClientRect();k.classList.add('hop')}}

/* ---------- Nhân vật chibi: người chơi (nam / nữ) và chị Mai (áo vest đen) ---------- */
const OL='#2b2233',SK='#ffe2cc',SW=`stroke="${OL}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
function eyesM(kind,mood){const lash=kind==='mai',ic=lash?'#4a3a44':OL;
  const open=(cx)=>`<ellipse cx="${cx}" cy="91" rx="${lash?6.5:6.8}" ry="${lash?8:8.8}" fill="${ic}"/>${lash?`<circle cx="${cx}" cy="92" r="3.3" fill="#7d6672"/>`:''}<circle cx="${cx+2.6}" cy="87" r="2.8" fill="#fff"/><circle cx="${cx-2.2}" cy="94.5" r="1.4" fill="#fff"/>${lash?`<path d="M${cx-9} 85Q${cx} 79 ${cx+9} 84M${cx+8} 84l3-2" stroke="${OL}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`:''}`;
  const arc=(cx)=>`<path d="M${cx-7} 93Q${cx} 84 ${cx+7} 93" stroke="${OL}" stroke-width="3.4" fill="none" stroke-linecap="round"/>`;
  const L=mood==='happy'?arc(63):open(63),R=mood==='happy'||mood==='wink'?arc(97):open(97);
  const brow={worry:'M54 74L70 70M90 70L106 74',cross:'M54 70L70 75M90 75L106 70',busy:'M55 72L70 73M90 73L105 72'}[mood];
  const bc=kind==='mai'?'#1d1820':kind==='f'?'#6a4128':'#5a3a26';
  return L+R+(brow?`<path d="${brow}" stroke="${bc}" stroke-width="3.4" fill="none" stroke-linecap="round"/>`:'')}
function mouthM(mood){return {smile:`<path d="M72 109Q80 115 88 109" stroke="${OL}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  happy:`<path d="M71 106Q80 120 89 106Z" fill="#c94a6a" ${SW}/>`,wink:`<path d="M72 106Q80 118 88 106Z" fill="#c94a6a" ${SW}/>`,
  busy:`<path d="M75 111H85" stroke="${OL}" stroke-width="3" stroke-linecap="round"/>`,cross:`<path d="M73 113Q80 107 87 113" stroke="${OL}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  worry:`<path d="M71 112q4.5-4 9 0t9 0" stroke="${OL}" stroke-width="3" fill="none" stroke-linecap="round"/>`}[mood]||''}
const blush='<ellipse cx="49" cy="106" rx="8" ry="4.5" fill="#ffadc0" opacity=".75"/><ellipse cx="111" cy="106" rx="8" ry="4.5" fill="#ffadc0" opacity=".75"/>';
const glassRound=`<g fill="rgba(255,255,255,.22)" stroke="${OL}" stroke-width="3"><circle cx="63" cy="91" r="15"/><circle cx="97" cy="91" r="15"/></g><path d="M78 90Q80 87 82 90M48 89L39 86M112 89L121 86" stroke="${OL}" stroke-width="3" fill="none" stroke-linecap="round"/>`;
const glassGold=`<g fill="rgba(255,255,255,.18)" stroke="#c99a4e" stroke-width="2.8"><ellipse cx="63" cy="92" rx="16" ry="11.5"/><ellipse cx="97" cy="92" rx="16" ry="11.5"/></g><path d="M79 91Q80 88 81 91M47 90L38 87M113 90L122 87" stroke="#c99a4e" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
function CHIBI(kind,mood){mood=mood||'smile';let b='',h='';
  if(kind==='m'){
    b=`<path d="M60 184h16v26h-16zM84 184h16v26h-16z" fill="#5d5866" ${SW}/><ellipse cx="66" cy="212" rx="12" ry="6" fill="#7a4a2e" ${SW}/><ellipse cx="94" cy="212" rx="12" ry="6" fill="#7a4a2e" ${SW}/>
    <path d="M50 126Q38 142 41 172L51 172Q51 150 58 136Z" fill="#fff" ${SW}/><path d="M110 126Q122 142 119 172L109 172Q109 150 102 136Z" fill="#fff" ${SW}/>
    <path d="M52 124Q56 117 67 116H93Q104 117 108 124L110 188H50Z" fill="#fff" ${SW}/><path d="M50 177H110V190H50Z" fill="#5d5866" ${SW}/><rect x="74" y="176" width="12" height="7" rx="2" fill="#c9c3d6" stroke="${OL}" stroke-width="2"/>
    <path d="M67 116L80 128L93 116" fill="none" ${SW}/><path d="M77 122H83L85.5 158L80 165L74.5 158Z" fill="#4a4453" ${SW}/><path d="M76 117H84L82.5 124H77.5Z" fill="#4a4453" ${SW}/>
    <circle cx="46" cy="174" r="6.5" fill="${SK}" ${SW}/><circle cx="114" cy="174" r="6.5" fill="${SK}" ${SW}/>`;
    h=`<ellipse cx="37" cy="92" rx="7" ry="9" fill="${SK}" ${SW}/><ellipse cx="123" cy="92" rx="7" ry="9" fill="${SK}" ${SW}/><ellipse cx="80" cy="83" rx="45" ry="42" fill="${SK}" ${SW}/>
    <path d="M34 88C28 40 58 22 84 24C116 26 134 50 126 88C122 70 114 60 104 54C98 64 82 66 68 58C60 68 46 72 34 88Z" fill="#6b4630" ${SW}/><path d="M80 25C88 13 104 14 108 24" fill="#6b4630" ${SW}/>
    <ellipse cx="60" cy="38" rx="6" ry="3.2" fill="#c8915f"/><ellipse cx="81" cy="31" rx="5" ry="2.8" fill="#c8915f"/><ellipse cx="102" cy="37" rx="6" ry="3.2" fill="#c8915f"/><ellipse cx="114" cy="52" rx="3.5" ry="2.4" fill="#c8915f"/>`}
  else if(kind==='f'){
    b=`<path d="M64 184h10v24h-10zM86 184h10v24h-10z" fill="${SK}" ${SW}/><ellipse cx="68" cy="210" rx="11" ry="5.5" fill="#7a4a2e" ${SW}/><ellipse cx="92" cy="210" rx="11" ry="5.5" fill="#7a4a2e" ${SW}/>
    <path d="M53 164H107L114 190H46Z" fill="#7d7a88" ${SW}/><path d="M60 166L56 189M73 166L71 189M87 166L89 189M100 166L104 189M50 177H110" stroke="#5c5967" stroke-width="2"/>
    <path d="M51 126Q39 142 42 170L52 170Q52 150 59 136Z" fill="#c9a27c" ${SW}/><path d="M109 126Q121 142 118 170L108 170Q108 150 101 136Z" fill="#c9a27c" ${SW}/>
    <path d="M54 124Q58 117 68 116H92Q102 117 106 124L108 168H52Z" fill="#fff" ${SW}/><path d="M54 124Q58 117 68 116L75 168H52Z" fill="#c9a27c" ${SW}/><path d="M106 124Q102 117 92 116L85 168H108Z" fill="#c9a27c" ${SW}/>
    <path d="M73 120L80 126L87 120L87 128L80 126L73 128Z" fill="#fff" ${SW}/><circle cx="80" cy="140" r="2" fill="${OL}"/><circle cx="80" cy="152" r="2" fill="${OL}"/>
    <rect x="104" y="144" width="18" height="24" rx="2" transform="rotate(-8 113 156)" fill="#8e3d3d" ${SW}/>
    <circle cx="47" cy="172" r="6.5" fill="${SK}" ${SW}/><circle cx="113" cy="170" r="6.5" fill="${SK}" ${SW}/>`;
    h=`<circle cx="80" cy="20" r="16" fill="#7a4e33" ${SW}/><path d="M30 96C24 46 52 26 80 26C108 26 136 46 130 96C132 110 130 120 126 126L112 122H48L34 126C30 120 28 110 30 96Z" fill="#7a4e33" ${SW}/>
    <ellipse cx="80" cy="84" rx="44" ry="41" fill="${SK}" ${SW}/>
    <path d="M36 86C36 48 60 34 80 36C100 34 124 48 124 86C116 68 102 58 86 56L80 64L74 56C58 58 44 68 36 86Z" fill="#7a4e33" ${SW}/>
    <ellipse cx="74" cy="14" rx="4" ry="2.4" fill="#c8915f"/><ellipse cx="58" cy="42" rx="5" ry="2.8" fill="#c8915f"/><ellipse cx="104" cy="44" rx="5" ry="2.8" fill="#c8915f"/>`}
  else{ /* chị Mai */
    b=`<path d="M53 182H107L104 210H85L80 192L75 210H56Z" fill="#2a2630" ${SW}/><ellipse cx="66" cy="212" rx="11" ry="5" fill="#141118" ${SW}/><ellipse cx="94" cy="212" rx="11" ry="5" fill="#141118" ${SW}/>
    <path d="M50 126Q38 142 41 172L51 172Q51 150 58 136Z" fill="#2a2630" ${SW}/><path d="M110 126Q122 142 119 168L108 170Q108 150 102 136Z" fill="#2a2630" ${SW}/>
    <path d="M50 124Q54 117 66 116H94Q106 117 110 124L114 186H46Z" fill="#2a2630" ${SW}/><path d="M57 126V184M64 121V184M96 121V184M103 126V184" stroke="#5a5463" stroke-width="1.3"/>
    <path d="M67 116L80 148L93 116Z" fill="#fff" ${SW}/><path d="M74 128L80 144L86 128Q80 132 74 128Z" fill="#2e3a55"/>
    <path d="M66 116L80 152L69 134L61 129Z" fill="#35303c" ${SW}/><path d="M94 116L80 152L91 134L99 129Z" fill="#35303c" ${SW}/>
    <circle cx="46" cy="174" r="6.5" fill="${SK}" ${SW}/>`;
    h=`<path d="M30 100C22 50 50 22 82 22C114 22 140 48 132 98C130 110 124 116 118 116H42C36 116 32 110 30 100Z" fill="#1d1820" ${SW}/>
    <circle cx="104" cy="22" r="12" fill="#1d1820" ${SW}/><circle cx="119" cy="34" r="10" fill="#1d1820" ${SW}/><circle cx="90" cy="16" r="9" fill="#1d1820" ${SW}/>
    <path d="M34 98C25 106 29 120 38 120C33 128 41 136 48 130" fill="none" stroke="#1d1820" stroke-width="8" stroke-linecap="round"/>
    <ellipse cx="37" cy="93" rx="7" ry="9" fill="${SK}" ${SW}/><ellipse cx="123" cy="93" rx="7" ry="9" fill="${SK}" ${SW}/>
    <circle cx="37" cy="106" r="5.5" fill="none" stroke="#d6a74f" stroke-width="2.8"/><circle cx="123" cy="106" r="5.5" fill="none" stroke="#d6a74f" stroke-width="2.8"/>
    <ellipse cx="80" cy="84" rx="44" ry="41" fill="${SK}" ${SW}/>
    <path d="M34 90C30 46 62 28 90 32C118 36 132 60 126 90C120 66 104 54 84 52C64 52 46 66 34 90Z" fill="#1d1820" ${SW}/>
    <path d="M56 46C68 39 84 37 98 40M104 46C112 52 118 60 120 70" stroke="#4b4352" stroke-width="3" fill="none" stroke-linecap="round"/>`}
  return `<g>${b}${h}${blush}${eyesM(kind,mood)}${mouthM(mood)}${kind==='mai'?glassGold:glassRound}</g>`}
const GEN=()=>ST&&ST.profile&&ST.profile.gender==='f'?'f':'m';
function MAI(mood){return CHIBI('mai',mood)}
function ME(mood,g){return CHIBI(g||GEN(),mood||'smile')}
const avatar=g=>`<svg viewBox="14 4 132 132" aria-hidden="true">${g}</svg>`;
const fullfig=g=>`<svg viewBox="22 0 116 222" aria-hidden="true">${g}</svg>`;

/* ---------- Biểu tượng ---------- */
const I=(b)=>`<svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="#3a2f5b" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round">${b}</svg>`;
const ICON={
 mail:I('<rect x="8" y="16" width="48" height="34" rx="6" fill="#fff6cf"/><path d="M10 19l22 17 22-17"/>'),
 lock:I('<rect x="14" y="28" width="36" height="26" rx="6" fill="#ffd3e4"/><path d="M22 28v-8a10 10 0 0120 0v8"/><circle cx="32" cy="41" r="3" fill="#3a2f5b"/>'),
 inv:I('<path d="M16 8h24l10 10v38H16z" fill="#fff"/><path d="M22 26h20M22 34h20M22 42h12" stroke="#9d8bea"/>'),
 search:I('<circle cx="28" cy="28" r="15" fill="#d5ecff"/><path d="M39 39l14 14" stroke-width="6"/>'),
 cash:I('<rect x="8" y="18" width="48" height="28" rx="5" fill="#d2f4e3"/><circle cx="32" cy="32" r="7"/>'),
 sign:I('<path d="M10 46c8-18 12 6 18-6s10-14 12 2 8-8 14-4" stroke="#e2558f"/><path d="M10 54h44"/>'),
 bank:I('<path d="M8 24L32 10l24 14z" fill="#fff1bd"/><path d="M16 28v18M26 28v18M38 28v18M48 28v18"/><path d="M8 52h48"/>'),
 cheque:I('<rect x="6" y="18" width="52" height="28" rx="4" fill="#e4dcff"/><path d="M14 30h20M14 38h12M40 38h10"/>'),
 tax:I('<path d="M16 8h32v48l-6-4-5 4-5-4-5 4-5-4-6 4z" fill="#ffe0cc"/><path d="M24 22l16 16M25 37h0M39 23h0" stroke-width="5"/>'),
 vat:I('<circle cx="32" cy="32" r="22" fill="#d2f4e3"/><text x="32" y="38" text-anchor="middle" font-size="16" font-weight="800" fill="#3a2f5b" stroke="none" font-family="sans-serif">VAT</text>'),
 read:I('<path d="M8 14h20a6 6 0 016 6v32a5 5 0 00-5-5H8zM56 14H36a6 6 0 00-6 6v32a5 5 0 015-5h21z" fill="#fff"/>'),
 tap:I('<path d="M24 30V12a4 4 0 018 0v16l14 4a5 5 0 014 6l-4 16H28L16 38a4 4 0 016-5l2 2" fill="#fff"/>'),
 q:I('<circle cx="32" cy="32" r="22" fill="#fff1bd"/><path d="M25 25a7 7 0 1110 7c-2 1-3 3-3 5"/><circle cx="32" cy="45" r="1.5" fill="#3a2f5b"/>'),
 gift:I('<rect x="10" y="26" width="44" height="28" rx="4" fill="#ffd3e4"/><path d="M32 26v28M10 34h44M32 26c-8-12-18-4-10 0h10c8-4-2-12-10 0"/>'),
 chart:I('<path d="M10 54h46"/><rect x="14" y="34" width="9" height="20" fill="#e4dcff"/><rect x="28" y="22" width="9" height="32" fill="#ffd3e4"/><rect x="42" y="12" width="9" height="42" fill="#d2f4e3"/>')
};
const PEN=I('<path d="M12 52l4-14 26-26 10 10-26 26z" fill="#fff1bd"/><path d="M36 18l10 10"/>');
const steps=list=>`<div class="steps">${list.map(([ic,t],k)=>`<div><i>${ic?ICON[ic]:k+1}</i><span>${t}</span></div>`).join('')}</div>`;
function FACE(k){const m=['M22 46Q32 38 42 46','M22 44Q32 40 42 44','M22 43H42','M22 41Q32 48 42 41','M20 39Q32 54 44 39Z'][k],f=['#e4dcff','#d5ecff','#fff1bd','#ffe0cc','#ffd3e4'][k];
  return `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="26" fill="${f}" stroke="#3a2f5b" stroke-width="3"/><circle cx="23" cy="28" r="3.5" fill="#3a2f5b"/><circle cx="41" cy="28" r="3.5" fill="#3a2f5b"/><path d="${m}" stroke="#3a2f5b" stroke-width="3.5" fill="${k===4?'#c93f73':'none'}" stroke-linecap="round"/></svg>`}

/* ---------- Bản đồ gấp nếp ---------- */
function mapSVG(W,H,pts,seed){let sd=seed||5;const r=()=>(sd=sd*16807%2147483647)/2147483647;
  const m=Math.round(Math.min(W,H)*.035),e=Math.round(H*.035),n=4,xs=Array.from({length:n+1},(_,i)=>m+(W-2*m)*i/n);
  const top=xs.map((x,i)=>[x,m+(i%2?0:e)]),bot=xs.map((x,i)=>[x,H-m-(i%2?e:0)]);
  const poly=[...top,...bot.slice().reverse()].map(p=>p.map(Math.round).join(',')).join(' ');
  let s=`<defs><clipPath id="mclip${seed}"><polygon points="${poly}"/></clipPath></defs><polygon points="${poly}" fill="#f2b3cd" transform="translate(${m*.4},${m*.55})"/>`;
  for(let i=0;i<n;i++){const p=[top[i],top[i+1],bot[i+1],bot[i]].map(q=>q.map(Math.round).join(',')).join(' ');s+=`<polygon points="${p}" fill="${i%2?'#fbd7e6':'#ffe8f1'}"/>`}
  s+=`<g clip-path="url(#mclip${seed})">`;
  for(let k=0;k<7;k++){const x=r()*W,y=r()*H;s+=`<rect x="${Math.round(x)}" y="${Math.round(y)}" width="${Math.round(W*.06+r()*W*.08)}" height="${Math.round(H*.07+r()*H*.1)}" rx="6" fill="${k%3?'#ffd0e2':'#dcebb8'}" opacity=".9"/>`}
  for(let k=0;k<9;k++){const y=r()*H,x=r()*W;s+=`<path d="M0 ${Math.round(y)}Q${Math.round(W*.5)} ${Math.round(y+(r()-.5)*H*.3)} ${W} ${Math.round(y+(r()-.5)*H*.2)}" stroke="#fff" stroke-width="${k%2?6:10}" fill="none" opacity=".85"/><path d="M${Math.round(x)} 0L${Math.round(x+(r()-.5)*W*.2)} ${H}" stroke="#fff" stroke-width="${k%2?5:8}" opacity=".8"/>`}
  const rx=W*(.35+r()*.3);s+=`<path d="M${Math.round(rx)} 0C${Math.round(rx-W*.08)} ${Math.round(H*.3)} ${Math.round(rx+W*.1)} ${Math.round(H*.55)} ${Math.round(rx-W*.02)} ${H}" stroke="#a9d8f3" stroke-width="${Math.round(Math.min(W,H)*.045)}" fill="none" opacity=".9"/>`;
  s+='</g>';
  xs.slice(1,-1).forEach((x,i)=>s+=`<line x1="${Math.round(x)}" y1="${top[i+1][1]}" x2="${Math.round(x)}" y2="${bot[i+1][1]}" stroke="#eeb2cc" stroke-width="2"/>`);
  s+=`<polygon points="${poly}" fill="none" stroke="#3a2f5b" stroke-width="5" stroke-linejoin="round"/>`;
  if(pts&&pts.length>1){let d=`M${pts[0][0]} ${pts[0][1]}`;for(let i=0;i<pts.length-1;i++){const p0=pts[i-1]||pts[i],p1=pts[i],p2=pts[i+1],p3=pts[i+2]||p2;
      d+=` C${(p1[0]+(p2[0]-p0[0])/6).toFixed(1)} ${(p1[1]+(p2[1]-p0[1])/6).toFixed(1)} ${(p2[0]-(p3[0]-p1[0])/6).toFixed(1)} ${(p2[1]-(p3[1]-p1[1])/6).toFixed(1)} ${p2[0]} ${p2[1]}`}
    s+=`<path d="${d}" stroke="#fff" stroke-width="13" fill="none" stroke-linecap="round" opacity=".9"/><path d="${d}" stroke="#e2558f" stroke-width="6" fill="none" stroke-dasharray="16 13" stroke-linecap="round"/>`}
  return s}
const HEART='<svg viewBox="0 0 40 40" width="30" height="30" aria-hidden="true"><path d="M20 35C8 26 3 19 4 12c1-6 9-9 16-2 7-7 15-4 16 2 1 7-4 14-16 23z" fill="#ff8fbd" stroke="#3a2f5b" stroke-width="3"/></svg>';
const PINI='<svg viewBox="0 0 40 40" width="30" height="30" aria-hidden="true"><path d="M20 37C10 25 7 19 7 14a13 13 0 0126 0c0 5-3 11-13 23z" fill="#e2558f" stroke="#3a2f5b" stroke-width="3"/><circle cx="20" cy="14" r="5" fill="#fff"/></svg>';
const STARI='<svg viewBox="0 0 40 40" width="30" height="30" aria-hidden="true"><path d="M20 4l5 10 11 2-8 8 2 11-10-5-10 5 2-11-8-8 11-2z" fill="#ffd36e" stroke="#3a2f5b" stroke-width="3" stroke-linejoin="round"/></svg>';
function mapLayout(n,narrow){/* toạ độ % các trạm, chạy zigzag */
  return Array.from({length:n},(_,i)=>{const t=i/(n-1);return narrow?[i%2?68:32,8+t*84]:[8+t*84,i%2?32:66]})}

/* ---------- Khung màn ---------- */
function shell(){if(!$('#board')){view.innerHTML=`<div class="stage gut"><aside class="guide"><div class="bubble" id="bubble" aria-live="polite"></div>${KID('g')}<span class="kname">${SNAME}</span></aside><section class="board" id="board"></section></div>`}const b=$('#board');b.classList.remove('shake');toTop();return b}
function hud(){const on=!!(ST&&ST.profile.year>=0);$('#hid').hidden=!on;if(on)$('#pidv').textContent=ST.pid;
  $('#hsc').hidden=!(ST&&Object.keys(ST.lv).length);$('#score').textContent=stars()}
const stars=()=>ST?Object.values(ST.lv).reduce((s,l)=>s+(l.done?l.score||0:0),0)+(LV?LV.score:0):0;
/* Nút quay lại ở đầu mỗi màn; warn = bấm 2 lần mới thoát */
function back(b,fn,warn){b.insertAdjacentHTML('afterbegin','<button type="button" class="back" id="bkk">‹ Quay lại</button>');const x=$('#bkk');
  x.onclick=()=>{if(warn&&!x.classList.contains('warn')){x.classList.add('warn');x.textContent='Bấm lần nữa để thoát (level chơi lại từ đầu)';setTimeout(()=>{if(x.isConnected){x.classList.remove('warn');x.textContent='‹ Quay lại'}},3500);return}blip();fn()}}
const who=()=>ST&&nameOf(ST.pid)?esc(nameOf(ST.pid)):'bạn';
const mark=ok=>`<span class="mark ${ok?'ok':'no'}">${ok?'✓':'✗'}</span>`;

/* ---------- Router ---------- */
let first=true;
function render(){const h=location.hash;stopWall();
  if(!$('#nbw').hidden){BK.after=null;$('#nbw').hidden=true}
  if(h==='#gopy')return vWall();
  if(h==='#admin')return vAdmin();
  if(first||!ST){first=false;return vSplash()}
  go(ST.stage)}
function go(stage){if(!ST)return vSplash();ST.stage=stage;save();
  ({reg:vReg,pre:()=>vTest('pre'),hub:vHub,post:()=>vTest('post'),survey:vSurvey,report:vReport}[stage]||vHub)()}
addEventListener('hashchange',render);
const toGame=()=>{if(location.hash){history.pushState('',document.title,location.pathname+location.search)}render()};
$('#home').onclick=()=>{first=true;toGame()};
$('#fgopy').onclick=()=>location.hash='gopy';$('#fadm').onclick=()=>location.hash='admin';

/* ---------- Màn mở đầu ---------- */
const GIFT='<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="5" y="15" width="30" height="21" rx="3" fill="#ff8fb8" stroke="#3a2f5b" stroke-width="3"/><rect x="3" y="10" width="34" height="8" rx="2" fill="#ffd36e" stroke="#3a2f5b" stroke-width="3"/><path d="M20 10v26" stroke="#3a2f5b" stroke-width="3"/><path d="M20 10c-3-6-10-6-9-1 1 3 6 2 9 1zM20 10c3-6 10-6 9-1-1 3-6 2-9 1z" fill="#fff" stroke="#3a2f5b" stroke-width="2.5" stroke-linejoin="round"/></svg>';
const rewardLine=()=>`<p class="reward">${GIFT}<span>Đạt từ <b>${A.REWARD.minStars} sao</b> trở lên và tiến bộ sau game để nhận <b>${esc(A.REWARD.name)}</b>!</span></p>`;
function vSplash(){
  const cont=ST&&ST.stage!=='reg';
  view.innerHTML=`<section class="splash gut"><div>
  <h1 class="logo"><span class="l1">Audit Hunt</span><span class="l2">Fact <em>or</em> Fraud</span></h1>
  ${KID('s')}
  <p class="tag">Mỗi con số đều có câu chuyện. Bạn có tìm ra con số sai?</p>
  <div class="row" style="justify-content:center"><button class="btn main big" id="go">${cont?'Chơi tiếp':'Bắt đầu'}</button>${ST?'<button class="btn" id="newp">Người chơi mới</button>':''}</div>
  ${PHONE?`<div class="oripick"><small>Chơi màn hình</small><div class="seg"><button type="button" data-v="p">Dọc</button><button type="button" data-v="l">Ngang</button></div></div>`:''}</div></section>`;
  $$('.oripick button').forEach(x=>x.onclick=()=>{blip();setOri(x.dataset.v)});syncSet();
  const k=$('#kid');k.dataset.mood='proud';
  $('#go').onclick=()=>{blip();if(!ST){ST=blank();save()}go(ST.stage)};
  if($('#newp'))$('#newp').onclick=()=>{ST=blank();save();go('reg')};
}

/* ---------- Đăng ký người chơi ---------- */
/* Cấp mã T01, T02… theo thứ tự đăng ký (giữ chỗ bằng lease để 2 người không trùng mã) */
let claiming=null,READY_RES;const READY=new Promise(r=>READY_RES=r);
async function claimCloud(){const q=await DB.collection('tids').get(),used=new Set(q.docs.map(d=>d.id));
  for(let n=1,t=0;t<60;t++){while(used.has(tid(n)))n++;const id=tid(n),ref=DB.doc('tids/'+id);
    if(DB.claim){let ok=false;try{ok=await DB.claim('tids/'+id,{owner:UID,at:Date.now()})}catch(e){}if(ok)return id;used.add(id);continue}
    const a=await ref.acquire({holder:UID+':'+ST.pid,ttlMs:5000});
    if(a.acquired){const g=await ref.get(),d=g.exists?g.data()||{}:{};if(!d.owner&&!d.deleted){await ref.set({owner:UID,at:Date.now()});return id}}
    used.add(id)}return null}
function ensureTid(){if(!ST||isT(ST.pid))return Promise.resolve(ST&&ST.pid);if(claiming)return claiming;
  claiming=(async()=>{await READY;const old=ST.pid;let id=null;
    if(DB){try{id=await claimCloud()}catch(e){console.warn('tid',e&&e.code)}}
    if(!id){const m=LS.get(TIDK)||{};let n=1;while(m[tid(n)])n++;id=tid(n);m[id]={owner:'local',at:Date.now()};LS.set(TIDK,m)}
    const nm=LS.get(NAMES)||{};if(nm[old]){nm[id]=nm[old];delete nm[old];LS.set(NAMES,nm)}
    const all=LS.get(ALL)||{};delete all[old];LS.set(ALL,all);delete MYRUNS[old];ST.pid=id;save();claiming=null;return id})();
  return claiming}
function vReg(){const b=shell(),P=ST.profile;
  b.innerHTML=`${rewardLine()}<h2>Thẻ nhân viên của bạn</h2>
  ${steps([['tap','Nhập tên, chọn nhân vật'],['read','Chọn năm học, ngành'],[null,'Nhận mã ID ẩn danh']])}
  <div class="reg"><div>
   <label class="fld-l" for="nm">Tên gọi</label><input class="inp" id="nm" maxlength="24" autocomplete="off" placeholder="Ví dụ: Hưng" value="${esc(nameOf(ST.pid))}">
   <p class="note">Tên chỉ lưu trên máy này. Kết quả gửi đi chỉ kèm mã ID.</p>
   <div class="fld-l">Chọn nhân vật của bạn</div><div class="gpick" id="gd">${[['m','Nam'],['f','Nữ']].map(([g,t])=>`<button type="button" data-v="${g}" class="${P.gender===g?'on':''}" aria-label="Nhân vật ${t}">${fullfig(ME('smile',g))}${t}</button>`).join('')}</div>
   <div class="fld-l">Bạn đang học năm mấy?</div><div class="chips" id="yr">${A.YEARS.map((y,k)=>`<button type="button" data-v="${k}" class="${P.year===k?'on':''}">${y}</button>`).join('')}</div>
   <div class="fld-l">Ngành học</div><div class="chips" id="mj">${A.MAJORS.map(m=>`<button type="button" data-v="${esc(m)}" class="${P.major===m?'on':''}">${m}</button>`).join('')}</div>
   <label class="consent"><input type="checkbox" id="cs" ${ST.consent?'checked':''}><span>Mình đồng ý cho dùng kết quả <b>ẩn danh</b> (chỉ mã ID) để nghiên cứu hiệu quả trò chơi.</span></label>
  </div>
  <div class="badge"><div class="clip"></div><div class="ph" id="bph">${P.gender?avatar(ME('smile')):''}</div><b id="bn" style="font-family:var(--head);font-size:22px">${esc(nameOf(ST.pid))||'Trợ lý mới'}</b><div class="muted" style="font-weight:700">Trợ lý kiểm toán · thực tập</div><div class="code" id="pcode">${isT(ST.pid)?ST.pid:'…'}</div><small class="muted">Mã ID ẩn danh, dùng để nối kết quả trước và sau</small></div></div>
  <div class="row end"><button class="btn main" id="ok">Vào bài khảo sát đầu vào</button></div>`;
  back(b,()=>vSplash());
  const upd=()=>{$('#ok').disabled=!(isT(ST.pid)&&$('#nm').value.trim()&&P.gender&&P.year>=0&&P.major&&$('#cs').checked)};
  if(!isT(ST.pid))ensureTid().then(id=>{const c=$('#pcode');if(c){c.textContent=id;upd()}});
  $('#nm').oninput=()=>{$('#bn').textContent=$('#nm').value.trim()||'Trợ lý mới';upd()};
  const chips=(id,f)=>$('#'+id).onclick=e=>{const x=e.target.closest('button');if(!x)return;f(x.dataset.v);$$('#'+id+' button').forEach(y=>y.classList.toggle('on',y===x));upd();blip()};
  chips('gd',v=>{P.gender=v;$('#bph').innerHTML=avatar(ME('happy'));save()});chips('yr',v=>P.year=+v);chips('mj',v=>P.major=v);$('#cs').onchange=upd;upd();
  $('#ok').onclick=()=>{setName(ST.pid,$('#nm').value.trim());ST.consent=true;blip();go('pre')};
  say(`Chào sếp tương lai! Mình là <b>${SNAME}</b>. Chọn nhân vật và làm thẻ nhân viên trước đã nhé.`,'proud');
}

/* ---------- Bài kiểm tra trước / sau ---------- */
function testScore(X){if(!X||!X.ans)return null;const g={};A.GROUPS.forEach(G=>g[G.id]=[0,0]);let s=0;
  A.TEST.forEach((q,i)=>{const ok=X.ans[i]===q.a;g[q.g][1]++;if(ok){s++;g[q.g][0]++}});
  const gp={};Object.keys(g).forEach(k=>gp[k]=Math.round(g[k][0]/g[k][1]*100));return {s,gp}}
function vTest(kind){const b=shell();
  let X=ST[kind];
  if(!X||X.at){if(X&&X.at){go(kind==='pre'?'hub':'survey');return}
    X=ST[kind]={order:shuffle(A.TEST.map((_,i)=>i)),opt:A.TEST.map(q=>shuffle(q.o.map((_,k)=>k))),ans:Array(A.TEST.length).fill(null),i:0,t0:Date.now()};save()}
  const intro=kind==='pre'&&X.i===0&&X.ans.every(a=>a===null)&&!X.seen;
  if(intro){b.innerHTML=`<h2>Khảo sát đầu vào</h2><p class="muted" style="font-weight:700">10 câu · khoảng 4 phút</p>
    ${steps([['read','Đọc câu hỏi'],['tap','Chọn 1 đáp án'],['q','Chưa biết? Bấm "Mình chưa biết"'],['chart','Xem kết quả ở cuối game']])}
    <div class="qcard" aria-hidden="true"><div class="qi">${ICON.inv}</div><p><em>Ví dụ</em>Đọc câu hỏi trong khung này.</p></div>
    <div class="row end"><button class="btn main" id="st">Bắt đầu</button></div>`;
    $('#st').onclick=()=>{X.seen=1;save();vTest(kind)};back(b,()=>go('reg'));
    say('Bạn chưa cần biết hết đâu! Câu nào chưa biết thì bấm <b>Mình chưa biết</b>, đừng đoán bừa. Kết quả mình giữ kín đến <b>cuối game</b>.','think');return}
  if(kind==='post'&&X.i===0&&!X.seen){b.innerHTML=`<h2>Bài kiểm tra cuối</h2><p class="muted" style="font-weight:700">10 câu · giống phần đầu, đã đảo thứ tự</p>
    ${steps([['read','Đọc câu hỏi'],['tap','Chọn 1 đáp án'],['q','Chưa biết? Bấm "Mình chưa biết"'],['chart','Xong là xem kết quả trước – sau']])}
    <div class="row end"><button class="btn main" id="st">Bắt đầu</button></div>`;
    $('#st').onclick=()=>{X.seen=1;save();vTest(kind)};back(b,()=>go('hub'));
    say('Cả ngày làm việc rồi, thử lại 10 câu nhé. Lần này chắc chắn hơn nhiều!','cool');return}
  const qi=X.order[X.i],q=A.TEST[qi],G=A.GROUPS.find(g=>g.id===q.g),L='ABCD';
  b.innerHTML=`<div class="qhead"><h3 style="margin:0">${kind==='pre'?'Khảo sát đầu vào':'Bài kiểm tra cuối'} · Câu ${X.i+1}/10</h3>
   <div class="pbar">${X.order.map((_,k)=>`<span class="${k===X.i?'c':X.ans[X.order[k]]!==null?'d':''}"></span>`).join('')}</div></div>
   <div class="qcard"><div class="qi">${ICON[q.ic]}</div><p><em>${G.vi}</em>${esc(q.q)}</p></div>
   <div class="opts" id="op">${X.opt[qi].map((k,j)=>`<button type="button" class="opt ${X.ans[qi]===k?'on':''}" data-k="${k}"><i>${L[j]}</i><span>${esc(q.o[k])}</span></button>`).join('')}
   <button type="button" class="opt idk ${X.ans[qi]===-1?'on':''}" data-k="-1">Mình chưa biết</button></div>
   <div class="row" style="justify-content:space-between"><button class="btn" id="bk" ${X.i?'':'disabled'}>‹ Câu trước</button><button class="btn main" id="nx" ${X.ans[qi]===null?'disabled':''}>${X.i<9?'Câu tiếp ›':'Nộp bài'}</button></div>`;
  $('#op').onclick=e=>{const o=e.target.closest('.opt');if(!o)return;X.ans[qi]=+o.dataset.k;$$('#op .opt').forEach(y=>y.classList.toggle('on',y===o));$('#nx').disabled=false;blip();save()};
  $('#bk').onclick=()=>{X.i--;save();vTest(kind)};
  back(b,()=>{if(X.i>0)X.i--;else X.seen=0;save();vTest(kind)});
  $('#nx').onclick=()=>{if(X.i<9){X.i++;save();vTest(kind);return}
    X.at=Date.now();X.dur=Math.round((X.at-X.t0)/1000);const sc=testScore(X);X.score=sc.s;X.g=sc.gp;fanfare();save();
    if(kind==='pre'){go('hub');say('Đã nộp! Kết quả được <b>niêm phong</b> tới cuối game. Giờ vào việc thôi: chọn trạm đầu tiên trên bản đồ.','proud')}else go('survey')};
  if(X.i===0&&kind==='pre')say('Chọn đáp án bạn thấy đúng nhất. Chưa chắc thì bấm <b>Mình chưa biết</b>.','idle');
  else say(['Từ từ đọc kỹ nhé.','Cứ bình tĩnh!','Câu này bạn làm được.','Gần xong rồi!'][X.i%4],'idle');
}

/* ---------- Sảnh: bản đồ 4 level ---------- */
function vHub(){const b=shell(),narrow=VW()<600,done=id=>ST.lv[id]&&ST.lv[id].done;
  const curId=(A.LEVELS.find(l=>!done(l.id))||{}).id;const all=!curId;
  const nodes=[{t:'Bàn làm việc',s:'Xuất phát',ic:HEART,st:'done'}].concat(A.LEVELS.map(l=>({t:'Level '+l.id+' · '+l.t,s:done(l.id)?'Đã xong ✓':l.d,ic:done(l.id)?STARI:l.id===curId?avatar(ME('happy')):l.id,st:done(l.id)?'done':l.id===curId?'cur':'lock',id:l.id})),[{t:'Bài kiểm tra cuối',s:'10 câu',ic:all?avatar(ME('happy')):PINI,st:all?'cur':'lock',id:'post'}]);
  const pos=mapLayout(nodes.length,narrow),W=narrow?800:1600,H=narrow?1000:900;
  const need=Math.max(0,A.REWARD.minStars-stars());
  b.innerHTML=`<p class="reward">${GIFT}<span>${need?`Còn <b>${need} sao</b> nữa là đủ điều kiện nhận <b>${esc(A.REWARD.name)}</b> (cần thêm tiến bộ ở bài kiểm tra cuối).`:`Bạn đã đủ <b>${A.REWARD.minStars} sao</b>! Làm tốt bài kiểm tra cuối để nhận <b>${esc(A.REWARD.name)}</b>.`}</span></p>
  <h2>Bản đồ một ngày làm việc</h2>
   ${steps([['tap','Bấm trạm đang nháy'],['read','Xem sổ tay hướng dẫn'],[null,'Làm bài: xanh đúng, hồng sai']])}
   ${narrow?`<ol class="mroute">${nodes.map(n=>`<li><button type="button" class="stn ${n.st}" ${n.st==='cur'?`data-id="${n.id}"`:'disabled'}><span class="pin">${n.ic}</span><span class="lb">${esc(n.t)}<small>${esc(n.s)}</small></span>${n.st==='cur'?'<span class="go">Vào ›</span>':''}</button></li>`).join('')}</ol>`
   :`<div class="mapwrap"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${mapSVG(W,H,pos.map(p=>[p[0]*W/100,p[1]*H/100]),3)}</svg>
   ${nodes.map((n,k)=>`<button type="button" class="stn ${n.st}" style="left:${pos[k][0]}%;top:${pos[k][1]}%" ${n.st==='cur'?`data-id="${n.id}"`:'disabled'}><span class="pin">${n.ic}</span><span class="lb">${esc(n.t)}<small>${esc(n.s)}</small></span></button>`).join('')}</div>`}`;
  $$('.stn[data-id]').forEach(x=>x.onclick=()=>{blip();const id=x.dataset.id;if(id==='post')go('post');else startLevel(+id)});
  back(b,()=>vSplash());
  if(all)say(`Xong cả 4 trạm rồi, giỏi quá ${who()}! Còn <b>bài kiểm tra cuối</b> nữa thôi.`,'cool');
  else if(curId===1)say('Bấm vào trạm <b>đang nháy</b> trên bản đồ để bắt đầu nhé!','happy');
  else say(`Tiếp tục nào! Trạm tiếp theo: <b>Level ${curId}</b>.`,'idle');
}

/* ---------- Sổ tay hướng dẫn (trực quan, ít chữ) ---------- */
const md=(t,rows)=>`<div class="md"><b class="mt">${t}</b><span class="mv">${rows}</span></div>`;
const BOOK={
 A:()=>[{t:'Cách làm',ill:`<div class="mini">${md('Hóa đơn','Ngày 12/11')}<span class="vs">≠</span>${md('Sổ','Ngày <span class="hl">13/11</span>')}</div>`,x:'So 5 dòng. Dòng nào bên <b>Sổ</b> khác hóa đơn → bấm nó. Giống hết → <b>Tất cả khớp</b>.'},
  {t:'Ví dụ đúng',tone:'good',ill:`<div class="mini">${md('Hóa đơn','12.<b>45</b>0.000 ₫')}<span class="vs">≠</span>${md('Sổ','<span class="goodhl">12.<b>54</b>0.000 ₫</span>')}</div>`,x:'Hai chữ số bị đảo → bấm dòng <b>Số tiền</b>.'},
  {t:'Ví dụ sai',tone:'bad',ill:`<div class="mini">${md('Bấm nhầm','<span class="badhl">Ngày</span>')}<span class="vs">→</span>${md('Đáp án','<span class="goodhl">Số tiền</span>')}</div>`,x:'Dòng <b>hồng</b> là chỗ bạn bấm sai, dòng <b>xanh</b> là đáp án.'}],
 B:()=>[{t:'Cách làm',ill:`<div style="display:grid;gap:6px;width:100%">${[['c-amt','Số tiền','≤ hạn mức'],['c-sig','Chữ ký','phải có'],['c-date','Ngày chi','không Chủ nhật'],['c-no','Số phiếu','không trùng']].map(([c,a,z])=>`<div class="vr ${c}" style="margin:0"><em>${a}</em><span>${z}</span></div>`).join('')}</div>`,x:'So ô màu trên phiếu với quy chế <b>cùng màu</b>. Không lỗi → <b>Hợp lệ</b>.'},
  {t:'Ví dụ đúng',tone:'good',ill:`<div class="mini">${md('Phiếu','2.400.000 ₫')}<span class="vs">&gt;</span>${md('Hạn mức','2.000.000 ₫')}</div>`,x:'Lớn hơn hạn mức → bấm <b>Vượt hạn mức</b>.'},
  {t:'Ví dụ sai',tone:'bad',ill:`<div class="mini">${md('Ngày chi','15/11/2026')}<span class="vs">=</span>${md('Lịch','<span class="badhl">Chủ nhật</span>')}</div>`,x:'Quên tra lịch là chọn nhầm <b>Hợp lệ</b>.'}],
 T:()=>[{t:'Cách chơi',ill:`<div class="mini"><div class="md" style="text-align:center"><svg viewBox="14 4 132 132" width="70">${ME()}</svg><b>Bạn</b></div><span class="vs">⇄</span><div class="md" style="text-align:center"><svg viewBox="14 4 132 132" width="70">${MAI('smile')}</svg><b>Chị Mai</b></div></div>`,x:'Chị Mai nói → bạn chọn 1 câu trả lời. Có 6 lượt.'},
  {t:'Hai thanh điểm',ill:`<div style="width:100%;display:grid;gap:8px"><div class="meter">${FACE(3)}<span>Chuyên nghiệp <b>70</b></span><i><b style="width:70%;background:var(--lav2)"></b></i></div><div class="meter">${FACE(2)}<span>Thiện cảm <b>55</b></span><i><b style="width:55%;background:var(--pink2)"></b></i></div></div>`,x:'Lịch sự là tốt, nhưng <b>không được</b> phá nguyên tắc nghề.'},
  {t:'Ba điều cấm',tone:'bad',ill:`<div class="mini">${md('Không nhận','mật khẩu · quà')}<span class="vs">✗</span>${md('Không bỏ qua','sai sót')}</div>`,x:'Thấy sai thì <b>ghi lại</b> và xin bằng chứng.'}],
 C:()=>[{t:'Bước 1 · Soát hóa đơn',ill:`<div class="mini">${md('Thẻ xanh','MST 0201789456')}<span class="vs">≠</span>${md('Hóa đơn','MST <span class="hl">0201788456</span>')}</div>`,x:'Dòng nào khác <b>thẻ xanh</b> → bấm nó. Giống hết → <b>Tất cả khớp</b>.'},
  {t:'Bước 2 · Ghép ngân hàng',ill:`<div class="mini">${md('Ngân hàng','<span class="hl">+1.432.000 ₫</span>')}<span class="vs">→</span>${md('Sổ 112','<span class="goodhl">+1.432.000 ₫</span>')}</div>`,x:'Bấm dòng <b>trái</b>, rồi dòng <b>cùng số tiền</b> bên phải. Dòng không có cặp: để lại.'},
  {t:'Ví dụ sai',tone:'bad',ill:`<div class="mini">${md('Ngân hàng','+<b>4</b>.<b>1</b>32.000 ₫')}<span class="vs">≠</span>${md('Sổ 112','+<b>1</b>.<b>4</b>32.000 ₫')}</div>`,x:'Số trông giống nhưng bị đảo → không ghép.'}]};
const BK={pages:[],i:0,after:null};
function openBook(k,opt){opt=opt||{};BK.after=opt.after||null;BK.pages=(opt.hint?[{t:'Gợi ý của '+SNAME,ill:`<div style="display:flex;gap:12px;align-items:center"><svg viewBox="0 0 160 192" width="70">${KID('h').replace(/^<svg[^>]*>|<\/svg>$/g,'')}</svg><p style="margin:0;font-weight:700">${opt.hint}</p></div>`,x:'Lật trang để xem lại cách làm.'}]:[]).concat(BOOK[k]());
  BK.i=0;$('#nbw').hidden=false;drawBook();$('#nbnext').focus()}
function drawBook(){const p=BK.pages[BK.i],n=BK.pages.length,last=BK.i===n-1;
  $('#nbp').innerHTML=`<small class="muted" style="font-weight:800">Sổ tay · trang ${BK.i+1}/${n}</small><h3 id="nbt">${p.t}</h3><div class="ill ${p.tone||''}">${p.ill}</div><p style="font-weight:700;font-size:17px">${p.x}</p>`;
  $('#nbd').innerHTML=BK.pages.map((_,j)=>`<span class="${j===BK.i?'on':''}"></span>`).join('');
  $('#nbprev').disabled=BK.i===0;$('#nbnext').textContent=last?(BK.after?'Bắt đầu chơi':'Làm tiếp'):'Tiếp ›'}
function closeBook(go2){$('#nbw').hidden=true;const f=BK.after;BK.after=null;if(go2&&f)f()}
$('#nbprev').onclick=()=>{if(BK.i>0){BK.i--;drawBook()}};
$('#nbnext').onclick=()=>{if(BK.i<BK.pages.length-1){BK.i++;drawBook()}else closeBook(true)};
$('#nbx').onclick=()=>closeBook(!!BK.after);
document.addEventListener('keydown',e=>{if($('#nbw').hidden)return;if(e.key==='Escape')closeBook(!!BK.after);if(e.key==='ArrowRight'&&BK.i<BK.pages.length-1){BK.i++;drawBook()}if(e.key==='ArrowLeft'&&BK.i>0){BK.i--;drawBook()}});

/* ---------- Khung level ---------- */
let LV=null;
function startLevel(id){const L=A.LEVELS.find(l=>l.id===id);LV={id,score:0,max:0,hints:0,t0:Date.now()};
  ST.lv[id]=Object.assign(ST.lv[id]||{},{started:true,startedAt:ST.lv[id]&&ST.lv[id].startedAt||Date.now()});save();
  const run={1:runA,2:runB,3:runT,4:runC}[id];
  openBook(L.k,{after:run})}
function lvHead(title,prog,ask,bookK){const b=shell();
  b.innerHTML=`<div class="qhead"><h2 style="margin:0">Level ${LV.id} · ${title}</h2>${prog}</div>
  <div class="row" style="margin:0 0 12px"><button class="btn sm lav" id="book">Mở sổ tay</button><button class="btn sm" id="hint">Hỏi ${SNAME}</button></div>
  <div class="ask">${PEN}<span>${ask}</span></div><div id="lvb"></div>`;
  $('#book').onclick=()=>openBook(bookK);back(b,()=>{LV=null;hud();go('hub')},true);return $('#lvb')}
const dots=(log,cur,n)=>`<div class="pbar">${Array.from({length:n},(_,i)=>`<span class="${log[i]===true?'d':log[i]===false?'c':''}" style="${log[i]===true?'background:var(--mint2)':log[i]===false?'background:var(--bad)':i===cur?'background:var(--butter)':''}"></span>`).join('')}</div>`;
function hint(k,t){LV.hints++;blip();openBook(k,{hint:t})}
function endLevel(){const id=LV.id,b=shell(),dur=Math.round((Date.now()-LV.t0)/1000),pct=LV.max?Math.round(LV.score/LV.max*100):0;fanfare();
  const prev=ST.lv[id]||{};ST.lv[id]=Object.assign(prev,{done:true,score:LV.score,max:LV.max,pct,hints:LV.hints,dur,at:Date.now()});save();
  b.innerHTML=`<h2>Hoàn thành Level ${id}!</h2>
   <div class="kpis"><div class="kpi"><span>Sao thu được</span><b>${LV.score}<small class="muted">/${LV.max}</small></b></div><div class="kpi"><span>Gợi ý đã dùng</span><b>${LV.hints}</b></div><div class="kpi"><span>Thời gian</span><b>${Math.max(1,Math.round(dur/60))}<small class="muted"> phút</small></b></div></div>
   <h3>Level này vui cỡ nào?</h3><div class="faces" id="fc">${A.INTEREST.map((t,k)=>`<button type="button" data-v="${k+1}" class="${prev.interest===k+1?'on':''}">${FACE(k)}${t}</button>`).join('')}</div>
   <div class="row end"><button class="btn main" id="nx" ${prev.interest?'':'disabled'}>Về bản đồ</button></div>`;
  $('#fc').onclick=e=>{const x=e.target.closest('button');if(!x)return;ST.lv[id].interest=+x.dataset.v;save();$$('#fc button').forEach(y=>y.classList.toggle('on',y===x));$('#nx').disabled=false;blip()};
  $('#nx').onclick=()=>{LV=null;go('hub')};back(b,()=>{LV=null;go('hub')});
  say(pct>=80?`Xuất sắc ${who()}! Chấm cho level này một mặt cười nhé.`:pct>=50?'Làm tốt lắm! Bạn thấy level này thế nào?':'Hơi khó nhỉ, không sao! Bạn thấy level này thế nào?',pct>=80?'cool':pct>=50?'happy':'think');
}

/* ---------- L1 · Đối chiếu hóa đơn ---------- */
const SUP=[['Công ty TNHH Giấy Sài Gòn','0312458796'],['CTCP Thiết bị Minh Phát','0105873214'],['Công ty TNHH In ấn Hòa Bình','0401569832'],['CTCP Vận tải Sông Hàn','0400287145'],['Công ty TNHH Phần mềm An Khang','0316742093'],['CTCP Bao bì Đông Á','3700561248']];
function transpose(n){const s=String(n).split('');for(const i of shuffle([0,1,2,3])){if(i+1<s.length&&s[i]!==s[i+1]){[s[i],s[i+1]]=[s[i+1],s[i]];return +s.join('')}}return n+100000}
function digit(str,from,to){const s=str.split('');const k=rnd(from,to);if(!/\d/.test(s[k]))return digit(str,from,to);s[k]=String((+s[k]+rnd(1,8))%10);return s.join('')}
const FA=[['no','Số hóa đơn',v=>v],['date','Ngày',dt],['sup','Nhà cung cấp',v=>v],['mst','Mã số thuế',v=>v],['amt','Số tiền',money]];
function runA(){
  const sup=shuffle(SUP),items=shuffle(['none','none','amt','date','no','mst']).slice(0,5).map((t,i)=>{const inv={no:'00'+rnd(10000,99999),date:rnd(3,26),sup:sup[i][0],mst:sup[i][1],amt:rnd(1200,98000)*1000},led={...inv};
    if(t==='amt')led.amt=transpose(inv.amt);if(t==='date')led.date=inv.date+pick([1,2,-1]);if(t==='no')led.no=digit(inv.no,5,6);if(t==='mst')led.mst=digit(inv.mst,3,7);return {t,inv,led}});
  const why=it=>({amt:`Lỗi <b>đảo số</b>: ${money(it.inv.amt)} thành ${money(it.led.amt)}. Chênh lệch chia hết cho 9!`,date:`Sổ ghi ${dt(it.led.date)}, hóa đơn là ${dt(it.inv.date)}.`,no:'Số hóa đơn trên sổ khác chứng từ.',mst:'<b>Mã số thuế</b> trên sổ sai một chữ số.',none:'Cặp này khớp hết!'})[it.t];
  const log=[];let i=0;LV.max=5;
  const show=()=>{const it=items[i];
    const w=lvHead('Đối chiếu hóa đơn',dots(log,i,5),'Tìm dòng chép <b>sai bên SỔ</b> và bấm vào nó. Không sai → <b>Tất cả khớp</b>.','A');
    w.innerHTML=`<div class="pair"><div class="doc client"><h4>Hóa đơn GTGT <span>bản gốc</span></h4>${FA.map(([k,l,f])=>`<div class="fld"><em>${l}</em><span>${esc(f(it.inv[k]))}</span></div>`).join('')}</div>
     <div class="doc book"><h4>Sổ chi tiết TK 331 <span>bấm dòng sai</span></h4>${FA.map(([k,l,f])=>`<button type="button" class="fld" data-k="${k}"><em>${l}</em><span>${esc(f(it.led[k]))}</span></button>`).join('')}</div></div>
     <div class="row" id="act"><button class="btn main" id="okall">Tất cả khớp</button></div>`;
    $$('button.fld',w).forEach(x=>x.onclick=()=>ans(x.dataset.k,x));$('#okall').onclick=()=>ans('none',$('#okall'));
    $('#hint').onclick=()=>hint('A',it.t==='none'?'Cặp này <b>không có dòng nào sai</b>.':it.t==='amt'?'Nhìn kỹ dòng <b>Số tiền</b>, đọc từng chữ số.':`Có chỗ sai ở nhóm <b>${it.t==='date'?'ngày tháng':'dãy mã số'}</b>.`);
    say(i===0?'So từng dòng hai bên nhé. Mắt kiểm toán phải tinh!':`Cặp ${i+1}/5.`,'think')};
  const ans=(c,btn)=>{const it=items[i],ok=it.t===c;log[i]=ok;if(ok)LV.score++;stamp(ok);
    $$('button.fld,#okall').forEach(x=>x.disabled=true);
    if(it.t==='none')$('#okall').classList.add('right');else $(`button.fld[data-k="${it.t}"]`).classList.add('good');
    if(!ok)(btn.id==='okall'?btn.classList.add('pick'):btn.classList.add('bad'));
    $('#act').innerHTML=`${mark(ok)}<button class="btn main" id="nx">${i<4?'Cặp tiếp theo':'Hoàn tất Level 1'}</button>`;
    $('#nx').onclick=()=>{i++;i<5?show():endLevel()};$('#nx').focus();
    say((ok?'Chuẩn luôn! ':'Chưa đúng, chỗ <b>xanh</b> mới là đáp án. ')+why(it),ok?'happy':'worry')};
  show()}

/* ---------- L2 · Duyệt chứng từ chi ---------- */
const CAT=[{n:'Tiếp khách',lim:5e6,d:['Tiếp đối tác tại nhà hàng Sen Vàng','Mời cơm khách hàng Phúc An']},{n:'Công tác phí',lim:3e6,d:['Công tác Đà Nẵng 2 ngày','Vé xe và lưu trú đi Cần Thơ']},{n:'Văn phòng phẩm',lim:2e6,d:['Mua giấy in, bìa hồ sơ','Mực in và kẹp tài liệu']}];
const PEO=['Trần Minh Khoa · Kinh doanh','Lê Thu Hà · Marketing','Phạm Quốc Bảo · Kỹ thuật','Nguyễn Ngọc Lan · Hành chính','Võ Đức Tài · Kinh doanh'];
const REASONS=[['ok','Hợp lệ',''],['over','Vượt hạn mức','c-amt'],['nosign','Thiếu chữ ký','c-sig'],['sunday','Chi ngày Chủ nhật','c-date'],['dup','Trùng số phiếu','c-no']];
function calHTML(on){let h='<i>T2</i><i>T3</i><i>T4</i><i>T5</i><i>T6</i><i>T7</i><i class="su">CN</i>';const off=(new Date(2026,10,1).getDay()+6)%7;for(let k=0;k<off;k++)h+='<span></span>';for(let d=1;d<=30;d++)h+=`<span class="${isSun(d)?'su':''}${d===on?' on':''}">${d}</span>`;return `<div class="cal">${h}</div>`}
function runB(){
  const nums=shuffle(Array.from({length:60},(_,k)=>'PC-0'+(400+k))),paid=nums.slice(0,6).sort();let u=6;
  const days=Array.from({length:26},(_,k)=>k+2),sun=days.filter(isSun),wk=days.filter(d=>!isSun(d)),peo=shuffle(PEO);
  const list=shuffle(['ok','over','nosign','sunday','dup']).map((t,i)=>{const c=pick(CAT);return {t,cat:c,who:peo[i],desc:pick(c.d),no:t==='dup'?pick(paid):nums[u++],date:t==='sunday'?pick(sun):pick(wk),
    amt:t==='over'?c.lim+rnd(2,30)*50000:rnd(Math.ceil(c.lim*.3/5e4),Math.floor(c.lim*.95/5e4))*5e4,signed:t!=='nosign'}});
  const why=v=>({ok:'Đủ cả 4 màu: trong hạn mức, có chữ ký, ngày thường, số mới.',over:`<b>Tím</b>: hạn mức ${v.cat.n} là ${money(v.cat.lim)}, phiếu xin ${money(v.amt)}.`,nosign:'<b>Cam</b>: chưa có chữ ký duyệt thì chưa được chi.',sunday:`<b>Ngọc</b>: ${dt(v.date)} là Chủ nhật.`,dup:`<b>Hồng</b>: số ${esc(v.no)} đã thanh toán rồi.`})[v.t];
  const log=[];let i=0;LV.max=5;
  const show=()=>{const v=list[i];
    const w=lvHead('Duyệt chứng từ chi',dots(log,i,5),'So <b>4 ô màu</b> trên phiếu với quy chế <b>cùng màu</b>, rồi chọn 1 nút kết luận.','B');
    w.innerHTML=`<div class="policy"><div class="voucher"><h4>Phiếu đề nghị thanh toán <span class="tag c-no">${esc(v.no)}</span></h4>
     <div class="vr"><em>Người đề nghị</em><span>${esc(v.who)}</span></div><div class="vr"><em>Nội dung</em><span>${esc(v.desc)}</span></div>
     <div class="vr c-date"><em>Ngày chi</em><span>${dt(v.date)}</span></div><div class="vr c-amt"><em>Số tiền</em><span>${v.cat.n} · ${money(v.amt)}</span></div>
     <div class="sign c-sig">${v.signed?'<div><svg viewBox="0 0 110 40"><path d="M6 28C18 6 24 34 34 18S50 8 52 26 66 12 74 22 92 30 104 14" stroke="#5b4b9a" stroke-width="2.6" fill="none" stroke-linecap="round"/></svg><div>Trưởng bộ phận đã ký</div></div>':'Ô chữ ký duyệt · đang trống'}</div><div id="vm"></div></div>
     <div class="rules"><div class="rule c-amt"><h5>Hạn mức chi</h5><ul><li>Tiếp khách ≤ 5.000.000 ₫</li><li>Công tác phí ≤ 3.000.000 ₫</li><li>Văn phòng phẩm ≤ 2.000.000 ₫</li></ul></div>
     <div class="rule c-sig"><h5>Chữ ký</h5>Phải có chữ ký trưởng bộ phận.</div>
     <div class="rule c-date"><h5>Ngày chi · không chi Chủ nhật</h5>${calHTML(v.date)}</div>
     <div class="rule c-no"><h5>Số phiếu đã thanh toán</h5><div class="paid">${paid.map(p=>`<span>${p}</span>`).join('')}</div></div></div></div>
     <div class="choices" id="ch">${REASONS.map(([k,l,c])=>`<button type="button" class="btn ${c}" data-k="${k}">${l}</button>`).join('')}</div><div class="row" id="act"></div>`;
    $$('#ch .btn').forEach(x=>x.onclick=()=>ans(x));
    $('#hint').onclick=()=>hint('B',{ok:'Mình kiểm cả 4 màu… <b>không thấy lỗi</b>.',over:'Nhìn ô <b>tím</b>: so số tiền với hạn mức.',nosign:'Nhìn ô <b>cam</b>: ô chữ ký.',sunday:'Nhìn ô <b>ngọc</b>: tra ngày trên lịch.',dup:'Nhìn ô <b>hồng</b>: dò số phiếu.'}[v.t]);
    say(i===0?'Kiểm lần lượt: <b>tím → cam → ngọc → hồng</b>.':`Phiếu ${i+1}/5.`,'think')};
  const ans=x=>{const v=list[i],ok=x.dataset.k===v.t;log[i]=ok;if(ok)LV.score++;stamp(ok);
    $$('#ch .btn').forEach(y=>{y.disabled=true;if(y.dataset.k===v.t)y.classList.add('right')});if(!ok)x.classList.add('pick');
    $('#vm').innerHTML=`<p style="margin:10px 0 0;font-weight:800">${v.t==='ok'?'Kết luận: Duyệt chi':'Kết luận: Trả lại phiếu'}</p>`;
    $('#act').innerHTML=`${mark(ok)}<button class="btn main" id="nx">${i<4?'Phiếu tiếp theo':'Hoàn tất Level 2'}</button>`;
    $('#nx').onclick=()=>{i++;i<5?show():endLevel()};$('#nx').focus();
    say((ok?'Đúng rồi! ':'Chưa đúng, nút <b>xanh</b> là đáp án. ')+why(v),ok?'happy':'worry')};
  show()}

/* ---------- L3 · Gặp khách hàng (hội thoại 2 người) ---------- */
function scene(mood,me){return `<svg viewBox="0 0 800 350" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <rect width="800" height="218" fill="#fde9f2"/><rect x="300" y="26" width="200" height="120" rx="10" fill="#b8a2e6" stroke="#3a2f5b" stroke-width="4"/>
  <rect x="306" y="32" width="188" height="108" fill="#f6b0cd"/><circle cx="440" cy="62" r="14" fill="#fff6dc"/>
  ${[[312,90,22,50],[338,70,20,70],[362,96,26,44],[392,80,18,60],[414,100,28,40],[446,76,22,64],[472,92,18,48]].map(([x,y,w,h])=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#7d69bd"/>`).join('')}
  <path d="M300 86H500M400 26V146" stroke="#3a2f5b" stroke-width="4"/>
  <rect x="40" y="40" width="70" height="90" rx="6" fill="#fff" stroke="#3a2f5b" stroke-width="3"/><path d="M52 62h46M52 78h46M52 94h30" stroke="#ff9cc4" stroke-width="5"/>
  <ellipse cx="720" cy="150" rx="26" ry="60" fill="#8fd1aa"/><ellipse cx="748" cy="160" rx="20" ry="50" fill="#6cbf92"/><path d="M700 196h70l-8 30h-54z" fill="#ffe0cc" stroke="#3a2f5b" stroke-width="3"/>
  <g transform="translate(60 6) scale(1.38)">${ME(me)}</g>
  <g transform="translate(520 4) scale(1.38)">${MAI(mood)}</g>
  <rect x="0" y="262" width="800" height="88" fill="#f2c9a8" stroke="#3a2f5b" stroke-width="4"/><rect x="0" y="262" width="800" height="14" fill="#f8dcc4"/>
  <rect x="340" y="226" width="120" height="40" rx="6" fill="#d5ecff" stroke="#3a2f5b" stroke-width="3"/><path d="M330 264h140" stroke="#3a2f5b" stroke-width="5" stroke-linecap="round"/>
  <rect x="520" y="244" width="70" height="20" rx="3" fill="#fff" stroke="#3a2f5b" stroke-width="3"/><rect x="200" y="238" width="54" height="26" rx="4" fill="#fff1bd" stroke="#3a2f5b" stroke-width="3"/>
 </svg>`}
const RI=['#e4dcff','#d2f4e3','#fff1bd'],RSH=['M19 6l12 12-12 12L7 18z','M19 5a13 13 0 110 26 13 13 0 010-26z','M19 4l14 26H5z'];
const rIcon=(j,k)=>`<svg class="ri" viewBox="0 0 38 34" aria-hidden="true"><path d="M4 4h30a3 3 0 013 3v16a3 3 0 01-3 3H16l-8 6v-6H4a3 3 0 01-3-3V7a3 3 0 013-3z" fill="${RI[k%3]}" stroke="#3a2f5b" stroke-width="2.5" stroke-linejoin="round"/><text x="19" y="20.5" text-anchor="middle" font-family="Fredoka,sans-serif" font-weight="700" font-size="14" fill="#3a2f5b">${'ABC'[k]}</text></svg>`;
function runT(){
  let k=0,pro=50,rap=50,best=0,docsOk=0;const hist=[];LV.max=A.TALK.filter(n=>n.o).length+A.DOCS.length;
  const fi=v=>FACE(Math.max(0,Math.min(4,Math.floor(v/20))));
  const meters=()=>`<div class="meters"><div class="meter">${fi(pro)}<span>Chuyên nghiệp <b>${pro}</b></span><i><b style="width:${pro}%;background:var(--lav2)"></b></i></div><div class="meter">${fi(rap)}<span>Thiện cảm <b>${rap}</b></span><i><b style="width:${rap}%;background:var(--pink2)"></b></i></div></div>`;
  const clamp=v=>Math.max(0,Math.min(100,v));
  const line=(me,t,mood,old)=>`<div class="say ${me?'me':'mai'}${old?' old':''}"><div class="av">${avatar(me?ME(mood):MAI(mood))}</div><div class="tx"><span class="nm">${me?(who()==='bạn'?'Bạn':who())+' · Trợ lý kiểm toán':'Chị Mai · Kế toán trưởng'}</span>${esc(t)}</div></div>`;
  const show=(mood)=>{const n=A.TALK[k];
    const w=lvHead('Gặp khách hàng',`<div class="stepper">${A.TALK.map((_,j)=>`<span class="${j<k?'ok':j===k?'on':''}">${j+1}</span>`).join('')}</div>`,'Đọc lời chị Mai, rồi <b>chọn 1 câu trả lời</b> phù hợp nhất.','T');
    w.innerHTML=`<div class="talk">${meters()}<div class="scene">${scene(mood||n.mood,'smile')}</div>
     <div class="chat">${hist.slice(-2).map(h=>line(h.me,h.t,h.me?'smile':'smile',1)).join('')}${line(0,n.t,n.mood)}</div><div id="ar"></div></div>`;
    $('#hint').onclick=()=>hint('T',n.type==='docs'?'Với mỗi tài liệu, tự hỏi: dùng nó <b>để so với cái gì</b>? Có đúng <b>4</b> thứ cần xin.':'Câu tốt nhất vừa <b>lịch sự</b> vừa <b>giữ nguyên tắc</b>: không nhận mật khẩu, quà, không bỏ qua sai sót.');
    if(n.type==='docs')return docs(w);
    const opts=shuffle(n.o.map((o,j)=>j));
    $('#ar').innerHTML=`<div class="rphead">Chọn câu trả lời của bạn</div><div class="replies" id="rp">${opts.map((j,q)=>`<button type="button" class="reply" data-j="${j}">${rIcon(j,q)}<span>${esc(n.o[j].t)}</span></button>`).join('')}</div>`;
    $('#rp').onclick=e=>{const x=e.target.closest('.reply');if(!x||x.disabled)return;const o=n.o[+x.dataset.j];
      pro=clamp(pro+o.s*6);rap=clamp(rap+o.r*6);if(o.best){best++;LV.score++}stamp(!!o.best);
      $$('#rp .reply').forEach(y=>{y.disabled=true;if(n.o[+y.dataset.j].best)y.classList.add('best')});if(!o.best)x.classList.add('pick');
      hist.push({t:n.t},{t:o.t,me:1});
      const mood2=o.r>0?'happy':o.r<0?'cross':'smile';$('.scene').innerHTML=scene(mood2,o.best?'happy':'worry');$('.meters').outerHTML=meters();
      $('.chat').insertAdjacentHTML('beforeend',line(1,o.t,o.best?'happy':'worry'));
      $('#ar').insertAdjacentHTML('beforeend',`<div class="fbk ${o.best?'ok':o.s>=0?'mid':'no'}" style="margin-top:10px">${o.f}</div><div class="row end"><button class="btn main" id="nx">${k<A.TALK.length-1?'Tiếp tục':'Hoàn tất Level 3'}</button></div>`);
      $('#nx').onclick=next;$('#nx').focus();say(o.best?'Chuẩn chuyên nghiệp!':'Hmm, chưa phải câu tốt nhất. Câu <b>xanh</b> là gợi ý của mình.',o.m||'think')};
    say(k===0?'Đây là chị Mai, kế toán trưởng của khách hàng. Chào hỏi cho chuyên nghiệp nhé!':['Cẩn thận, câu này có bẫy!','Nhớ nguyên tắc nghề nhé.','Bình tĩnh trả lời.'][k%3],'think')};
  const docs=w=>{const L=shuffle(A.DOCS.map((_,j)=>j)),on=new Set();
    $('#ar').innerHTML=`<div class="rphead">Tích <b>4</b> tài liệu cần xin (bấm để chọn / bỏ)</div><div class="dgrid" id="dg">${L.map(j=>`<button type="button" class="dcard" data-j="${j}">${esc(A.DOCS[j].t)}<small></small></button>`).join('')}</div><div class="row end"><span class="muted" id="dc" style="font-weight:800">Đã chọn 0/4</span><button class="btn main" id="sd" disabled>Gửi yêu cầu</button></div>`;
    $('#dg').onclick=e=>{const x=e.target.closest('.dcard');if(!x||x.disabled)return;const j=+x.dataset.j;on.has(j)?on.delete(j):on.add(j);x.classList.toggle('on',on.has(j));$('#dc').textContent=`Đã chọn ${on.size}/4`;$('#sd').disabled=!on.size;blip()};
    $('#sd').onclick=()=>{let c=0;$$('#dg .dcard').forEach(x=>{const j=+x.dataset.j,d=A.DOCS[j],ok=on.has(j)===!!d.need;x.disabled=true;x.classList.add(ok?'good':'bad');x.querySelector('small').textContent=(d.need?'Cần xin · ':'Không xin · ')+d.why;if(ok)c++});
      docsOk=c;LV.score+=c;pro=clamp(pro+(c-5)*3);stamp(c>=7,c);$('.meters').outerHTML=meters();
      $('.chat').insertAdjacentHTML('beforeend',line(1,'Em gửi chị danh sách tài liệu ạ.',c>=6?'happy':'worry'));
      $('#sd').parentNode.innerHTML=`${mark(c>=7)}<b>${c}/8 lựa chọn đúng · +${c} sao</b><button class="btn main" id="nx">Tiếp tục</button>`;
      $('#nx').onclick=next;hist.push({t:A.TALK[k].t},{t:'Em gửi chị danh sách tài liệu ạ.',me:1});
      say((c===8?'Hoàn hảo! ':c>=6?'Khá tốt! ':'Còn sót vài chỗ. ')+'Nhớ: <b>không bao giờ</b> xin mật khẩu.',c>=6?'happy':'worry')};
    say('Chọn đúng 4 tài liệu dùng để <b>đối chiếu</b>. Thứ nào không dùng được thì đừng xin.','think')};
  const next=()=>{k++;if(k<A.TALK.length)show();else{ST.lv[3]=Object.assign(ST.lv[3]||{},{pro,rap,best,docs:docsOk});endLevel()}};
  show()}

/* ---------- L4 · Hóa đơn & ngân hàng ---------- */
const CLIENT={name:'CTCP Thương mại Hải Đăng',mst:'0201789456',addr:'Số 25 đường Bến Cảng, TP. Hải Phòng',acct:'0031 0004 56789'};
const CF=[['name','Tên người mua'],['mst','MST người mua'],['addr','Địa chỉ'],['acct','Số tài khoản']];
const noAcc=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[đĐ]/g,'D').toUpperCase();
function runC(){
  const sell=shuffle([SUP[1],SUP[2],SUP[4]]);
  const inv=shuffle(['none','name','mst','addr','acct']).slice(0,3).map((t,i)=>{const b={...CLIENT};
    if(t==='name')b.name=pick(['CTCP Thương mại Hải Đường','Công ty TNHH Thương mại Hải Đăng']);if(t==='mst')b.mst=digit(CLIENT.mst,4,8);if(t==='addr')b.addr='Số 52 đường Bến Cảng, TP. Hải Phòng';if(t==='acct')b.acct=digit(CLIENT.acct,10,14);
    return {t,b,seller:sell[i][0],no:'00'+rnd(10000,99999),amt:rnd(800,9900)*10000}});
  const a0=rnd(2100,4900)*1000,a3=transpose(a0);
  const P=[{b:'CK DEN TU CTY HUNG THINH',l:'Thu tiền KH Hưng Thịnh',amt:a0,dir:1},{b:'CHI LUONG T11/2026',l:'Chi lương tháng 11',amt:rnd(1200,2600)*1e5,dir:-1},{b:'CK DI '+noAcc(inv[0].seller),l:'Trả nợ '+inv[0].seller,amt:inv[0].amt,dir:-1},{b:'CK DEN TU CTY PHUC AN',l:'Thu tiền KH Phúc An',amt:a3,dir:1}];
  const bank=shuffle(P.map((p,k)=>({id:'b'+k,pid:k,d:p.b,amt:p.amt,dir:p.dir})).concat([{id:'b4',pid:null,d:'PHI QUAN LY TAI KHOAN',amt:55000,dir:-1,why:'phí ngân hàng công ty chưa ghi → ghi bổ sung chi phí'},{id:'b5',pid:null,d:'LAI TIEN GUI T11',amt:rnd(12,40)*1000+rnd(1,9)*10,dir:1,why:'lãi ngân hàng trả, công ty chưa ghi → ghi bổ sung thu nhập'}]));
  const led=shuffle(P.map((p,k)=>({id:'l'+k,pid:k,d:p.l,amt:p.amt,dir:p.dir})).concat([{id:'l4',pid:null,d:'Séc 0457 trả NCC Hòa Bình',amt:rnd(150,900)*1e4,dir:-1,why:'séc đã viết nhưng ngân hàng chưa trả → chênh lệch thời gian'}]));
  LV.max=7;const stp=n=>`<div class="stepper">${['Soát hóa đơn','Ghép ngân hàng'].map((s,k)=>`<span class="${k<n?'ok':k===n?'on':''}">${k+1}. ${s}</span>`).join('')}</div>`;
  const log=[];let i=0;
  const whyI={none:'Thông tin người mua khớp hết.',name:'Tên người mua sai → nhờ bên bán lập <b>hóa đơn điều chỉnh</b>.',mst:'Sai <b>mã số thuế người mua</b>: có thể không được khấu trừ thuế.',addr:'Số nhà bị đảo: 52 thay vì 25.',acct:'Số tài khoản không phải của công ty: cần hỏi rõ.'};
  const showI=()=>{const it=inv[i];
    const w=lvHead('Hóa đơn & ngân hàng',stp(0)+dots(log,i,3),'So hóa đơn với <b>thẻ xanh</b>. Dòng nào khác → bấm nó. Giống hết → <b>Tất cả khớp</b>.','C');
    w.innerHTML=`<div class="pair"><div class="doc client"><h4>Thông tin khách hàng <span>đúng</span></h4>${CF.map(([k,l])=>`<div class="fld"><em>${l.replace(' người mua','')}</em><span>${esc(CLIENT[k])}</span></div>`).join('')}</div>
     <div class="doc book"><h4>Hóa đơn ${it.no} <span>${esc(it.seller)}</span></h4>${CF.map(([k,l])=>`<button type="button" class="fld" data-k="${k}"><em>${l}</em><span>${esc(it.b[k])}</span></button>`).join('')}</div></div>
     <div class="row" id="act"><button class="btn main" id="okall">Tất cả khớp</button></div>`;
    $$('button.fld',w).forEach(x=>x.onclick=()=>ansI(x.dataset.k,x));$('#okall').onclick=()=>ansI('none',$('#okall'));
    $('#hint').onclick=()=>hint('C',it.t==='none'?'Hóa đơn này <b>khớp hết</b>.':`Soi kỹ dòng <b>${CF.find(f=>f[0]===it.t)[1]}</b>.`);
    say(i===0?'Hóa đơn phải ghi <b>đúng thông tin người mua</b>, nếu không có thể mất quyền khấu trừ thuế.':`Hóa đơn ${i+1}/3.`,'think')};
  const ansI=(c,btn)=>{const it=inv[i],ok=it.t===c;log[i]=ok;if(ok)LV.score++;stamp(ok);
    $$('button.fld,#okall').forEach(x=>x.disabled=true);
    if(it.t==='none')$('#okall').classList.add('right');else $(`button.fld[data-k="${it.t}"]`).classList.add('good');
    if(!ok)(btn.id==='okall'?btn.classList.add('pick'):btn.classList.add('bad'));
    $('#act').innerHTML=`${mark(ok)}<button class="btn main" id="nx">${i<2?'Hóa đơn tiếp theo':'Sang ghép ngân hàng'}</button>`;
    $('#nx').onclick=()=>{i++;i<3?showI():bankStep()};$('#nx').focus();
    say((ok?'Chính xác! ':'Chưa đúng, chỗ <b>xanh</b> là đáp án. ')+whyI[it.t],ok?'happy':'worry')};
  const bankStep=()=>{const L='abcd';let sel=null,m=0,wrongN=0,wrong=[];
    const sg=x=>(x.dir>0?'+':'−')+money(x.amt),am=x=>`<b class="amt ${x.dir>0?'in':'out'}">${sg(x)}</b>`;
    const row=x=>`<button type="button" class="ln${x.tag?' pd':''}${x.id===sel?' sel':''}${m===4&&!x.tag?' orph':''}${wrong.includes(x.id)?' wrong':''}" data-id="${x.id}" ${x.tag||m===4?'disabled':''}><span class="t">${x.tag||''}</span><span>${esc(x.d)}</span>${am(x)}</button>`;
    const draw=()=>{const fin=m===4,orph=bank.concat(led).filter(x=>!x.tag);
      const w=lvHead('Hóa đơn & ngân hàng',stp(1)+`<span class="chip">Đã ghép ${m}/4</span>`,fin?'Đọc giải thích các <b>dòng còn lại</b>, rồi bấm <b>Hoàn tất Level 4</b>.':sel?'Giờ bấm dòng <b>cùng số tiền</b> ở cột <b>phải</b>.':'Bấm 1 dòng ở cột <b>trái</b> (ngân hàng) trước.','C');
      w.innerHTML=`<div class="rec"><div class="doc"><h4>Sổ phụ ngân hàng <span>TK ${CLIENT.acct}</span></h4>${bank.map(row).join('')}</div><div class="doc book"><h4>Sổ chi tiết TK 112 <span>sổ công ty</span></h4>${led.map(row).join('')}</div></div>
       ${fin?`<div class="recon"><h4 style="margin:0">Các khoản chênh lệch & lý do</h4><ul>${orph.map(x=>`<li><span class="rl"><span>${esc(x.d)}</span>${am(x)}</span><span class="why">${esc(x.why[0].toUpperCase()+x.why.slice(1))}.</span></li>`).join('')}</ul></div>`:''}
       <div class="row end">${fin?'<button class="btn main" id="nx">Hoàn tất Level 4</button>':''}</div>`;
      wrong=[];$$('.ln:not(:disabled)',w).forEach(x=>x.onclick=()=>click(x.dataset.id));
      $('#hint').onclick=()=>{const s=bank.find(x=>x.id===sel);if(s&&s.pid!==null){const t=led.find(x=>x.pid===s.pid);hint('C',`Dòng bạn chọn ghép với <b>${esc(t.d)}</b>.`)}else hint('C',s?'Dòng này <b>không có cặp</b>: là khoản chênh lệch, cứ để lại.':'Chọn 1 dòng <b>bên trái</b> trước. Mẹo: bắt đầu từ số tiền lớn nhất.')};
      if(fin){$('#nx').onclick=()=>{LV.score+=Math.max(0,4-wrongN)-(LV.pairs||0);LV.pairs=0;endLevel()};say('Ghép xong 4 cặp! Các dòng còn lại là <b>chênh lệch</b> cần giải thích.','proud')}};
    const click=id=>{if(id[0]==='b'){sel=id;draw();blip();say('Đã chọn! Giờ bấm dòng khớp bên <b>sổ TK 112</b>.','idle');if(VW()<=600){const bk=$('.rec .book');if(bk)bk.scrollIntoView({behavior:RM?'auto':'smooth',block:'start'})}return}
      const b=bank.find(x=>x.id===sel),l=led.find(x=>x.id===id);if(!b){say('Bấm một dòng bên <b>trái</b> trước nhé.','think');return}
      if(b.pid!==null&&b.pid===l.pid){b.tag=l.tag=L[m++];good();LV.score++;starBurst(1);LV.pairs=(LV.pairs||0)+1;sel=null;draw();if(m<4)say(`Khớp! Còn ${4-m} cặp.`,'happy');return}
      wrongN++;stamp(false);sel=null;wrong=[b.id,l.id];draw();
      if(b.pid===null)say(`Dòng ${esc(b.d)} <b>không có cặp</b> đâu.`,'worry');
      else if(String(b.amt).split('').sort().join('')===String(l.amt).split('').sort().join(''))say('Cẩn thận! Hai số trông giống nhưng bị <b>đảo chữ số</b>.','wow');
      else say(`Không khớp: ${sg(b)} và ${sg(l)}.`,'worry')};
    /* sao hiển thị tạm khi ghép đúng: tính vào LV.score, cuối level trừ lại theo số lần sai */
    draw();say('Bước cuối! Ghép từng cặp <b>trái ↔ phải</b>.','think')};
  showI()}

/* ---------- Khảo sát cuối ---------- */
function vSurvey(){const b=shell();ST.survey=ST.survey||{gapSelf:[],y1:[],y2:[]};const S=ST.survey,V=A.SURVEY;
  const lk=(k,q)=>`<div class="likert"><p>${q}</p><div class="scale" data-k="${k}">${V.scale.map((s,v)=>`<button type="button" data-v="${v+1}" class="${S[k]===v+1?'on':''}"><b>${v+1}</b>${s}</button>`).join('')}</div></div>`;
  const ch=(k,list,multi,max)=>`<div class="chips" data-k="${k}" data-multi="${multi?1:0}" data-max="${max||9}">${list.map(([v,t])=>`<button type="button" data-v="${esc(v)}" class="${(multi?(S[k]||[]).includes(v):S[k]===v)?'on':''}">${esc(t)}</button>`).join('')}</div>`;
  b.innerHTML=`<h2>Khảo sát ngắn</h2><p class="muted" style="font-weight:700">Khoảng 2 phút · xong là mở kết quả và lộ trình</p>
   ${steps([['tap','Chấm 1–5'],['q','Chọn phần còn yếu'],['read','Chọn việc cho năm 1–2']])}
   <h3>1 · Cảm nhận của bạn</h3>${V.likert.map(x=>lk(x.k,x.q)).join('')}
   <h3>2 · Phần nào bạn thấy mình còn yếu nhất? <small class="muted">(chọn tối đa 2)</small></h3>${ch('gapSelf',A.GROUPS.map(g=>[g.id,g.vi]).concat([['unknown','Mình chưa rõ']]),1,2)}
   <h3 style="margin-top:16px">3 · Mục tiêu nghề nghiệp</h3>${ch('goal',Object.entries(A.GOALS).map(([k,g])=>[k,g.t+' · '+g.s]),0)}
   <h3 style="margin-top:16px">4 · Bạn đã biết năm 1–2 cần chuẩn bị gì chưa?</h3>${ch('plan',V.plan,0)}
   <h3 style="margin-top:16px">Việc bạn muốn làm trong năm 1 <small class="muted">(tối đa 2)</small></h3>${ch('y1',V.y1.map(x=>[x,x]),1,2)}
   <h3 style="margin-top:16px">Việc bạn muốn làm trong năm 2 <small class="muted">(tối đa 2)</small></h3>${ch('y2',V.y2.map(x=>[x,x]),1,2)}
   <h3 style="margin-top:16px">5 · Góp ý cho game <small class="muted">(không bắt buộc)</small></h3>
   <textarea class="inp" id="cm" maxlength="500" placeholder="Bạn thích gì, muốn sửa gì?">${esc(S.comment||'')}</textarea>
   <label class="consent"><input type="checkbox" id="sh" ${S.share?'checked':''}><span>Đăng góp ý này lên <b>Góc góp ý</b> (ẩn danh)</span></label>
   <div class="row end"><span class="muted" id="miss" style="font-weight:700"></span><button class="btn main" id="ok">Xem kết quả & lộ trình</button></div>`;
  const ready=()=>{const miss=[];V.likert.forEach(x=>{if(!S[x.k])miss.push('cảm nhận')});if(!S.gapSelf.length)miss.push('phần còn yếu');if(!S.goal)miss.push('mục tiêu');if(!S.plan)miss.push('kế hoạch');
    $('#miss').textContent=miss.length?'Còn thiếu: '+[...new Set(miss)].join(', '):'';$('#ok').disabled=!!miss.length};
  $$('.scale',b).forEach(s=>s.onclick=e=>{const x=e.target.closest('button');if(!x)return;S[s.dataset.k]=+x.dataset.v;$$('button',s).forEach(y=>y.classList.toggle('on',y===x));save();ready()});
  $$('.chips',b).forEach(c=>c.onclick=e=>{const x=e.target.closest('button');if(!x)return;const k=c.dataset.k,v=x.dataset.v;
    if(c.dataset.multi==='1'){let a=S[k]||[];if(k==='gapSelf'){a=v==='unknown'?(a.includes('unknown')?[]:['unknown']):a.filter(z=>z!=='unknown')}
      if(a.includes(v))a=a.filter(z=>z!==v);else if(a.length<+c.dataset.max)a=a.concat(v);else{say(`Chọn tối đa ${c.dataset.max} thôi nhé.`,'think');return}S[k]=a;$$('button',c).forEach(y=>y.classList.toggle('on',a.includes(y.dataset.v)))}
    else{S[k]=v;$$('button',c).forEach(y=>y.classList.toggle('on',y===x))}save();ready()});
  $('#cm').oninput=()=>{S.comment=$('#cm').value.slice(0,500)};$('#sh').onchange=()=>{S.share=$('#sh').checked};
  $('#ok').onclick=async()=>{S.comment=$('#cm').value.trim().slice(0,500);S.at=Date.now();
    const post=testScore(ST.post);if(post){const lo=Math.min(...Object.values(post.gp));S.gapObj=lo<100?A.GROUPS.filter(g=>post.gp[g.id]===lo).map(g=>g.id):[];
      S.gapMatch=S.gapSelf.some(g=>S.gapObj.includes(g))}
    if(S.share&&S.comment&&!S.posted){S.posted=1;await postFeedback(S.comment,'Nội dung')}
    go('report')};
  back(b,()=>go('hub'));ready();say('Câu trả lời thật lòng giúp '+A.TEAM+' làm game tốt hơn. Không có đúng sai đâu!','happy');
}

/* ---------- Báo cáo cá nhân + bản đồ lộ trình ---------- */
const XI=(b)=>I(b);
Object.assign(ICON,{
 bolt:XI('<path d="M36 6L14 36h14l-4 22 22-30H32z" fill="#ffd36e"/>'),
 globe:XI('<circle cx="32" cy="32" r="22" fill="#d5ecff"/><path d="M10 32h44M32 10c-10 12-10 32 0 44M32 10c10 12 10 32 0 44"/>'),
 laptop:XI('<rect x="12" y="14" width="40" height="26" rx="4" fill="#e4dcff"/><path d="M6 48h52l-4 6H10z" fill="#fff"/>'),
 ai:XI('<rect x="14" y="14" width="36" height="36" rx="8" fill="#ffd3e4"/><path d="M24 40l6-16 6 16M26 35h8M42 24v16M22 8v6M32 8v6M42 8v6M22 50v6M32 50v6M42 50v6M8 22h6M8 32h6M8 42h6M50 22h6M50 32h6M50 42h6"/>')});
const SKI={solve:'search',talk:'mail',go:'tap',press:'bolt',think:'q',risk:'lock',en:'globe',tech:'laptop',data:'chart',ai:'ai'};
const avgN=a=>{a=a.filter(x=>x!=null&&!isNaN(x));return a.length?a.reduce((x,y)=>x+y,0)/a.length:null};
function evalRun(R){const pre=testScore(R.pre),post=testScore(R.post),S=R.survey||{};
  const st=Object.values(R.lv||{}).reduce((s,l)=>s+(l.done?l.score||0:0),0),improved=!!(pre&&post&&post.s>pre.s),aware=(S.understand||0)>=4;
  return {pre,post,S,st,improved,aware,ok:st>=A.REWARD.minStars&&(improved||aware),code:'G8-'+String(R.pid).replace(/^AH-/,'')}}
function compNow(R){const post=testScore(R.post),lv=id=>R.lv&&R.lv[id]&&R.lv[id].done?R.lv[id].pct:null,g=k=>post?post.gp[k]:null,t3=R.lv&&R.lv[3]||{};
  const v={dc:avgN([g('dc'),lv(1)]),th:avgN([g('th'),lv(4)]),ks:avgN([g('ks'),lv(2)]),nh:avgN([g('nh'),lv(4)]),kh:avgN([g('kh'),t3.rap,t3.pro]),risk:avgN([t3.best!=null?t3.best/5*100:null,t3.pro]),en:null,data:null};
  const o={};Object.keys(v).forEach(k=>o[k]=v[k]==null?0:v[k]>=80?3:v[k]>=50?2:1);return o}
function weakest(post){if(!post)return 'none';const lo=Math.min(...Object.values(post.gp));if(lo>=100)return 'none';return A.GROUPS.find(g=>post.gp[g.id]===lo).id}
const ddmm=d=>d2(d.getDate())+'/'+d2(d.getMonth()+1);
function plan30(R){const w=weakest(testScore(R.post)),t0=new Date(R.survey&&R.survey.at||Date.now());t0.setHours(0,0,0,0);
  return A.D30.map(x=>{const a=new Date(t0),b=new Date(t0);a.setDate(a.getDate()+x.d[0]-1);b.setDate(b.getDate()+x.d[1]-1);
    return {wk:`Ngày ${x.d[0]}–${x.d[1]}`,dt:`${ddmm(a)} – ${ddmm(b)}`,t:x.t.replace('{course}',A.COURSE[w]).replace('{gap}',A.GAPX[w])}})}
function roadData(){const g=ST.survey&&ST.survey.goal||'local',y=Math.max(0,Math.min(4,ST.profile.year)),G=A.GOALS[g];
  const R=A.ROADMAP.map((r,k)=>({t:r.t,f:r.f,a:k===0?plan30(ST).map(p=>`${p.wk} (${p.dt}): ${p.t}`):r.a.map(x=>x.replace('{firm}',G.firm))}));
  return {g,y,here:Math.min(4,y+1),R,G}}
function softFocus(R){const t=R.lv&&R.lv[3]||{},f=new Set();if(t.rap!=null&&t.rap<65)f.add('talk');if(t.pro!=null&&t.pro<65)f.add('risk');if(t.best!=null&&t.best<5)f.add('think');
  const l4=R.lv&&R.lv[4];if(l4&&l4.pct<80)f.add('solve');if(!f.size)f.add('go');return f}
const titleOf=(E)=>E.post&&E.post.s>=8?'Thám tử số liệu':E.post&&E.post.s>=6?'Trợ lý triển vọng':'Tân binh kiểm toán';
function vReport(){const b=shell(),E=evalRun(ST),{pre,post,S}=E,{g,y,here,R,G}=roadData();
  const d=post&&pre?post.s-pre.s:null,narrow=VW()<600,yi=Math.min(3,y),now=compNow(ST),focus=softFocus(ST);
  if(!ST.reward||ST.reward.ok!==E.ok||ST.reward.stars!==E.st){ST.reward={ok:E.ok,code:E.ok?E.code:'',stars:E.st,at:Date.now()};save()}
  const labels=['30 ngày đầu','Năm 1','Năm 2','Năm 3','Năm 4'];
  const pos=mapLayout(5,narrow),W=narrow?800:1600,H=narrow?1000:900,P30=plan30(ST),MX=A.REWARD.maxStars;
  const cell=(lv,cls)=>lv?`<td class="l${lv} ${cls||''}">${A.LVNAME[lv-1]}</td>`:`<td class="na ${cls||''}">Tự đánh giá</td>`;
  b.innerHTML=`<div class="hero"><div class="who">${avatar(ME('happy'))}</div><div><span class="ttl">${titleOf(E)}</span><h2>Tổng kết ngày làm việc của ${who()}</h2>
    <p class="muted" style="font-weight:700;margin:0">Mã ID ${ST.pid} · Mục tiêu: ${esc(G.t)}</p>
    <div class="big"><div><span>Sao thu thập</span><b>${STARI} ${E.st}<small class="muted">/${MX}</small></b></div><div><span>Trước → sau</span><b>${pre?pre.s:'–'} → ${post?post.s:'–'}<small class="muted">/10</small></b></div>
    <div><span>Thay đổi</span><b class="${d>0?'up':d<0?'down':''}">${d==null?'–':(d>0?'+':'')+d}</b></div><div><span>Level xong</span><b>${A.LEVELS.filter(l=>ST.lv[l.id]&&ST.lv[l.id].done).length}/4</b></div></div></div></div>
   <div class="ticket ${E.ok?'':'lock'}"><div class="l"><small style="font-weight:800;color:var(--rose)">PHẦN THƯỞNG</small><h3>${esc(A.REWARD.name)}</h3>
    ${E.ok?`<p style="margin:0;font-weight:700">Bạn đã thu thập đủ sao và ${E.improved?'điểm sau game <b>tăng</b> so với lúc đầu':'tự đánh giá <b>hiểu rõ hơn</b> công việc kiểm toán'}. Đưa mã bên cạnh cho <b>${esc(A.TEAM)}</b> để nhận voucher.</p>`
      :`<p style="margin:0;font-weight:700">Cần <b>${A.REWARD.minStars} sao</b> và ghi nhận cải thiện (điểm sau cao hơn trước, hoặc tự đánh giá hiểu rõ hơn ≥ 4/5).</p><div class="prog"><i style="width:${Math.min(100,E.st/A.REWARD.minStars*100)}%"></i></div><small class="muted" style="font-weight:800">${E.st}/${A.REWARD.minStars} sao · ${E.improved||E.aware?'đã có cải thiện':'chưa ghi nhận cải thiện'}</small>`}</div>
    <div class="r">${E.ok?`<small>Mã nhận quà</small><b>${E.code}</b><small class="muted">kèm mã ID ${ST.pid}</small>`:`<small>Chưa mở khóa</small><b>🔒</b>`}</div></div>
   <div class="grid2"><div class="panel"><h3>Từng nhóm việc · trước và sau</h3><div class="legend"><span style="--c:#c9bdf2">Trước</span><span style="--c:#e2558f">Sau</span></div>
    <div class="bars st">${A.GROUPS.map(x=>`<div class="br"><span>${x.vi}</span><span class="two"><span class="tr"><i style="width:${pre?pre.gp[x.id]:0}%;background:#c9bdf2"></i></span><span class="tr"><i style="width:${post?post.gp[x.id]:0}%;background:#e2558f"></i></span></span><b>${post?post.gp[x.id]:'–'}</b></div>`).join('')}</div>
    <p class="note">Mỗi nhóm có 2 câu. Số bên phải là % đúng sau khi chơi.</p>
    <p style="margin-top:10px;font-weight:700">${S.gapMatch?'Bạn đã <b class="up">nhận ra đúng</b> phần mình còn yếu.':weakest(post)!=='none'?`Phần cần bù nhất: <b>${A.GROUPS.find(x=>x.id===weakest(post)).vi}</b>.`:''}</p></div>
   <div class="panel"><h3>30 ngày đầu tiên · 3 việc làm ngay</h3><ol class="d30">${P30.map(p=>`<li><time><b>${p.wk}</b>${p.dt}</time><span>${esc(p.t)}</span></li>`).join('')}</ol></div></div>
   <div class="panel" style="margin-top:16px"><h3>Ma trận năng lực (competency map)</h3><p class="note" style="margin-top:0">Ô viền đậm là mức của bạn hôm nay (đo từ game). Các cột năm là mức cần đạt. Ô viền vàng: còn thiếu so với mục tiêu ${A.YEARS[yi]}.</p>
    <div class="tblw"><table class="cmx"><thead><tr><th>Năng lực</th><th>Bạn hôm nay</th><th>Năm 1</th><th>Năm 2</th><th>Năm 3</th><th>Năm 4</th></tr></thead><tbody>
    ${A.COMP.map(c=>`<tr><td>${c.t}</td>${cell(now[c.k],'now'+(now[c.k]&&now[c.k]<c.tg[yi]?' gap':''))}${c.tg.map(v=>cell(v)).join('')}</tr>`).join('')}</tbody></table></div>
    <div class="legend"><span style="--c:#f2ecfb">Nhận biết</span><span style="--c:#d9ccf7">Thực hành</span><span style="--c:#9d8bea">Thành thạo</span></div></div>
   <div class="panel" style="margin-top:16px"><h3>Trau dồi kỹ năng mềm</h3><p style="font-weight:700">${esc(A.SOFT.intro)} Ô vàng là phần nên ưu tiên với bạn (dựa trên cách bạn xử lý tình huống trong game).</p>
    <div class="soft">${A.SOFT.gaps.map(([k,t,x])=>`<div class="sk ${focus.has(k)?'focus':''}">${ICON[SKI[k]]}<span><b>${t}</b>${esc(x)}</span></div>`).join('')}</div>
    <h3 style="margin-top:14px">Năng lực gần như bắt buộc</h3><div class="soft">${A.SOFT.must.map(([k,t,x])=>`<div class="sk must">${ICON[SKI[k]]}<span><b>${t}</b>${esc(x)}</span></div>`).join('')}</div>
    <div class="aibox">${ICON.ai}<span>${esc(A.SOFT.ai)}</span></div></div>
   <h3 style="margin-top:20px">Bản đồ lộ trình sự nghiệp 3–4 năm · ${esc(G.t)}</h3>
   <div class="mapwrap"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${mapSVG(W,H,pos.map(p=>[p[0]*W/100,p[1]*H/100]),9)}</svg>
   ${labels.map((l,k)=>`<div class="stn ${k===here?'cur':k<here?'done':''}" style="left:${pos[k][0]}%;top:${pos[k][1]}%"><span class="pin">${k===here?avatar(ME('happy')):k===0?HEART:k===4?PINI:STARI}</span><span class="lb">${l}<small>${k===here?'Bạn ở đây':k===0?'Bắt đầu ngay':esc(R[k].f)}</small></span></div>`).join('')}</div>
   <div class="stcards">${R.map((r,k)=>`<div class="stcard ${k===here?'now':''}"><h4>${r.t}</h4><div class="fc">${esc(r.f)}</div><ul>${r.a.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>${k===1&&S.y1&&S.y1.length?`<p class="fc" style="margin:6px 0 0">Bạn chọn: ${esc(S.y1.join(', '))}</p>`:''}${k===2&&S.y2&&S.y2.length?`<p class="fc" style="margin:6px 0 0">Bạn chọn: ${esc(S.y2.join(', '))}</p>`:''}</div>`).join('')}</div>
   <p class="note">Lộ trình mang tính tham khảo. Điều kiện dự thi CPA Việt Nam theo Thông tư 91/2017/TT-BTC và văn bản sửa đổi; ACCA có thể thay đổi cấu trúc môn.</p>
   <div class="row"><button class="btn main" id="pdf">Tải báo cáo PDF</button><button class="btn" id="fb">Góc góp ý</button><button class="btn" id="np">Người chơi mới</button><span class="muted" id="pm" style="font-weight:700"></span></div>`;
  back(b,()=>go('survey'));
  $('#pdf').onclick=exportPDF;$('#fb').onclick=()=>location.hash='gopy';$('#np').onclick=()=>{ST=blank();save();go('reg')};
  if(!ST.celebrated){ST.celebrated=Date.now();save();fanfare();fireworks(4200)}
  say(E.ok?`Chúc mừng ${who()}! Bạn nhận được <b>voucher</b>. Tải báo cáo PDF về để theo dõi lộ trình nhé.`:d>0?`Tăng <b>${d} câu</b> so với lúc đầu! Tải báo cáo PDF về để theo dõi nhé.`:'Xem ma trận năng lực và lộ trình bên dưới. Tải PDF về để theo dõi nhé!',E.ok||d>0?'proud':'happy');
}
function loadScript(src){return new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=rej;document.head.appendChild(s)})}
const LIBS={pdf:'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js',chart:'https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.min.js'};
const libReady={};const need=k=>libReady[k]||(libReady[k]=loadScript(LIBS[k]));
async function saveFile(name,data,type){const dl=await cap('downloads');const blob=data instanceof Blob?data:new Blob([data],{type:type||'text/plain'});
  if(dl){try{await dl.save({filename:name,data:blob});return 'ok'}catch(e){return e&&e.code==='declined'?'declined':'err'}}
  try{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000);return 'ok'}catch(e){return 'err'}}
function wrap(t,n){const w=String(t).split(' '),out=[];let l='';w.forEach(x=>{if((l+' '+x).trim().length>n){if(l)out.push(l);l=x}else l=(l+' '+x).trim()});if(l)out.push(l);return out}
const F_SVG='Nunito,Arial,sans-serif';
const TX=(x,yy,s,size,wt,fill,anchor)=>`<text x="${x}" y="${yy}" font-family="${F_SVG}" font-size="${size}" font-weight="${wt||600}" fill="${fill||'#3a2f5b'}" ${anchor?`text-anchor="${anchor}"`:''}>${esc(s)}</text>`;
function posterSVG(){const W=1123,H=794,{y,here,R,G}=roadData(),E=evalRun(ST);
  const labels=['30 ngày đầu','Năm 1','Năm 2','Năm 3','Năm 4'],mw=1063,mh=230,mx=30,my=108;
  const pts=labels.map((_,k)=>[mx+mw*(.08+k*.21),my+mh*(k%2?.32:.64)]);
  let s=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#fff5fa"/>`;
  s+=TX(36,54,'Lộ trình sự nghiệp kiểm toán 3–4 năm'+(nameOf(ST.pid)?' · '+nameOf(ST.pid):''),30,800)+TX(36,84,`Mã ID ${ST.pid} · Mục tiêu: ${G.t} · Đang học: ${A.YEARS[ST.profile.year]||''} · ${new Date().toLocaleDateString('vi-VN')}`,15,600,'#776d93');
  s+=TX(W-36,54,'Audit Hunt: Fact or Fraud',22,800,'#e2558f','end')+TX(W-36,84,`★ ${E.st} sao · Điểm ${E.pre?E.pre.s:'–'} → ${E.post?E.post.s:'–'}/10`,16,800,'#3a2f5b','end');
  s+=`<g transform="translate(${mx} ${my})">${mapSVG(mw,mh,pts.map(p=>[p[0]-mx,p[1]-my]),9)}</g>`;
  pts.forEach((p,k)=>{const ic=k===here?'#ff8fbd':k===0?'#ffd3e4':k===4?'#e2558f':'#ffd36e';s+=`<circle cx="${p[0]}" cy="${p[1]}" r="21" fill="${ic}" stroke="#3a2f5b" stroke-width="4"/>`+TX(p[0],p[1]+7,String(k+1),19,800,'#3a2f5b','middle');
    s+=`<rect x="${p[0]-62}" y="${p[1]+26}" width="124" height="${k===here?42:26}" rx="10" fill="#fff" stroke="#3a2f5b" stroke-width="2.5"/>`+TX(p[0],p[1]+44,labels[k],14,800,'#3a2f5b','middle')+(k===here?TX(p[0],p[1]+61,'Bạn ở đây',12,800,'#e2558f','middle'):'')});
  const cw=(W-72-40)/5,yy=362;R.forEach((r,k)=>{const x=36+k*(cw+10);s+=`<rect x="${x}" y="${yy}" width="${cw}" height="400" rx="14" fill="${k===here?'#ffe3ee':'#fff'}" stroke="#3a2f5b" stroke-width="2.5"/>`+TX(x+12,yy+28,r.t,17,800);
    let ly=yy+48;wrap(r.f,25).forEach(l=>{s+=TX(x+12,ly,l,12.5,800,'#e2558f');ly+=16});ly+=6;
    r.a.forEach(a=>{wrap(a,26).slice(0,7).forEach((l,i)=>{s+=TX(x+(i?22:12),ly,(i?'':'• ')+l,12,600);ly+=15.5});ly+=7})});
  s+=TX(36,782,'Lộ trình tham khảo · '+A.TEAM,11,600,'#776d93');
  return s+'</svg>'}
function poster2SVG(){const W=1123,H=794,E=evalRun(ST),now=compNow(ST),yi=Math.min(3,Math.max(0,ST.profile.year)),focus=softFocus(ST);
  let s=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="#fff5fa"/>`;
  s+=TX(36,54,'Ma trận năng lực & kỹ năng mềm',30,800)+TX(W-36,54,'Audit Hunt: Fact or Fraud',22,800,'#e2558f','end')+TX(36,82,`Mã ID ${ST.pid} · ${titleOf(E)}`,15,700,'#776d93');
  const fill=[ '#ffffff','#f2ecfb','#d9ccf7','#9d8bea'],tx=['#776d93','#3a2f5b','#3a2f5b','#ffffff'],x0=36,cw0=210,cw=72,rh=40,top=104;
  ['Năng lực','Hôm nay','Năm 1','Năm 2','Năm 3','Năm 4'].forEach((h,i)=>{s+=TX(i?x0+cw0+(i-1)*(cw+4)+cw/2:x0,top+16,h,13.5,800,'#3a2f5b',i?'middle':null)});
  A.COMP.forEach((c,r)=>{const yy=top+28+r*(rh+4);wrap(c.t,30).slice(0,2).forEach((l,i)=>{s+=TX(x0,yy+(i?33:17)+(wrap(c.t,30).length>1?0:8),l,13,700)});
    [now[c.k]].concat(c.tg).forEach((v,i)=>{const x=x0+cw0+i*(cw+4),isNow=i===0;s+=`<rect x="${x}" y="${yy}" width="${cw}" height="${rh}" rx="8" fill="${isNow&&v?['','#ffe2ec','#ffb6d0','#e2558f'][v]:fill[v]}" stroke="${isNow?(v&&v<c.tg[yi]?'#e0a100':'#3a2f5b'):'none'}" stroke-width="${isNow?3:0}" ${v?'':'stroke-dasharray="4 3"'}/>`+TX(x+cw/2,yy+25,v?A.LVNAME[v-1]:'Tự đ.giá',11.5,800,isNow&&v===3?'#fff':tx[v],'middle')})});
  const sx=36+cw0+5*(cw+4)+24,sw=W-36-sx;s+=TX(sx,top+16,'Kỹ năng mềm cần trau dồi',17,800);let yy=top+30;
  A.SOFT.gaps.forEach(([k,t,x])=>{const f=focus.has(k);s+=`<rect x="${sx}" y="${yy}" width="${sw}" height="44" rx="10" fill="${f?'#fff1bd':'#fff'}" stroke="${f?'#e2558f':'#3a2f5b'}" stroke-width="${f?3:1.5}"/>`+TX(sx+12,yy+18,t+(f?'  · ưu tiên':''),13.5,800,f?'#c93f73':'#3a2f5b')+TX(sx+12,yy+35,x,12,600);yy+=50});
  s+=TX(sx,yy+18,'Gần như bắt buộc:',13.5,800,'#1f7a52')+TX(sx,yy+36,A.SOFT.must.map(m=>m[1]).join(' · '),13.5,700,'#1f7a52');yy+=48;
  wrap(A.SOFT.ai,70).forEach(l=>{s+=TX(sx,yy+12,l,12.5,700,'#3a2f5b');yy+=17});
  const py=top+28+A.COMP.length*(rh+4)+14,pw=cw0+5*(cw+4)-4;s+=TX(x0,py+16,'30 ngày đầu tiên · 3 việc làm ngay',17,800);
  plan30(ST).forEach((p,i)=>{const bx=x0+i*(pw/3),bw=pw/3-8;s+=`<rect x="${bx}" y="${py+26}" width="${bw}" height="128" rx="12" fill="#fff8e1" stroke="#3a2f5b" stroke-width="1.5"/>`+TX(bx+10,py+46,p.wk+' · '+p.dt,12.5,800,'#c93f73');
    wrap(p.t,28).slice(0,6).forEach((l,j)=>{s+=TX(bx+10,py+66+j*15.5,l,12,600)})});
  const vy=H-120;s+=`<rect x="36" y="${vy}" width="${W-72}" height="84" rx="16" fill="${E.ok?'#ffe7ef':'#f1edf6'}" stroke="#3a2f5b" stroke-width="3" stroke-dasharray="${E.ok?'0':'8 6'}"/>`;
  s+=TX(56,vy+32,'Phần thưởng: '+A.REWARD.name,20,800,E.ok?'#c93f73':'#776d93')+TX(56,vy+60,E.ok?`Mã nhận quà ${E.code} · đưa mã này cho ${A.TEAM}`:`Chưa mở khóa · cần ${A.REWARD.minStars} sao và ghi nhận cải thiện (đang có ${E.st} sao)`,14,700);
  s+=TX(W-56,vy+50,`★ ${E.st}/${A.REWARD.maxStars}`,30,800,'#3a2f5b','end');
  return s+'</svg>'}
async function svgCanvas(svg,W,H){const img=new Image();await new Promise((r,j)=>{img.onload=r;img.onerror=j;img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)});
  const c=document.createElement('canvas');c.width=W*2;c.height=H*2;c.getContext('2d').drawImage(img,0,0,c.width,c.height);return c}
async function exportPDF(){const m=$('#pm');m.textContent='Đang tạo PDF…';
  try{await need('pdf');const W=1123,H=794,c1=await svgCanvas(posterSVG(),W,H),c2=await svgCanvas(poster2SVG(),W,H);
    const doc=new window.jspdf.jsPDF({orientation:'landscape',unit:'px',format:[W,H],hotfixes:['px_scaling']});doc.addImage(c1.toDataURL('image/jpeg',.93),'JPEG',0,0,W,H);doc.addPage([W,H],'landscape');doc.addImage(c2.toDataURL('image/jpeg',.93),'JPEG',0,0,W,H);
    const r=await saveFile(`bao-cao-${ST.pid}.pdf`,doc.output('blob'),'application/pdf');m.textContent=r==='ok'?'Đã tạo PDF.':r==='declined'?'Đã hủy tải.':'Không tải được ở chế độ xem này.'}
  catch(e){m.textContent='Không tạo được PDF. Thử lại sau nhé.'}}

/* ---------- Góc góp ý (tường nổi) ---------- */
let FB=[],RP={},unsubF=null,unsubR=null,wallTimer=null;
async function postFeedback(t,cat){const id=Date.now().toString(36)+rnd(100,999),item={t:String(t).slice(0,500),cat,at:Date.now(),pid:ST?ST.pid:''};
  if(DB&&UID){try{const ref=DB.doc('feedback/'+UID);const s=await ref.get();const items=s.exists?JSON.parse(JSON.stringify(s.data().items||{})):{};items[id]=item;await ref.set({items});return true}catch(e){return false}}
  const L=LS.get(FBK)||{};L['local~'+id]=item;LS.set(FBK,L);return true}
function fbLoad(cb){if(DB){if(!unsubF){unsubF=DB.collection('feedback').onSnapshot(s=>{FB=[];s.docs.forEach(d=>{const it=(d.data()||{}).items||{};Object.entries(it).forEach(([k,v])=>FB.push(Object.assign({key:d.id+'~'+k},v)))});cb()},()=>cb());
    unsubR=DB.collection('replies').onSnapshot(s=>{RP={};s.docs.forEach(d=>RP[d.id]=d.data());cb()},()=>{})}}
  else{FB=Object.entries(LS.get(FBK)||{}).map(([k,v])=>Object.assign({key:k},v));RP=LS.get(RPK)||{};cb()}}
function stopWall(){if(unsubF){try{unsubF()}catch(e){}unsubF=null}if(unsubR){try{unsubR()}catch(e){}unsubR=null}clearTimeout(wallTimer)}
const CATS=['Giao diện','Nội dung','Lỗi','Khác'];
async function vWall(){toTop();view.innerHTML=`<div class="stage gut" style="grid-template-columns:minmax(0,1fr)"><section class="board" id="board"></section></div>`;const b=$('#board');let cat='Nội dung',open=null;
  const admin=ADMIN_OK&&(SYNC==='local'||CAN_ADMIN);
  const draw=()=>{FB.sort((a,c)=>c.at-a.at);const notes=FB.slice(0,16);
    b.innerHTML=`<button type="button" class="back" id="bk">‹ Quay lại</button><h2>Góc góp ý</h2>
     ${steps([['tap','Viết góp ý'],['read','Góp ý tự nổi lên tường'],[null,A.TEAM+' đánh dấu khi đã sửa']])}
     <div class="fbform"><div><label class="fld-l" for="ft" style="margin-top:0">Góp ý của bạn (ẩn danh)</label><textarea class="inp" id="ft" maxlength="500" placeholder="Ví dụ: Level 2 hơi khó đọc lịch…"></textarea>
     <div class="chips" id="fc" style="margin-top:8px">${CATS.map(c=>`<button type="button" data-v="${c}" class="${c===cat?'on':''}">${c}</button>`).join('')}</div></div><button class="btn main" id="fs">Gửi</button></div><p class="muted" id="fm" style="font-weight:700;min-height:1.4em"></p>
     <div class="wall" id="wall">${notes.length?notes.map((n,k)=>{const r=RP[n.key]||{};const dur=18+(k*7)%12;return `<button type="button" class="note-f" data-k="${esc(n.key)}" style="left:${(k*37)%78+2}%;animation-duration:${dur}s;animation-delay:-${(k*dur/notes.length*1.7).toFixed(1)}s;background:${['#fff','#ffe8f1','#efe9ff','#e6f8ef','#fff6d6'][k%5]}">${esc(n.t.slice(0,120))}${n.t.length>120?'…':''}<small>${esc(n.cat||'')}</small>${r.st?`<span class="st ${r.st==='done'?'done':''}">${r.st==='done'?'Đã sửa':'Đã xem'}</span>`:''}</button>`}).join(''):'<p style="padding:30px;text-align:center;font-weight:800">Chưa có góp ý nào. Bạn là người đầu tiên nhé!</p>'}</div>
     <div id="det"></div>
     <h3 style="margin-top:18px">Tất cả góp ý (${FB.length})</h3><div class="fblist">${FB.map(n=>{const r=RP[n.key]||{};return `<div class="fbi"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><b>${esc(n.cat||'Khác')}</b><small class="muted">${new Date(n.at).toLocaleString('vi-VN')}${r.st?` · ${r.st==='done'?'Đã sửa':'Đã xem'}`:''}</small></div><p style="margin:4px 0 0">${esc(n.t)}</p>${r.r?`<div class="rp">${esc(A.TEAM)}: ${esc(r.r)}</div>`:''}
      ${admin?`<div class="row" style="margin-top:8px"><button class="btn sm" data-a="seen" data-k="${esc(n.key)}">Đã xem</button><button class="btn sm mint" data-a="done" data-k="${esc(n.key)}">Đã sửa</button><input class="inp" style="flex:1 1 180px;padding:6px 10px;font-size:15px" data-r="${esc(n.key)}" placeholder="Trả lời…" value="${esc(r.r||'')}"><button class="btn sm lav" data-a="reply" data-k="${esc(n.key)}">Lưu trả lời</button></div>`:''}</div>`}).join('')}</div>`;
    $('#bk').onclick=toGame;
    $('#fc').onclick=e=>{const x=e.target.closest('button');if(!x)return;cat=x.dataset.v;$$('#fc button').forEach(y=>y.classList.toggle('on',y===x))};
    $('#fs').onclick=async()=>{const t=$('#ft').value.trim();if(t.length<3){$('#fm').textContent='Viết thêm chút nữa nhé.';return}$('#fs').disabled=true;const ok=await postFeedback(t,cat);$('#fm').textContent=ok?'Đã gửi! Góp ý của bạn sẽ nổi lên tường.':'Chưa gửi được. Bạn cần quyền đóng góp trên trang này.';blip();if(!DB)fbLoad(draw)};
    $('#wall').onclick=e=>{const x=e.target.closest('.note-f');if(!x)return;open=x.dataset.k;const n=FB.find(z=>z.key===open),r=RP[open]||{};$('#det').innerHTML=`<div class="fbi" style="margin-top:12px;background:var(--butter)"><b>${esc(n.cat||'')}</b><p style="margin:4px 0">${esc(n.t)}</p>${r.r?`<div class="rp">${esc(A.TEAM)}: ${esc(r.r)}</div>`:'<small class="muted">Chưa có phản hồi.</small>'}</div>`};
    $$('[data-a]',b).forEach(x=>x.onclick=async()=>{const k=x.dataset.k,a=x.dataset.a,cur=Object.assign({},RP[k]||{});if(a==='reply')cur.r=($(`[data-r="${CSS.escape(k)}"]`).value||'').slice(0,300);else cur.st=a;cur.at=Date.now();
      if(DB){try{await DB.doc('replies/'+k).set(cur)}catch(e){$('#fm').textContent='Chỉ người quản lý mới cập nhật được.'}}else{RP[k]=cur;LS.set(RPK,RP);draw()}})};
  b.innerHTML='<p style="font-weight:800">Đang tải góp ý…</p>';let painted=false;wallTimer=setTimeout(()=>{if(!painted)draw()},10000);
  fbLoad(()=>{painted=true;clearTimeout(wallTimer);const ta=$('#ft'),keep=ta?ta.value:'';draw();if(keep)$('#ft').value=keep});
}

/* ---------- Admin dashboard (có mật khẩu) ---------- */
let ROWS=null,unsubA=null,ADM=null;
const ADMK='ah1-admdata';
async function sha(t){const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}
function vLock(next){if(window.AHFB)return vLockWeb(next);view.innerHTML=`<div class="stage gut" style="grid-template-columns:minmax(0,1fr)"><section class="board" id="board"><div class="lock-card"><div style="width:84px;margin:0 auto">${ICON.lock}</div><h2>Khu vực quản lý</h2><p>Nhập mật khẩu để mở bảng điều khiển.</p>
  <input class="inp" type="password" id="pw" autocomplete="off" aria-label="Mật khẩu"><div class="row" style="justify-content:center"><button class="btn main" id="pwb" type="button">Mở khóa</button></div><p class="muted" id="lm" style="font-weight:700;min-height:1.4em"></p></div></section></div>`;
  back($('#board'),toGame);
  const go2=async()=>{let h='';try{h=await sha($('#pw').value)}catch(_){}
    if(h===A.ADMIN_HASH){ADMIN_OK=true;try{sessionStorage.setItem('ah1-adm',h)}catch(_){}next()}else{$('#lm').textContent='Sai mật khẩu.';$('#pw').value='';bad()}};
  $('#pwb').onclick=go2;$('#pw').onkeydown=e=>{if(e.key==='Enter')go2()};$('#pw').focus()}
function vLockWeb(next){view.innerHTML=`<div class="stage gut" style="grid-template-columns:minmax(0,1fr)"><section class="board" id="board"><div class="lock-card"><div style="width:84px;margin:0 auto">${ICON.lock}</div><h2>Khu vực quản lý</h2><p>Dành cho thành viên quản lý của nhóm. Đăng nhập bằng tài khoản Google đã được thêm vào danh sách quản lý.</p>
  <div class="row" style="justify-content:center"><button class="btn main" id="gsi" type="button">Đăng nhập bằng Google</button></div><p class="muted" id="lm" style="font-weight:700;min-height:1.4em"></p></div></section></div>`;
  back($('#board'),toGame);
  window.AHFB.currentEmail().then(e=>{if(e&&$('#lm'))$('#lm').textContent='Đang đăng nhập: '+e+' (chưa có quyền quản lý).'});
  $('#gsi').onclick=async()=>{$('#lm').textContent='Đang mở cửa sổ đăng nhập…';
    try{const r=await window.AHFB.adminSignIn();if(r==='ok'){$('#lm').textContent='Đăng nhập thành công, đang tải dữ liệu…';location.hash='admin';location.reload()}
      else $('#lm').textContent='Tài khoản này chưa có trong danh sách người quản lý.'}
    catch(e){$('#lm').textContent=e&&e.code==='auth/popup-closed-by-user'?'Bạn đã đóng cửa sổ đăng nhập.':'Không đăng nhập được ('+(e&&e.code||'lỗi')+').'}}}
function adminRows(cb){if(DB){if(unsubA)return cb();const t=setTimeout(()=>{ROWS=ROWS||[];cb()},10000);unsubA=DB.collection('responses').onSnapshot(s=>{clearTimeout(t);ROWS=[];s.docs.forEach(d=>{if(d.id==='_admin'){if(!ADM)ADM=JSON.parse(JSON.stringify(d.data()||{}));return}Object.values((d.data()||{}).runs||{}).forEach(r=>{if(r&&r.pid)ROWS.push(Object.assign({_doc:d.id},r))})});if(location.hash==='#admin')cb()},e=>{clearTimeout(t);ROWS=[];cb(e)})}
  else{ROWS=Object.values(LS.get(ALL)||{});ADM=ADM||LS.get(ADMK);cb()}}
async function admSave(){ADM.at=Date.now();if(DB){await DB.doc('responses/_admin').set(JSON.parse(JSON.stringify(ADM)))}else LS.set(ADMK,ADM)}
function metrics(R){const reg=R.filter(r=>r.profile&&r.profile.year>=0),pre=reg.filter(r=>r.pre&&r.pre.at),post=reg.filter(r=>r.post&&r.post.at),sv=reg.filter(r=>r.survey&&r.survey.at),pair=post.filter(r=>r.pre&&r.pre.at);
  const lvl=A.LEVELS.map(l=>({l,started:reg.filter(r=>r.lv&&r.lv[l.id]&&r.lv[l.id].started).length,done:reg.filter(r=>r.lv&&r.lv[l.id]&&r.lv[l.id].done).length,int:mean(reg.map(r=>r.lv&&r.lv[l.id]&&r.lv[l.id].interest).filter(Boolean)),pct:mean(reg.map(r=>r.lv&&r.lv[l.id]&&r.lv[l.id].done?r.lv[l.id].pct:null).filter(x=>x!=null))}));
  const grp=A.GROUPS.map(g=>({g,pre:mean(pair.map(r=>testScore(r.pre).gp[g.id])),post:mean(pair.map(r=>testScore(r.post).gp[g.id]))}));
  const lik=k=>mean(sv.map(r=>r.survey[k]).filter(Boolean));
  return {reg,pre,post,sv,pair,lvl,grp,preAvg:mean(pair.map(r=>testScore(r.pre).s)),postAvg:mean(pair.map(r=>testScore(r.post).s)),gain:mean(pair.map(r=>testScore(r.post).s-testScore(r.pre).s)),
    improvedN:pair.filter(r=>testScore(r.post).s>testScore(r.pre).s).length,voucherN:sv.filter(r=>evalRun(r).ok).length,
    gapRate:sv.length?sv.filter(r=>r.survey.gapMatch).length/sv.length*100:null,gapAware:sv.length?sv.filter(r=>(r.survey.gapSelf||[]).some(x=>x!=='unknown')).length/sv.length*100:null,
    planRate:sv.length?sv.filter(r=>r.survey.plan==='yes'||((r.survey.y1||[]).length&&(r.survey.y2||[]).length)).length/sv.length*100:null,
    sat:lik('sat'),und:lik('understand'),use:lik('useful'),rec:lik('recommend')}}
const gname=id=>(A.GROUPS.find(g=>g.id===id)||{}).sh||id;
function problemsOf(r){const post=testScore(r.post),S=r.survey||{},out=[];if(post){const w=A.GROUPS.filter(g=>post.gp[g.id]<100).sort((a,c)=>post.gp[a.id]-post.gp[c.id]).slice(0,2);if(w.length)out.push('Sai nhiều: '+w.map(g=>g.sh).join(', '))}
  const self=(S.gapSelf||[]).filter(x=>x!=='unknown');if(self.length)out.push('Tự nhận yếu: '+self.map(gname).join(', '));const t3=r.lv&&r.lv[3];if(t3&&t3.best!=null&&t3.best<4)out.push(`Level 3: ${t3.best}/5 câu chuẩn`);return out.join('; ')||'—'}
function comments(R){const c=R.filter(r=>r.survey&&r.survey.comment).map(r=>({k:'s~'+r.pid,t:r.survey.comment,who:r.pid}));FB.forEach(f=>{if(!c.some(x=>x.t===f.t))c.push({k:'f~'+f.key,t:f.t,who:f.cat||'Góc góp ý'})});return c}
let charts=[];
function vAdmin(){if(!ADMIN_OK)return vLock(vAdmin);
  view.innerHTML=`<div class="stage gut" style="grid-template-columns:minmax(0,1fr)"><section class="board" id="board"><p style="font-weight:800">Đang tải dữ liệu…</p></section></div>`;
  if(SYNC==='cloud'&&!CAN_ADMIN){$('#board').innerHTML=`<h2>Khu vực quản lý</h2><p>Mật khẩu đúng, nhưng tài khoản này không có quyền chỉnh sửa trang nên không đọc được dữ liệu người chơi.</p>`;back($('#board'),toGame);return}
  fbLoad(()=>{});adminRows(drawAdmin)}
function drawAdmin(err){const b=$('#board');if(!b||location.hash!=='#admin')return;const R=(ROWS||[]).slice().sort((a,c)=>a.startedAt-c.startedAt),M=metrics(R);
  ADM=ADM||{};ADM.notes=ADM.notes||{};ADM.log=ADM.log&&ADM.log.length?ADM.log:[{p:'',c:'',r:''}];ADM.picks=ADM.picks||[];
  const bar=(l,v,c,txt)=>`<div class="br"><span>${l}</span><span class="tr"><i style="width:${Math.max(0,Math.min(100,v||0))}%;background:${c}"></i></span><b>${txt}</b></div>`;
  const n=M.reg.length,rate=x=>n?x/n*100:null,CM=comments(R);
  b.innerHTML=`<button type="button" class="back" id="bk">‹ Quay lại</button><div class="qhead"><h2 style="margin:0">Bảng điều khiển đánh giá hiệu quả</h2><div class="row" style="margin:0"><button class="btn sm" id="fbk">Góc góp ý</button><button class="btn sm" id="lo">Khóa lại</button></div></div>
   <p class="muted" style="font-weight:700">${SYNC==='cloud'?'Dữ liệu chung của mọi người chơi, cập nhật trực tiếp.':'Đang xem dữ liệu lưu trên trình duyệt này (bản chạy thử).'}${err?' Lỗi đọc dữ liệu.':''}</p>
   <div class="kpis"><div class="kpi"><span>Bắt đầu</span><b>${n}</b></div><div class="kpi"><span>Hoàn thành</span><b>${M.sv.length}</b><small class="muted">${pctS(rate(M.sv.length))}</small></div>
    <div class="kpi"><span>Pre-test TB</span><b>${r1(M.preAvg)}</b><small class="muted">/10</small></div><div class="kpi"><span>Post-test TB</span><b>${r1(M.postAvg)}</b><small class="muted">/10</small></div>
    <div class="kpi"><span>Cải thiện TB</span><b class="${M.gain>0?'up':M.gain<0?'down':''}">${M.gain==null?'–':(M.gain>0?'+':'')+r1(M.gain)}</b><small class="muted">câu · ${M.improvedN}/${M.pair.length} người tăng</small></div>
    <div class="kpi"><span>Nhận diện đúng gap</span><b>${pctS(M.gapRate)}</b><small class="muted">tự nhận có gap ${pctS(M.gapAware)}</small></div><div class="kpi"><span>Có kế hoạch năm 1–2</span><b>${pctS(M.planRate)}</b></div><div class="kpi"><span>Hài lòng website</span><b>${r1(M.sat)}</b><small class="muted">/5</small></div><div class="kpi"><span>Đạt voucher</span><b>${M.voucherN}</b></div></div>
   <div class="grid2"><div class="panel"><h3>Pre-test và Post-test theo nhóm việc (% đúng)</h3><div class="figbox"><canvas id="c1"></canvas></div></div>
    <div class="panel"><h3>Thay đổi điểm của từng người</h3><div class="figbox"><canvas id="c2"></canvas></div></div>
    <div class="panel"><h3>Tỷ lệ hoàn thành từng chặng</h3><div class="bars st">${[['Pre-test',M.pre.length]].concat(M.lvl.map(x=>['Level '+x.l.id+' · '+x.l.t,x.done]),[['Post-test',M.post.length],['Khảo sát cuối',M.sv.length]]).map(([l,v])=>bar(l,rate(v),'#9d8bea',pctS(rate(v)))).join('')}</div></div>
    <div class="panel"><h3>Mức hứng thú từng level (1–5)</h3><div class="bars st">${M.lvl.map(x=>bar('Level '+x.l.id+' · '+x.l.t,x.int?x.int/5*100:0,'#ff9cc4',r1(x.int))).join('')}</div>
     <h3 style="margin-top:14px">Cải thiện theo nhóm việc (điểm %)</h3><div class="bars st">${M.grp.map(x=>{const d=x.pre==null?null:x.post-x.pre;return bar(x.g.vi,d==null?0:Math.abs(d),d<0?'#c93f73':'#3aa77a',d==null?'–':(d>0?'+':'')+Math.round(d))}).join('')}</div></div>
    <div class="panel"><h3>Khảo sát cuối (1–5)</h3><div class="bars st">${[['Hiểu công việc',M.und],['Thấy gap kế toán – thuế',M.use],['Hài lòng website',M.sat],['Giới thiệu bạn bè',M.rec]].map(([l,v])=>bar(l,v?v/5*100:0,'#7fcfae',r1(v))).join('')}</div></div>
    <div class="panel redpdf"><h3>Báo cáo PDF tổng hợp</h3><p style="font-size:14.5px">Tổng hợp từ dữ liệu người chơi: tổng quan, trước – sau theo nhóm việc, từng Level, khảo sát, vấn đề hay gặp, góp ý, chi tiết từng mã và các thay đổi đã làm.</p>
     <label class="fld-l" for="aver" style="margin-top:6px">Version đang thử</label><input id="aver" value="${esc(ADM.ver||A.VERSION)}" maxlength="12">
     <div class="fld-l">Cải thiện sau thử nghiệm: vấn đề → thay đổi → lý do (bằng chứng)</div><div id="logs">${ADM.log.map((l,i)=>`<div class="lg" data-i="${i}"><textarea rows="2" data-f="p" placeholder="Vấn đề, vd: 4/6 bạn không hiểu chữ PBC">${esc(l.p)}</textarea><textarea rows="2" data-f="c" placeholder="Thay đổi đã làm">${esc(l.c)}</textarea><textarea rows="2" data-f="r" placeholder="Lý do / bằng chứng, vd: ghi chú T02, T05">${esc(l.r)}</textarea><button class="btn sm" data-del="${i}" type="button" aria-label="Xóa dòng">✕</button></div>`).join('')}</div>
     <button class="btn sm" id="addlog" type="button">+ Thêm dòng</button>
     <div class="fld-l">Chọn 2 góp ý nổi bật</div><div style="display:grid;gap:6px;max-height:220px;overflow:auto">${CM.map(c=>`<label class="consent" style="margin:0"><input type="checkbox" data-pk="${esc(c.k)}" ${ADM.picks.includes(c.k)?'checked':''}><span>${esc(c.t.slice(0,160))} <small class="muted">· ${esc(c.who)}</small></span></label>`).join('')||'<p class="muted">Chưa có góp ý.</p>'}</div>
     <div class="row"><button class="btn" id="savadm" type="button">Lưu ghi chú</button><button class="btn main" id="rpdf" type="button">Tải báo cáo PDF</button></div><p class="muted" id="cm" style="font-weight:700;min-height:1.4em"></p></div></div>
   <h3 style="margin-top:18px">Danh sách người chơi</h3><p class="note" style="margin-top:0">Cột <b>Thay đổi đã làm</b> ghi thay đổi sau góp ý của mã đó (vào báo cáo PDF). Bấm <b>Lưu ghi chú</b> để lưu.</p>
   <div class="delbar"><label class="consent" style="margin:0"><input type="checkbox" id="selall"><span>Chọn tất cả</span></label><button class="btn sm danger" id="delsel" type="button" disabled>Xóa người chơi đã chọn</button><button class="btn sm danger" id="delall" type="button">Xóa toàn bộ dữ liệu</button>
   <span id="delask" hidden><input class="inp" id="delword" placeholder="Gõ XOA để xác nhận" style="width:190px;padding:5px 10px;font-size:14px;border-width:2px"><button class="btn sm danger" id="delgo" type="button">Xác nhận xóa</button><button class="btn sm" id="delno" type="button">Hủy</button></span><span class="muted" id="delmsg" style="font-weight:800"></span></div>
   <div class="tblw"><table class="t"><thead><tr><th></th><th>ID</th><th>Ver</th><th>Năm</th><th class="n">Pre</th><th class="n">Post</th><th class="n">Δ</th><th class="n">Sao</th><th>Voucher</th><th>Giai đoạn</th><th>Thay đổi đã làm</th></tr></thead><tbody>
   ${R.slice().reverse().map(r=>{const E=evalRun(r),p=E.pre,q=E.post;return `<tr><td><input type="checkbox" data-sel="${esc(r.pid)}" aria-label="Chọn ${esc(r.pid)}" style="width:18px;height:18px;accent-color:var(--bad)"></td><td><b>${esc(r.pid)}</b></td><td>${esc(r.ver||'v1')}</td><td>${esc(A.YEARS[r.profile&&r.profile.year]||'–')}</td><td class="n">${p?p.s:'–'}</td><td class="n">${q?q.s:'–'}</td><td class="n">${p&&q?(q.s-p.s>0?'+':'')+(q.s-p.s):'–'}</td><td class="n">${E.st}</td><td>${r.survey&&r.survey.at?(E.ok?esc(E.code):'Chưa đạt'):'–'}</td><td>${esc({reg:'Đăng ký',pre:'Pre-test',hub:'Đang chơi',post:'Post-test',survey:'Khảo sát',report:'Hoàn thành'}[r.stage]||r.stage)}</td><td style="min-width:200px"><input class="inp" style="padding:4px 8px;font-size:14px;border-width:2px" data-note="${esc(r.pid)}" value="${esc(ADM.notes[r.pid]||'')}" placeholder="—"></td></tr>`}).join('')||'<tr><td colspan="11">Chưa có người chơi.</td></tr>'}</tbody></table></div>`;
  $('#bk').onclick=toGame;$('#fbk').onclick=()=>location.hash='gopy';$('#lo').onclick=async()=>{ADMIN_OK=false;try{sessionStorage.removeItem('ah1-adm')}catch(_){}if(window.AHFB){try{await window.AHFB.signOut()}catch(_){}location.hash='';location.reload();return}toGame()};
  const collect=()=>{ADM.ver=$('#aver').value.trim()||A.VERSION;ADM.log=$$('#logs .lg').map(x=>({p:$('[data-f=p]',x).value.trim(),c:$('[data-f=c]',x).value.trim(),r:$('[data-f=r]',x).value.trim()}));
    $$('[data-note]').forEach(x=>{const v=x.value.trim();if(v)ADM.notes[x.dataset.note]=v;else delete ADM.notes[x.dataset.note]});ADM.picks=$$('[data-pk]').filter(x=>x.checked).map(x=>x.dataset.pk).slice(0,2)};
  $$('[data-pk]').forEach(x=>x.onchange=()=>{if($$('[data-pk]').filter(y=>y.checked).length>2){x.checked=false;$('#cm').textContent='Chỉ chọn 2 góp ý.'}});
  $('#addlog').onclick=()=>{collect();ADM.log.push({p:'',c:'',r:''});drawAdmin()};
  $$('[data-del]').forEach(x=>x.onclick=()=>{collect();ADM.log.splice(+x.dataset.del,1);drawAdmin()});
  /* xóa dữ liệu người chơi */
  const sel=()=>$$('[data-sel]').filter(x=>x.checked).map(x=>x.dataset.sel);let delMode=null;
  const updSel=()=>{const n=sel().length;$('#delsel').disabled=!n;$('#delsel').textContent=n?`Xóa ${n} người chơi đã chọn`:'Xóa người chơi đã chọn'};
  $$('[data-sel]').forEach(x=>x.onchange=updSel);$('#selall').onchange=e=>{$$('[data-sel]').forEach(x=>x.checked=e.target.checked);updSel()};
  const ask=m=>{delMode=m;$('#delask').hidden=false;$('#delword').value='';$('#delmsg').textContent=m==='all'?`Xóa hết ${R.length} người chơi, góp ý và đặt lại mã về T01. Không hoàn tác được.`:`Xóa ${sel().length} người chơi (${sel().join(', ')}). Không hoàn tác được.`;$('#delword').focus()};
  $('#delsel').onclick=()=>ask('sel');$('#delall').onclick=()=>ask('all');$('#delno').onclick=()=>{delMode=null;$('#delask').hidden=true;$('#delmsg').textContent=''};
  $('#delgo').onclick=async()=>{if($('#delword').value.trim().toUpperCase()!=='XOA'){$('#delmsg').textContent='Gõ đúng XOA để xác nhận.';return}
    const list=delMode==='all'?R:R.filter(r=>sel().includes(r.pid));if(!list.length)return;$('#delgo').disabled=true;$('#delmsg').textContent='Đang xóa…';
    try{collect();await delPlayers(list,delMode==='all');$('#delmsg').textContent='';if(!DB){ROWS=null;adminRows(drawAdmin)}else drawAdmin()}
    catch(e){console.warn(e);$('#delmsg').textContent='Chưa xóa được hết (cần quyền chỉnh sửa trang).';$('#delgo').disabled=false}};
  $('#savadm').onclick=async()=>{collect();try{await admSave();$('#cm').textContent='Đã lưu.'}catch(e){$('#cm').textContent='Chưa lưu được (cần quyền chỉnh sửa).'}};
  $('#rpdf').onclick=async()=>{collect();$('#cm').textContent='Đang tạo PDF…';try{await admSave()}catch(e){}
    try{const blob=await sumPDF(R,M,CM);const r=await saveFile(`audit-hunt-bao-cao-${new Date().toISOString().slice(0,10)}.pdf`,blob,'application/pdf');$('#cm').textContent=r==='ok'?'Đã tạo PDF.':r==='declined'?'Đã hủy.':'Không xuất được ở chế độ xem này.'}
    catch(e){console.warn(e);$('#cm').textContent='Không tạo được PDF.'}};
  need('chart').then(()=>{charts.forEach(c=>c.destroy());charts=[];const C=window.Chart;if(!C||!$('#c1'))return;C.defaults.font.family='Nunito, sans-serif';C.defaults.color='#3a2f5b';
    charts.push(new C($('#c1'),{type:'bar',data:{labels:A.GROUPS.map(g=>g.sh).concat('Tổng'),datasets:[{label:'Pre-test',data:M.grp.map(x=>x.pre==null?null:Math.round(x.pre)).concat(M.preAvg==null?null:Math.round(M.preAvg*10)),backgroundColor:'#c9bdf2',borderRadius:6},{label:'Post-test',data:M.grp.map(x=>x.post==null?null:Math.round(x.post)).concat(M.postAvg==null?null:Math.round(M.postAvg*10)),backgroundColor:'#e2558f',borderRadius:6}]},options:{maintainAspectRatio:false,scales:{y:{min:0,max:100,ticks:{callback:v=>v+'%'}}},plugins:{legend:{position:'bottom'}}}}));
    const ppl=M.pair.map(r=>({id:r.pid,a:testScore(r.pre).s,b:testScore(r.post).s}));
    charts.push(new C($('#c2'),{type:'line',data:{labels:['Pre-test','Post-test'],datasets:ppl.slice(-40).map(p=>({label:p.id,data:[p.a,p.b],borderColor:'rgba(157,139,234,.45)',pointRadius:3,borderWidth:1.5,tension:0})).concat(ppl.length?[{label:'Trung bình',data:[M.preAvg,M.postAvg],borderColor:'#e2558f',borderWidth:5,pointRadius:6,pointBackgroundColor:'#e2558f'}]:[])},options:{maintainAspectRatio:false,scales:{y:{min:0,max:10,ticks:{stepSize:2}}},plugins:{legend:{display:false},tooltip:{callbacks:{label:c=>`${c.dataset.label}: ${typeof c.raw==='number'?r1(c.raw):c.raw}`}}}}}))}).catch(()=>{const c=$('#c1');if(c)c.parentNode.innerHTML='<p>Không tải được thư viện biểu đồ.</p>'});
}
async function delPlayers(list,all){const P=new Set(list.map(r=>r.pid));
  if(DB){const by={};list.forEach(r=>(by[r._doc]=by[r._doc]||[]).push(r.pid));
    for(const [d,ps] of Object.entries(by)){const ref=DB.doc('responses/'+d),g=await ref.get();const runs=g.exists?JSON.parse(JSON.stringify((g.data()||{}).runs||{})):{};ps.forEach(p=>delete runs[p]);
      if(Object.keys(runs).length)await ref.set({runs,at:Date.now()});else await ref.delete()}
    if(all){const q=await DB.collection('tids').get();for(const d of q.docs)await DB.doc('tids/'+d.id).delete();for(const p of P)if(!isT(p))await DB.doc('tids/'+p).set({deleted:true,at:Date.now()})}
    else for(const p of P)await DB.doc('tids/'+p).set({deleted:true,at:Date.now()});
    const fq=await DB.collection('feedback').get();
    for(const d of fq.docs){const it=JSON.parse(JSON.stringify((d.data()||{}).items||{})),drop=Object.keys(it).filter(k=>all||P.has(it[k].pid));if(!drop.length)continue;
      for(const k of drop){delete it[k];try{await DB.doc('replies/'+d.id+'~'+k).delete()}catch(e){}}
      if(Object.keys(it).length)await DB.doc('feedback/'+d.id).set({items:it});else await DB.doc('feedback/'+d.id).delete()}
    P.forEach(p=>delete MYRUNS[p])}
  else{const al=LS.get(ALL)||{};P.forEach(p=>delete al[p]);LS.set(ALL,al);
    const m=LS.get(TIDK)||{};if(all)LS.set(TIDK,{});else{P.forEach(p=>m[p]={deleted:true});LS.set(TIDK,m)}
    const fb=LS.get(FBK)||{};Object.keys(fb).forEach(k=>{if(all||P.has(fb[k].pid))delete fb[k]});LS.set(FBK,fb);if(all)LS.set(RPK,{})}
  const nm=LS.get(NAMES)||{};P.forEach(p=>delete nm[p]);LS.set(NAMES,nm);
  if(ST&&P.has(ST.pid)){ST=null;try{localStorage.removeItem(KEY)}catch(e){}hud()}
  P.forEach(p=>delete ADM.notes[p]);ADM.picks=(ADM.picks||[]).filter(k=>!P.has(k.replace(/^s~/,'')));if(all)ADM.picks=[];
  try{await admSave()}catch(e){}}
/* PDF tổng hợp từ người chơi, tông hồng (vẽ trên canvas để giữ dấu tiếng Việt) */
async function sumPDF(R,M,CM,dbg){await need('pdf');try{await Promise.all(['500 14px Nunito','700 14px Nunito','800 14px Nunito','700 20px "Baloo 2"'].map(f=>document.fonts.load(f,'ạăđêộơưỹ')))}catch(e){}
  const W=1123,H=794,PK='#e2558f',PK2='#ffd3e4',PK3='#fff2f7',INK='#3a2f5b',MU='#776d93',L=48,TW=W-2*L,pages=[];let c,x,y;
  const font=(sz,wt,fam)=>{x.font=`${wt||500} ${sz}px ${fam||'Nunito'}, Arial, sans-serif`};
  const rr=(x0,y0,w,h,r,f,st)=>{x.beginPath();x.roundRect?x.roundRect(x0,y0,w,h,r):x.rect(x0,y0,w,h);if(f){x.fillStyle=f;x.fill()}if(st){x.strokeStyle=st;x.lineWidth=2;x.stroke()}};
  const page=()=>{c=document.createElement('canvas');c.width=W*2;c.height=H*2;x=c.getContext('2d');x.scale(2,2);x.fillStyle='#fff';x.fillRect(0,0,W,H);
    x.fillStyle=PK3;x.fillRect(0,0,W,40);x.fillStyle=PK;x.fillRect(0,40,W,4);font(13,800);x.fillStyle=PK;x.fillText('Audit Hunt: Fact or Fraud',L,26);font(13,700);x.fillStyle=MU;const t=`Báo cáo tổng hợp người chơi · ${A.TEAM}`;x.fillText(t,W-L-x.measureText(t).width,26);pages.push(c);y=70};
  const lines=(t,w)=>{const out=[];String(t==null?'':t).split('\n').forEach(par=>{let l='';par.split(' ').forEach(wd=>{const tt=l?l+' '+wd:wd;if(x.measureText(tt).width>w&&l){out.push(l);l=wd}else l=tt});out.push(l)});return out};
  const need2=h=>{if(y+h>H-56)page()};
  let sec=0;const h2=(t,min)=>{need2(min||150);sec++;rr(L,y,34,34,10,PK);font(18,800);x.fillStyle='#fff';const n=String(sec);x.fillText(n,L+17-x.measureText(n).width/2,y+24);font(22,700,'"Baloo 2"');x.fillStyle=INK;x.fillText(t,L+46,y+26);y+=50};
  const text=(t,sz,wt,col,ind)=>{font(sz||14,wt||600);x.fillStyle=col||INK;lines(t,TW-(ind||0)).forEach(l=>{need2(20);x.fillText(l,L+(ind||0),y+(sz||14));y+=(sz||14)*1.5});};
  const table=(cols,rows,opt)=>{opt=opt||{};const pad=8,lh=17,tw=cols.reduce((a,b)=>a+b.w,0);font(13.5,800);const hh=Math.max(...cols.map(cl=>lines(cl.h,cl.w-2*pad).length))*lh+2*pad;
    const head=()=>{rr(L,y,tw,hh,8,PK);let cx=L;font(13.5,800);x.fillStyle='#fff';cols.forEach(cl=>{lines(cl.h,cl.w-2*pad).forEach((l,j)=>x.fillText(l,cx+pad+(cl.n?cl.w-2*pad-x.measureText(l).width:0),y+pad+13+j*lh));cx+=cl.w});y+=hh+2};
    need2(hh+44);head();
    rows.forEach((r,ri)=>{font(13,600);const LS2=r.map((v,i)=>lines(v,cols[i].w-2*pad));const h=Math.max(...LS2.map(l=>l.length))*lh+2*pad-2;
      if(y+h>H-56){page();head();font(13,600)}
      x.fillStyle=ri%2?'#fff':PK3;x.fillRect(L,y,tw,h);let cx=L;LS2.forEach((l,i)=>{const cl=cols[i];x.fillStyle=cl.col?cl.col(r[i]):INK;font(13,cl.b?800:600);l.forEach((t,j)=>x.fillText(t,cx+pad+(cl.n?cl.w-2*pad-x.measureText(t).width:0),y+pad+12+j*lh));cx+=cl.w});
      y+=h;x.fillStyle=PK2;x.fillRect(L,y-1,tw,1.2)});y+=18};
  const d=M.preAvg!=null&&M.postAvg!=null?M.postAvg-M.preAvg:null,n=M.reg.length,pc=v=>n?Math.round(v/n*100)+'%':'–';
  /* bìa + tổng quan */
  page();rr(L,y,TW,96,18,PK2);font(30,700,'"Baloo 2"');x.fillStyle=INK;x.fillText('Báo cáo tổng hợp người chơi',L+24,y+44);
  font(14,700);x.fillStyle=MU;x.fillText(`Version ${ADM.ver||A.VERSION} · ${A.TEAM} · xuất ngày ${new Date().toLocaleDateString('vi-VN')} · mã người chơi ẩn danh (T01, T02…)`,L+24,y+74);y+=118;
  h2('Tổng quan',140);
  const K=[['Người chơi',String(n)],['Hoàn thành',`${M.sv.length} (${pc(M.sv.length)})`],['Pre-test TB',r1(M.preAvg)+'/10'],['Post-test TB',r1(M.postAvg)+'/10'],['Cải thiện TB',(d==null?'–':(d>0?'+':'')+r1(d))+' câu'],['Số người tiến bộ',`${M.improvedN}/${M.pair.length}`],['Đạt voucher',String(M.voucherN)],['Hài lòng website',r1(M.sat)+'/5']];
  const kw=(TW-7*10)/8;K.forEach(([k,v],i)=>{const kx=L+i*(kw+10);rr(kx,y,kw,74,14,i===4?PK:PK3,i===4?null:PK2);font(12.5,800);x.fillStyle=i===4?'#fff':MU;lines(k,kw-20).forEach((l,j)=>x.fillText(l,kx+10,y+20+j*15));font(20,800);x.fillStyle=i===4?'#fff':INK;x.fillText(v,kx+10,y+62)});y+=96;
  text(`Tóm tắt: ${n} người bắt đầu, ${M.pair.length} người làm đủ hai bài kiểm tra. Điểm trung bình đi từ ${r1(M.preAvg)} lên ${r1(M.postAvg)}/10; ${M.improvedN} người tăng điểm. ${pctS(M.gapRate)} người tự nhận ra đúng phần mình còn yếu, ${pctS(M.planRate)} người đã có kế hoạch năm 1–2.`,15,600);y+=10;
  /* trước – sau theo nhóm việc: biểu đồ */
  h2('Trước và sau theo nhóm việc (% trả lời đúng)',300);
  const ch=200,cy0=y+ch,gw=TW/5;font(12,700);x.fillStyle=MU;[0,50,100].forEach(v=>{const yy=cy0-v/100*ch;x.fillStyle=PK2;x.fillRect(L,yy,TW,1);x.fillStyle=MU;x.fillText(v+'%',L-34,yy+4)});
  M.grp.forEach((g,i)=>{const gx=L+i*gw+gw/2,bw=46;[[g.pre,'#c9bdf2'],[g.post,PK]].forEach(([v,col],j)=>{const bh=(v||0)/100*ch,bx=gx-bw-4+j*(bw+8);rr(bx,cy0-bh,bw,bh||1,6,col);font(13,800);x.fillStyle=INK;const t=v==null?'–':Math.round(v)+'';x.fillText(t,bx+bw/2-x.measureText(t).width/2,cy0-bh-6)});
    font(13.5,800);x.fillStyle=INK;const t=g.g.sh;x.fillText(t,gx-x.measureText(t).width/2,cy0+22);const dd=g.pre==null?null:Math.round(g.post-g.pre);font(12.5,800);x.fillStyle=dd>0?'#1f7a52':dd<0?'#c93f73':MU;const t2=dd==null?'':(dd>0?'+':'')+dd+' điểm';x.fillText(t2,gx-x.measureText(t2).width/2,cy0+40)});
  y=cy0+56;rr(L,y,14,14,4,'#c9bdf2');font(13,700);x.fillStyle=INK;x.fillText('Trước khi chơi',L+20,y+12);rr(L+140,y,14,14,4,PK);x.fillText('Sau khi chơi',L+160,y+12);y+=34;
  /* từng level */
  h2('Hành trình qua từng chặng');
  table([{h:'Chặng',w:330,b:1},{h:'Số người hoàn thành',w:200,n:1},{h:'Tỷ lệ',w:150,n:1},{h:'Điểm TB của chặng',w:180,n:1},{h:'Hứng thú TB (1–5)',w:TW-860,n:1}],
    [['Khảo sát đầu vào (Pre-test)',M.pre.length,pc(M.pre.length),r1(M.preAvg)+'/10','–']].concat(M.lvl.map(v=>['Level '+v.l.id+' · '+v.l.t,v.done,pc(v.done),v.pct==null?'–':Math.round(v.pct)+'%',r1(v.int)]),[['Bài kiểm tra cuối (Post-test)',M.post.length,pc(M.post.length),r1(M.postAvg)+'/10','–'],['Khảo sát cuối',M.sv.length,pc(M.sv.length),'–','–']]).map(r=>r.map(String)));
  /* khảo sát */
  h2('Khảo sát cuối game');
  table([{h:'Nội dung',w:620},{h:'Điểm TB (1–5)',w:180,n:1},{h:'Ghi chú',w:TW-800}],[['Hiểu rõ hơn trợ lý kiểm toán làm gì mỗi ngày',r1(M.und),''],['Thấy được phần kế toán – thuế mình còn thiếu',r1(M.use),''],['Hài lòng với website và trò chơi',r1(M.sat),''],['Sẽ giới thiệu game cho bạn bè',r1(M.rec),''],['Tự nhận ra đúng phần còn yếu','–',pctS(M.gapRate)+' người'],['Đã có kế hoạch năm 1–2','–',pctS(M.planRate)+' người']]);
  /* vấn đề hay gặp */
  h2('Vấn đề người chơi hay gặp');
  const sv=M.post.length||1,cnt=A.GROUPS.map(g=>({g,wrong:M.post.filter(r=>testScore(r.post).gp[g.id]<100).length,self:M.sv.filter(r=>(r.survey.gapSelf||[]).includes(g.id)).length})).sort((a,b)=>b.wrong-a.wrong);
  const t3=M.reg.filter(r=>r.lv&&r.lv[3]&&r.lv[3].done),trap=t3.filter(r=>r.lv[3].best<5).length;
  table([{h:'Nhóm việc',w:330,b:1},{h:'Còn sai sau game',w:200,n:1},{h:'Tỷ lệ',w:140,n:1},{h:'Tự nhận là yếu',w:180,n:1},{h:'Gợi ý luyện thêm',w:TW-850}],
    cnt.map(v=>[v.g.vi,String(v.wrong),Math.round(v.wrong/sv*100)+'%',String(v.self),A.GAPACT[v.g.id]]));
  if(t3.length)text(`Level 3 (gặp khách hàng): ${trap}/${t3.length} người chưa chọn đúng hết 5 câu ứng xử; chuyên nghiệp TB ${r1(mean(t3.map(r=>r.lv[3].pro)))}, thiện cảm TB ${r1(mean(t3.map(r=>r.lv[3].rap)))}.`,14,600);y+=8;
  /* góp ý */
  const picks=(ADM.picks||[]).map(k=>CM.find(cm=>cm.k===k)).filter(Boolean),fb=picks.length?picks:CM.slice(0,2);
  h2('Góp ý nổi bật',120);
  if(fb.length)fb.forEach(cm=>{font(14,700);const ls=lines('“'+cm.t+'”',TW-40);need2(ls.length*20+30);rr(L,y,TW,ls.length*20+30,12,PK3,PK2);x.fillStyle=INK;ls.forEach((l,j)=>x.fillText(l,L+20,y+24+j*20));font(12.5,800);x.fillStyle=PK;x.fillText(cm.who,L+20,y+ls.length*20+22);y+=ls.length*20+42});
  else text('Chưa có góp ý.',14,600,MU);
  text(`Tổng số góp ý đã nhận: ${CM.length}.`,13.5,700,MU);y+=8;
  /* chi tiết */
  h2('Chi tiết từng người chơi');
  const rows=R.filter(r=>r.pre&&r.pre.at).sort((a,b)=>String(a.pid).localeCompare(String(b.pid),'en',{numeric:true})).map(r=>{const E=evalRun(r),dd=E.pre&&E.post?E.post.s-E.pre.s:null;
    return [r.pid,r.ver||ADM.ver||A.VERSION,E.pre?String(E.pre.s):'–',E.post?String(E.post.s):'–',dd==null?'–':(dd>0?'+':'')+dd,String(E.st),(r.survey&&r.survey.comment)||'–',problemsOf(r),ADM.notes[r.pid]||'–']});
  table([{h:'Mã',w:60,b:1},{h:'Ver',w:48},{h:'Pre /10',w:66,n:1},{h:'Post /10',w:70,n:1},{h:'Δ',w:48,n:1,col:v=>v[0]==='+'?'#1f7a52':v[0]==='-'?'#c93f73':INK},{h:'Sao',w:50,n:1},{h:'Góp ý',w:230},{h:'Vấn đề thấy được',w:230},{h:'Thay đổi đã làm',w:TW-802}],rows.length?rows:[['–','–','–','–','–','–','Chưa có người chơi','–','–']]);
  /* cải thiện */
  const logs=(ADM.log||[]).filter(l=>l.p||l.c||l.r);
  h2('Cải thiện sau thử nghiệm');
  table([{h:'Vấn đề tìm thấy',w:Math.round(TW*.34)},{h:'Thay đổi đã làm',w:Math.round(TW*.33)},{h:'Lý do (bằng chứng)',w:TW-Math.round(TW*.34)-Math.round(TW*.33)}],logs.length?logs.map(l=>[l.p||'–',l.c||'–',l.r||'–']):[['Chưa ghi nhận','–','–']]);
  pages.forEach((pg,i)=>{const g=pg.getContext('2d');g.fillStyle=PK;g.fillRect(0,H-6,W,6);g.font='700 12px Nunito, Arial, sans-serif';g.fillStyle=MU;g.fillText(`${A.TEAM} · Version ${ADM.ver||A.VERSION}`,L,H-20);const t=`Trang ${i+1}/${pages.length}`;g.fillText(t,W-L-g.measureText(t).width,H-20)});
  if(dbg)return pages;
  const doc=new window.jspdf.jsPDF({orientation:'landscape',unit:'px',format:[W,H],hotfixes:['px_scaling']});
  pages.forEach((pg,i)=>{if(i)doc.addPage([W,H],'landscape');doc.addImage(pg.toDataURL('image/jpeg',.92),'JPEG',0,0,W,H)});return doc.output('blob')}

/* ---------- Khởi động ---------- */
applyOri();syncTog();cityStart();hud();render();
(async()=>{const [user,db]=await Promise.all([cap('user'),cap('db')]);
  if(user){try{UID=await user.id()}catch(e){}try{CAN_ADMIN=!!(await user.canEdit())}catch(e){}}
  if(window.AHFB){ADMIN_OK=CAN_ADMIN;if(!CAN_ADMIN)try{sessionStorage.removeItem('ah1-adm')}catch(_){}}
  if(db&&UID){DB=db;SYNC='cloud';try{const s=await DB.doc('responses/'+UID).get();if(s.exists)MYRUNS=JSON.parse(JSON.stringify((s.data()||{}).runs||{}))}catch(e){}
    /* bỏ các lượt chơi đã bị quản lý xóa (mã đã đánh dấu xóa hoặc không còn trong danh sách mã) */
    let T=null;try{const q=await DB.collection('tids').get();T={};q.docs.forEach(d=>T[d.id]=d.data()||{})}catch(e){}
    const valid=pid=>!T||(T[pid]?!T[pid].deleted&&(!T[pid].owner||T[pid].owner===UID):!isT(pid));
    let dirty=false;Object.keys(MYRUNS).forEach(k=>{if(!valid(k)){delete MYRUNS[k];dirty=true}});
    if(ST&&!valid(ST.pid)){ST=null;try{localStorage.removeItem(KEY)}catch(e){}first=true;if(!location.hash)render()}
    if(ST){const c=MYRUNS[ST.pid];if(!c||c.updatedAt<ST.updatedAt)MYRUNS[ST.pid]=ST;else{ST=c;LS.set(KEY,ST)}dirty=true}
    else{const l=Object.values(MYRUNS).sort((a,c)=>c.updatedAt-a.updatedAt)[0];if(l){ST=l;LS.set(KEY,ST)}}
    if(dirty)cloudSave();hud();
    if(location.hash==='#admin'||location.hash==='#gopy')render()}
  else if(location.hash==='#admin'&&ADMIN_OK)render();
  READY_RES();
})();
}

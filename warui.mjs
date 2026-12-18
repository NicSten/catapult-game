import * as W from './war.mjs'
import {nextAction,apply,LEVELS,TEMPERS} from './warai.mjs'
import * as A from './warart.mjs'
import {CAMPAIGNS,BOONS,chapterGame,boonChoices} from './campaign.mjs'

const $=q=>document.querySelector(q)
const SAVE='rival-keeps-war'
// ---------- Sound ----------
let actx=null,soundOn=localStorage.getItem('rival-keeps-sound')!=='off'
function noise(len){const b=actx.createBuffer(1,actx.sampleRate*len,actx.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const n=actx.createBufferSource();n.buffer=b;return n}
function env(peak,len,t0=actx.currentTime){const g=actx.createGain();g.gain.setValueAtTime(0.0001,t0);g.gain.exponentialRampToValueAtTime(peak,t0+.01);g.gain.exponentialRampToValueAtTime(0.0001,t0+len);g.connect(actx.destination);return g}
function sound(kind){
 if(!soundOn)return
 // A short buzz on phones that support it, for the heavy hits. It follows the sound setting.
 const buzz={thud:40,fire:[30,40,30],clash:25}[kind];if(buzz&&navigator.vibrate&&!reduced())try{navigator.vibrate(buzz)}catch{}
 try{
  actx??=new AudioContext();if(actx.state==='suspended')actx.resume()
  const t=actx.currentTime
  if(kind==='whoosh'){const n=noise(.6),f=actx.createBiquadFilter();f.type='bandpass';f.Q.value=2;f.frequency.setValueAtTime(400,t);f.frequency.exponentialRampToValueAtTime(1600,t+.5);n.connect(f).connect(env(.25,.6));n.start()}
  if(kind==='thud'){const n=noise(.5),f=actx.createBiquadFilter();f.type='lowpass';f.frequency.value=260;n.connect(f).connect(env(.9,.5));n.start();const o=actx.createOscillator();o.frequency.setValueAtTime(110,t);o.frequency.exponentialRampToValueAtTime(40,t+.3);o.connect(env(.5,.35));o.start();o.stop(t+.4)}
  if(kind==='fire'){const n=noise(.9),f=actx.createBiquadFilter();f.type='bandpass';f.frequency.value=700;f.Q.value=.7;n.connect(f).connect(env(.5,.9));n.start()}
  if(kind==='splash'){const n=noise(.3),f=actx.createBiquadFilter();f.type='highpass';f.frequency.value=900;n.connect(f).connect(env(.25,.3));n.start()}
  if(kind==='clash'){const n=noise(.12),f=actx.createBiquadFilter();f.type='highpass';f.frequency.value=2500;n.connect(f).connect(env(.35,.12));n.start();for(const fr of [1180,1730]){const o=actx.createOscillator();o.type='triangle';o.frequency.value=fr;o.connect(env(.08,.25));o.start();o.stop(t+.3)}}
  if(kind==='gale'){const n=noise(1.6),f=actx.createBiquadFilter();f.type='bandpass';f.Q.value=1.2;f.frequency.setValueAtTime(250,t);f.frequency.linearRampToValueAtTime(650,t+.7);f.frequency.linearRampToValueAtTime(220,t+1.5);n.connect(f).connect(env(.3,1.6));n.start()}
  if(kind==='coins'){[1568,2093,1760].forEach((fr,i)=>{const o=actx.createOscillator();o.type='sine';o.frequency.value=fr;o.connect(env(.07,.35,t+i*.09));o.start(t+i*.09);o.stop(t+i*.09+.4)})}
  if(kind==='horn'||kind==='dirge'){const notes=kind==='horn'?[262,330,392,523]:[392,349,311,262];notes.forEach((fr,i)=>{const o=actx.createOscillator(),f=actx.createBiquadFilter();o.type='sawtooth';o.frequency.value=fr;f.type='lowpass';f.frequency.value=1200;o.connect(f).connect(env(.18,.45,t+i*.22));o.start(t+i*.22);o.stop(t+i*.22+.5)})}
 }catch{}
}

const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
const wait=ms=>new Promise(r=>setTimeout(r,reduced()?Math.min(ms,60):ms))
let voice='',replayFrames=[],replayTimer=null,hint=null,showDanger=localStorage.getItem('rival-keeps-danger')==='on',slide=null,trail=[],camp=null,s,mode='warlord',sel=null,chosen=new Set(),aiming=null,busy=false,throws={},lastShot=null

function save(){try{localStorage.setItem(SAVE,JSON.stringify({s,mode,throws,camp}))}catch{}}
function load(){
 try{const d=JSON.parse(localStorage.getItem(SAVE));if(d&&d.s&&d.s.winner===null){s=d.s;mode=d.mode;throws=d.throws||{};camp=d.camp||null;return true}}catch{}
 return false
}
// Ember moves second, so it starts with some gold. Against the computer it gets less, because the generals' skill sets the difficulty.
const CPU_GOLD=5,LOCAL_GOLD=8
// Today's war: one map a day, the same for everyone, against the Captain. Sundays are fought on the
// Greywater; other days on a Wild lands map drawn from the date.
const dayMap=date=>new Date(date+'T12:00:00').getDay()===0?'river':'wild'
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
const rounds=n=>n+(n===1?' round':' rounds')
const daySeed=date=>{let h=2166136261;for(const c of 'rival-keeps:'+date)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0}
const temperTag=()=>{const t=TEMPERS[s.temper?.[1]];return t?.mix?', '+t.name+',':''}
const temperLine=()=>{const t=TEMPERS[s.temper?.[1]];return t&&t.mix?' and is '+t.name+' this war: '+t.text:t?' and '+t.text+' this war':''}
function newWar(m){
 undo=[];busy=false;hurry=true;hint=null;voice=''
 if(m==='campaign'||m==='march')return startChapter(m==='march'?'march':'border')
 camp=null
 if(m==='daily'){
  mode='captain';const date=today()
  s=W.newGame(daySeed(date),CPU_GOLD,dayMap(date));s.daily=date;s.temper=[null,Object.keys(TEMPERS)[daySeed(date)%3]];sel=null;chosen.clear();aiming=null;throws={};lastShot=null;trail=[]
  save();render()
  return toast("Today's war. Everyone gets this same map, weather and Captain today. The Captain"+temperLine().replace(/^ and/,'')+'. Win in as few rounds as you can.')
 }
 mode=m;const map=$('#mapsel').value;localStorage.setItem('rival-keeps-map',map)
 const seed=map==='wild'&&sharedSeed!=null?sharedSeed:(Math.random()*2**32)>>>0;sharedSeed=null;$('#sharednote').hidden=true
 s=W.newGame(seed,m==='local'?LOCAL_GOLD:LEVELS[m].gold??CPU_GOLD,map);sel=null;chosen.clear();aiming=null;throws={};lastShot=null;trail=[]
 // Each war the Captain and above bring a temper that shapes their army and how readily they fight.
 if(m!=='local'&&m!=='squire')s.temper=[null,Object.keys(TEMPERS)[Math.floor(Math.random()*3)]]
 save();render()
 toast(mode==='local'?'Blue marches first. Pass the device when you end your turn.':'You command Blue. The '+LEVELS[mode].name+temperTag()+' commands Ember.')
}
// ---------- The Border Campaign ----------
// Two campaigns: the Border, and the Ember March that opens once the Border is won.
// Each keeps its own progress. The March starts with the boons you carried at the end of the Border.
const CAMPKEY='rival-keeps-campaign'
const campOf=id=>CAMPAIGNS[id||'border']
const chaptersOf=id=>campOf(id).chapters
const marchOpen=()=>{const r=record();return !!(r.campaigns||r.marchBoons||localStorage.getItem(CAMPAIGNS.march.key))}
const campProgress=(id='border')=>{try{const c=JSON.parse(localStorage.getItem(campOf(id).key));if(c&&c.chapter<chaptersOf(id).length)return c}catch{}return {chapter:0,boons:id==='march'?(record().marchBoons||[]):[]}}
const setProgress=(c,id='border')=>localStorage.setItem(campOf(id).key,JSON.stringify(c))
const boonList=b=>b.length?b.map(k=>BOONS[k].name).join(', '):'none yet'
// A won war leaves a boon to choose. It is saved first, so a closed page still offers it next time.
function boonPicker(c,id){
 $('#passok').hidden=true
 setTimeout(()=>document.querySelectorAll('[data-boon]').forEach(b=>b.onclick=()=>{
  setProgress({chapter:c.chapter,boons:[...c.boons,b.dataset.boon]},id)
  $('#pass').close();$('#passok').hidden=false;$('#passok').textContent='Take command';startChapter(id)
 }))
 return '<p><b>Choose a boon for the rest of the campaign.</b> It stays with you in every war from now on.</p><div class="boons">'+
  c.pick.map(k=>`<button data-boon="${k}"><b>${BOONS[k].name}</b><br><small>${BOONS[k].text}</small></button>`).join('')+'</div>'
}
function startChapter(id='border'){
 const list=chaptersOf(id),c=campProgress(id),ch=list[c.chapter]
 if(c.pick){
  $('#passtitle').textContent=campOf(id).title
  $('#passbody').innerHTML='<p>You won war '+c.chapter+' of '+list.length+'.</p>'+boonPicker(c,id)
  $('#pass').showModal();return
 }
 camp={id,chapter:c.chapter,boons:c.boons}
 mode=ch.foe;s=chapterGame((Math.random()*2**32)>>>0,c.chapter,c.boons,id);sel=null;chosen.clear();aiming=null;throws={};lastShot=null;trail=[]
 save();render()
 $('#passtitle').textContent=(id==='march'?'Ember March, war ':'War ')+(c.chapter+1)+' of '+list.length+': '+ch.title
 $('#passbody').innerHTML=`<p>${ch.intro}</p><p class="muted">Opponent: the ${LEVELS[mode].name}${ch.temper?', '+TEMPERS[ch.temper].name:''} · ${ch.map==='wild'?'Wild lands':'The Old Frontier'}<br>Your boons: ${boonList(c.boons)}</p>`
 $('#passok').textContent='To war';$('#passok').hidden=false
 $('#passok').onclick=()=>{$('#pass').close();$('#passok').textContent='Take command'}
 $('#pass').showModal()
}
function campaignEnd(w){
 const id=camp.id||'border',list=chaptersOf(id),c={chapter:camp.chapter,boons:camp.boons},last=c.chapter===list.length-1
 if(w!==0){
  $('#passok').textContent='Fight it again'
  $('#passok').onclick=()=>{$('#pass').close();startChapter(id)}
  return '<p>The campaign waits on this war. Fight it again, with the same boons, or start something else from New war.</p>'
 }
 if(last){
  localStorage.removeItem(campOf(id).key)
  $('#passok').textContent='New war'
  $('#passok').onclick=()=>{$('#pass').close();$('#passalt').hidden=true;$('#passok').textContent='Take command';openModes()}
  return id==='march'?'<p><b>The Ember March is won.</b> Ember Keep has fallen, the Overlord is beaten, and the war is over for good. Boons you carried: '+boonList(c.boons)+'.</p>'
   :'<p><b>The Border Campaign is won.</b> Ember is beaten in all five wars. Boons you carried: '+boonList(c.boons)+'.</p><p>A new campaign is open: <b>the Ember March</b>, five hard wars in Ember country against the Warlord and the Overlord. Your boons march with you. Find it under New war.</p>'
 }
 const next={chapter:c.chapter+1,boons:c.boons,pick:boonChoices(c.chapter,c.boons)}
 setProgress(next,id)
 return boonPicker(next,id)
}
const human=()=>mode==='local'||s.player===0
const side=p=>W.SIDES[p]

// ---------- Tips for a first war ----------
const TIPKEY='rival-keeps-tips'
let tipsSeen=JSON.parse(localStorage.getItem(TIPKEY)||'{}'),tipNow=null,aimOpened=false
const myKeepName=()=>side(mode==='local'?s.player:0)+' Keep'
const TIPS=[
 {id:'keep',when:()=>!sel,done:()=>!!sel,text:()=>'Click '+myKeepName()+' to see your troops. Blue starts in the lower left, Ember in the upper right.'},
 {id:'march',when:()=>sel&&chosen.size,done:()=>s.units.some(u=>u.owner===s.player&&u.moved&&!u.fired),text:()=>'Golden hexes show where the selected troops can march, red dashed hexes are battles. Tap a unit chip to leave it behind.'},
 {id:'fire',when:()=>!!document.querySelector('[data-fire]'),done:()=>aimOpened,text:()=>'This catapult can fire this turn. Press Fire catapult, then click a ringed hex to aim at it.'},
 {id:'muster',when:()=>s.gold[s.player]>=3,done:()=>s.stats?.bought[s.player]>0,text:()=>'Spend gold under Muster troops. New troops appear at your keep and can act next turn.'},
 {id:'vet',when:()=>s.units.some(u=>u.owner===s.player&&u.vet),done:()=>false,text:()=>'The gold star marks veterans: footmen and knights who won an attack. They get +1 on defence, so they are good at holding the towns they took.'},
 {id:'goal',when:()=>s.round>=2,done:()=>false,text:()=>'Every town you hold pays gold each turn. Take the enemy keep to win, or hold the richer lands when round 15 ends.'},
 {id:'wall',when:()=>s.round>=3&&s.gold[s.player]>=W.FORT_COST,done:()=>false,text:()=>'Walls on a town (4 gold) let you muster troops there, close to the front, and help it hold.'}
]
function coach(){
 const box=$('#coach')
 tipNow=null
 if(!tipsSeen.off&&human()&&!busy&&s.winner===null)for(const t of TIPS){
  if(tipsSeen[t.id])continue
  if(t.done()){tipsSeen[t.id]=1;continue}
  if(t.when()){tipNow=t;break}
 }
 localStorage.setItem(TIPKEY,JSON.stringify(tipsSeen))
 box.hidden=!tipNow
 if(tipNow)$('#coachtext').textContent=tipNow.text()
}
$('#coachok').onclick=()=>{if(tipNow)tipsSeen[tipNow.id]=1;coach()}
$('#coachoff').onclick=()=>{tipsSeen.off=1;coach()}

// ---------- What's new, once, for players who have been here before ----------
const NEWS_VERSION='2026-12-18i',NEWSKEY='rival-keeps-seen'
const NEWS=[
 'A new map, the Greywater: a river splits the land, crossed only at fords and bridge towns. Pick it under New war.',
 'Veterans: footmen and knights who win an attack earn a gold star and +1 on defence.',
 "Ember's general now speaks up now and then after its turn, when a town falls or its stones land.",
 'Each war now ends with a replay: a small map that shows who held what, round by round.',
 'The Ember March: a second, harder campaign that opens once you win the Border campaign.',
]
function whatsNew(){
 if(localStorage.getItem(NEWSKEY)===NEWS_VERSION)return
 let saved=null;try{saved=JSON.parse(localStorage.getItem(SAVE))}catch{}
 const returning=localStorage.getItem('rival-keeps-record')||localStorage.getItem('rival-keeps-campaign')||(saved?.s?.round>=2)||tipsSeen.off||Object.keys(tipsSeen).length>=2
 if(!returning){localStorage.setItem(NEWSKEY,NEWS_VERSION);return}
 $('#newslist').innerHTML=NEWS.map(n=>'<li>'+n+'</li>').join('')
 $('#whatsnew').hidden=false
 $('#newsok').onclick=()=>{localStorage.setItem(NEWSKEY,NEWS_VERSION);$('#whatsnew').hidden=true}
}

// ---------- Board ----------
const allHexes=()=>Object.values(s.hexes)
function fullBox(){
 const xs=[],ys=[]
 for(const h of allHexes()){const [x,y]=A.center(h.q,h.r);xs.push(x);ys.push(y)}
 const pad=A.SIZE+14
 return [Math.min(...xs)-pad,Math.min(...ys)-pad,Math.max(...xs)-Math.min(...xs)+2*pad,Math.max(...ys)-Math.min(...ys)+2*pad]
}
// Zoom and pan. zoom 1 shows the whole map; at 2 or 3 a drag moves the view.
let zoom=1,view=null
function viewBox(){
 const f=fullBox()
 if(zoom===1||!view)return f
 const w=f[2]/zoom,h=f[3]/zoom
 view[0]=Math.max(f[0]+w/2,Math.min(f[0]+f[2]-w/2,view[0]))
 view[1]=Math.max(f[1]+h/2,Math.min(f[1]+f[3]-h/2,view[1]))
 return [view[0]-w/2,view[1]-h/2,w,h]
}
function setZoom(z){
 const f=fullBox()
 if(!view||zoom===1){const c=sel?A.center(sel.q,sel.r):A.center(...W.CAPITALS[mode==='local'?s.player:0]);view=[...c]}
 zoom=z;render()
}
let drag=null,dragged=false
$('#board').addEventListener('pointerdown',e=>{if(zoom>1&&!e.target.closest('.zoom'))drag={x:e.clientX,y:e.clientY,v:[...view]};dragged=false})
addEventListener('pointermove',e=>{
 if(!drag)return
 const svg=$('#board svg'),k=viewBox()[2]/svg.getBoundingClientRect().width
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y
 if(!dragged&&Math.hypot(dx,dy)<8)return
 dragged=true
 view=[drag.v[0]-dx*k,drag.v[1]-dy*k]
 svg.setAttribute('viewBox',viewBox().join(' '))
})
addEventListener('pointerup',()=>{drag=null})
$('#board').addEventListener('click',e=>{if(dragged){e.stopImmediatePropagation();dragged=false}},true)

// Red arrows for what the computer did on its last turn, until you act.
function trailArt(){
 return trail.map(m=>{
  const [x1,y1]=A.center(...m.from),[x2,y2]=A.center(...m.to),a=Math.atan2(y2-y1,x2-x1),L=Math.hypot(x2-x1,y2-y1)
  if(m.shot)return `<circle class="trail" cx="${x2}" cy="${y2}" r="9"/>`
  const sx=x1+Math.cos(a)*12,sy=y1+Math.sin(a)*12,ex=x1+Math.cos(a)*(L-16),ey=y1+Math.sin(a)*(L-16)
  const h=(d,t)=>[ex+Math.cos(a+t)*d,ey+Math.sin(a+t)*d]
  return `<path class="trail${m.battle?' fight':''}" d="M${sx} ${sy}L${ex} ${ey}"/><polygon class="trailhead" points="${[h(4,0),h(9,2.5),h(9,-2.5)].map(p=>p.join(',')).join(' ')}"/>`
 }).join('')
}
function dangerArt(){
 if(!showDanger||!human()||s.winner!==null)return ''
 const d=W.danger(s,s.player)
 return d.march.map(k=>`<polygon class="danger" points="${A.pts(A.corners(...W.parse(k),5))}"/>`).join('')+
  d.shots.map(k=>{const [x,y]=A.center(...W.parse(k));return `<circle class="dangershot" cx="${x}" cy="${y+A.SIZE*.42}" r="5"/>`}).join('')
}
function hintArt(){
 if(!hint)return ''
 if(hint.to&&hint.from){
  const [x1,y1]=A.center(...hint.from),[x2,y2]=A.center(...hint.to),a=Math.atan2(y2-y1,x2-x1),L=Math.hypot(x2-x1,y2-y1)
  if(hint.kind==='fire')return `<circle class="hintring" cx="${x2}" cy="${y2}" r="${A.SIZE*.6}"/><path class="hintring" d="M${x2-10} ${y2}h20M${x2} ${y2-10}v20"/>`
  const sx=x1+Math.cos(a)*12,sy=y1+Math.sin(a)*12,ex=x1+Math.cos(a)*(L-14),ey=y1+Math.sin(a)*(L-14)
  const h=(d,t)=>[ex+Math.cos(a+t)*d,ey+Math.sin(a+t)*d]
  return `<path class="hint" d="M${sx} ${sy}L${ex} ${ey}"/><polygon class="hinthead" points="${[h(5,0),h(12,2.6),h(12,-2.6)].map(p=>p.join(',')).join(' ')}"/>`
 }
 if(hint.at)return `<polygon class="hintring" points="${A.pts(A.corners(...hint.at,3))}"/>`
 return ''
}
function overlays(){
 let out=dangerArt()+trailArt()+hintArt()
 if(sel){
  out+=`<polygon class="sel" points="${A.pts(A.corners(sel.q,sel.r,2))}"/>`
  if(!aiming&&chosen.size&&human()){
   for(const [k,info] of Object.entries(W.reachable(s,sel.q,sel.r,[...chosen]))){
    const [q,r]=W.parse(k)
    out+=info.attack?`<polygon class="attack" points="${A.pts(A.corners(q,r,4))}"/>`:`<polygon class="reach" points="${A.pts(A.corners(q,r,3))}"/>`
   }
  }
 }
 if(aiming){
  const u=s.units.find(u=>u.id===aiming)
  for(const [q,r] of W.targets(s,u)){
   const [x,y]=A.center(q,r)
   out+=`<circle class="target" cx="${x}" cy="${y}" r="${A.SIZE*.55}"/><path class="target" d="M${x-8} ${y}h16M${x} ${y-8}v16"/>`
  }
 }
 if(lastShot){
  const [x1,y1]=A.center(...lastShot.from),[x2,y2]=A.center(...lastShot.land)
  const mx=(x1+x2)/2,my=Math.min(y1,y2)-Math.hypot(x2-x1,y2-y1)*.35
  out+=`<path class="shot" d="M${x1} ${y1}Q${mx} ${my} ${x2} ${y2}"/>`
  if(lastShot.fresh){out+=`<g class="splash"><circle cx="${x2}" cy="${y2}" r="16" fill="${lastShot.ammo==='fire'?'#e0601c':'#7a2410'}" opacity=".55"/><path d="M${x2-12} ${y2-12}l24 24M${x2+12} ${y2-12}l-24 24" stroke="#2a1a0c" stroke-width="3"/></g>`;lastShot.fresh=false}
  else out+=`<path d="M${x2-6} ${y2-6}l12 12M${x2+6} ${y2-6}l-12 12" stroke="#7a2410" stroke-width="2.5" pointer-events="none"/>`
 }
 return out
}
// Only slide when the destination was empty, so troops already standing there don't move.
function setSlide(from,to){slide=W.unitsAt(s,...to).length?null:{from,to}}
function drawBoard(){
 const vb=viewBox()
 const hexes=allHexes()
 let body=''
 for(const h of hexes){
  const c=A.corners(h.q,h.r)
  const own=h.owner!=null?`<polygon points="${A.pts(A.corners(h.q,h.r,3))}" fill="none" stroke="${A.FACTION[h.owner]}" stroke-width="${h.town?4:2.5}" opacity="${h.town?.85:.5}"/>`:''
  body+=`<g class="hex" data-k="${W.key(h.q,h.r)}" role="button" tabindex="0" aria-label="${label(h)}"><polygon class="fill" points="${A.pts(c)}" fill="${{plain:'#e3d6a4',forest:'#a9b585',hills:'#d6b67c',mountain:'#b9ada0',lake:'#a9c3c2',river:'#9dbcc4',ford:'#c4cfae'}[h.terrain]}" stroke="#3b2a1a" stroke-width="1.1" stroke-opacity=".7" filter="url(#wash)"/>${own}${A.terrainArt(h)}${A.townArt(h)}${A.wallsArt(h)}</g>`
 }
 let units=''
 for(const h of hexes){
  const here=W.unitsAt(s,h.q,h.r);if(!here.length)continue
  // Troops that just marched slide in from the hex they left.
  if(slide&&slide.to[0]===h.q&&slide.to[1]===h.r&&!reduced()){
   const [x1,y1]=A.center(...slide.from),[x2,y2]=A.center(...slide.to)
   units+=`<g><animateTransform attributeName="transform" type="translate" from="${x1-x2} ${y1-y2}" to="0 0" dur="0.32s" fill="freeze"/>${A.tokens(h,here)}</g>`
  }else units+=A.tokens(h,here)
 }
 slide=null
 $('#board svg')?.remove();$('#board .zoom')?.remove();$('#board').classList.toggle('zoomed',zoom>1)
 $('#board').insertAdjacentHTML('beforeend',`<div class="zoom"><button data-z="in" aria-label="Zoom in" ${zoom>=3?'disabled':''}>+</button><button data-z="out" aria-label="Zoom out" ${zoom<=1?'disabled':''}>−</button></div>`)
 $('#board').insertAdjacentHTML('afterbegin',`<svg viewBox="${vb.join(' ')}" role="img" aria-label="War map">${A.defs()}
 <rect x="${vb[0]}" y="${vb[1]}" width="${vb[2]}" height="${vb[3]}" fill="#eadcb4"/>
 ${body}<g pointer-events="none">${hexes.map(A.townName).join('')}</g><g pointer-events="none">${units}</g><g pointer-events="none">${overlays()}</g>
 <rect x="${vb[0]}" y="${vb[1]}" width="${vb[2]}" height="${vb[3]}" filter="url(#paper)" opacity=".55" pointer-events="none"/>
 <rect x="${vb[0]}" y="${vb[1]}" width="${vb[2]}" height="${vb[3]}" fill="url(#vignette)" pointer-events="none"/>
 ${compassRose(vb)}</svg>`)
}
function compassRose(vb){
 const x=vb[0]+vb[2]-58,y=vb[1]+62
 return `<g transform="translate(${x} ${y})" pointer-events="none" opacity=".8"><circle r="30" fill="none" stroke="#3b2a1a" stroke-width="1"/><circle r="24" fill="none" stroke="#3b2a1a" stroke-width=".5"/>
 <path d="M0-34L5 0L0 34L-5 0Z" fill="#3b2a1a" opacity=".55"/><path d="M-34 0L0-5L34 0L0 5Z" fill="#3b2a1a" opacity=".3"/><text y="-37" font-size="10" text-anchor="middle" fill="#3b2a1a">N</text></g>`
}
function label(h){
 const here=W.unitsAt(s,h.q,h.r)
 return (h.town?h.town.name+', ':'')+W.TERRAIN[h.terrain].name+(h.owner!=null?', held by '+side(h.owner):'')+(here.length?', '+here.length+' '+side(here[0].owner)+' units':'')
}

// ---------- Side panel ----------
function windArrow(){
 const a=s.wind.angle,n=s.wind.strength
 const len=8+n*12
 return `<svg viewBox="-34 -34 68 68" width="68" height="68" aria-hidden="true"><circle r="31" fill="#f6ecd0" stroke="#3b2a1a"/><g transform="rotate(${a*180/Math.PI})"><path d="M${-len} 0H${len}" stroke="#7a2410" stroke-width="3"/><path d="M${len+6} 0l-9-6v12Z" fill="#7a2410"/></g></svg>`
}
function drawPanel(){
 const p=s.player
 $('#turn').className='card'+(p?' ember':'')
 const who=mode==='local'?side(p):p?'Ember · '+LEVELS[mode].name+(TEMPERS[s.temper?.[1]]?.mix?' ('+TEMPERS[s.temper[1]].name.replace(/^a /,'')+')':''):'Blue · You'
 const where=camp?(camp.id==='march'?'March ':'War ')+(camp.chapter+1)+' of '+chaptersOf(camp.id).length+': '+chaptersOf(camp.id)[camp.chapter].title:s.daily?"Today's war":s.map==='wild'?'Wild lands':s.map==='river'?'The Greywater':'Old Frontier'
 $('#turn').innerHTML=`<div class="row"><h2>${who}</h2><span class="muted">Round ${Math.min(s.round,W.ROUND_LIMIT)} of ${W.ROUND_LIMIT}<br>${where}${s.map==='wild'&&s.mapSeed!=null&&!camp&&!s.daily?' <button class="linkish" id="sharemap" title="Copy a link that opens this same map">Share map</button>':''}</span></div>
 <div class="row"><span class="gold">${s.gold[p]}</span><span class="muted">+${W.income(s,p)} a turn</span></div>
 <div class="muted">Towns pay · Blue ${W.income(s,0)} · Ember ${W.income(s,1)}</div>${voice&&!p?`<p class="voice"><b>The ${LEVELS[mode].name}:</b> “${voice}”</p>`:''}`
 $('#compass').innerHTML=windArrow()+`<div><b>Wind ${s.wind.strength.toFixed(1)}</b><div class="muted">The arrow shows where it blows. It pushes stones along with it, more on high arcs.</div>${s.weather?`<div class="weather"><b>${W.WEATHER[s.weather].name}:</b> ${W.WEATHER[s.weather].text}</div>`:''}</div>`
 drawInfo()
 drawShop()
 $('#endturn').disabled=busy||!human()||s.winner!==null
 $('#hintbtn').disabled=$('#endturn').disabled
 $('#undo').disabled=busy||!human()||!undo.length||s.winner!==null
}
function drawInfo(){
 const box=$('#info')
 if(!sel){
  const foe=side(1-s.player)
  const t=mode!=='local'&&TEMPERS[s.temper?.[1]]
  box.innerHTML='<h2>Orders</h2><div class="muted">Select one of your hexes to give orders. Your keep is in the lower left.</div>'+(t?`<div class="muted small">The ${LEVELS[mode].name} ${t.mix?'is '+t.name+' this war: '+t.text:t.text+' this war'}.</div>`:'')+
   (human()&&s.winner===null?`<label class="dangertoggle"><input type="checkbox" id="dangerbox"${showDanger?' checked':''}> Show where ${foe} can strike next turn</label>`+(showDanger?(()=>{const d=W.danger(s,s.player);return `<div class="muted small">${d.march.length||d.shots.length?`Red edges: ${foe} troops could attack or walk in (${d.march.length}). Red dots: in ${foe} catapult range (${d.shots.length}).`:`Nothing of yours is in ${foe}'s reach right now.`}</div>`})():''):'')
  $('#dangerbox')?.addEventListener('change',e=>{showDanger=e.target.checked;localStorage.setItem('rival-keeps-danger',showDanger?'on':'off');render()})
  return
 }
 const h=W.hexAt(s,sel.q,sel.r),here=W.unitsAt(s,sel.q,sel.r)
 const bonus=W.defenseBonus(s,sel.q,sel.r)
 let html=`<h2>${h.town?h.town.name:W.TERRAIN[h.terrain].name}</h2><div class="muted">${W.TERRAIN[h.terrain].name}${!W.TERRAIN[h.terrain].pass?' · no troops can enter':W.TERRAIN[h.terrain].stop&&!h.town?' · a march stops here':''}${h.town?' · pays '+h.town.value:''}${h.owner!=null?' · '+side(h.owner):''}${h.walls?' · walls '+h.walls:''}${bonus?' · defenders +'+bonus:''}</div>`
 if(here.length){
  const mine=here[0].owner===s.player&&human()
  html+='<div class="units">'+here.map(u=>{
   const spent=u.moved
   const on=chosen.has(u.id)
   return `<button class="chip${spent?' spent':''}" data-unit="${u.id}" aria-pressed="${mine&&!spent?on:false}" ${!mine||spent?'disabled':''} title="${u.vet?'Veteran '+W.UNITS[u.type].name.toLowerCase()+', +1 on battle rolls':W.UNITS[u.type].name}${spent?' (done this turn)':''}">${A.unitIcon(u.type,u.owner)}${u.vet?'<span class="vet" aria-hidden="true">★</span>':''}${W.UNITS[u.type].name}${u.vet?'<span class="sr"> (veteran)</span>':''}</button>`
  }).join('')+'</div>'
  if(mine){
   const acts=[]
   for(const u of here.filter(u=>u.type==='catapult'&&!u.moved&&!u.fired)){
    if(W.targets(s,u).length)acts.push(`<button data-fire="${u.id}">${aiming===u.id?'Cancel aiming':'Fire catapult'}</button>`)
   }
   if(chosen.size)acts.push('<span class="muted">Golden hexes: march. Red: attack.</span>')
   html+='<div class="actions">'+acts.join('')+'</div>'
  }
 }
 if(human()&&W.canFortify(s,sel.q,sel.r))html+=`<div class="actions" style="margin-top:6px"><button id="fortify">Build walls · 4 gold</button></div>`
 box.innerHTML=html
}
function musterAt(){
 const points=W.musterPoints(s,s.player)
 if(sel&&points.some(([q,r])=>q===sel.q&&r===sel.r))return [sel.q,sel.r]
 const cap=W.CAPITALS[s.player]
 return points.find(([q,r])=>q===cap[0]&&r===cap[1])||points[0]||null
}
function drawShop(){
 const at=musterAt(),p=s.player
 $('#musterat').textContent=at?'New troops arrive at '+W.hexAt(s,...at).town.name+'. Select a walled town to send them there.':'No keep or walled town to muster at.'
 $('#shop').innerHTML=Object.entries(W.UNITS).map(([t,u])=>`<button data-buy="${t}" ${!human()||busy||!at||s.gold[p]<u.cost||s.winner!==null?'disabled':''}>${A.unitIcon(t,p)}<span>${u.name}<br><small class="muted">${t==='ram'?'joins attacks, cancels walls':'move '+u.move+' · '+(u.att?'attack '+u.att+' · ':'')+'defend '+u.def}</small></span><b>${u.cost} ⛁</b></button>`).join('')
}
function render(){drawBoard();drawPanel();coach()}

let toastTimer
function toast(text,ms=2600){
 const t=$('#toast');t.textContent=text;t.classList.add('show')
 $('#news').textContent=text
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),ms)
}
const lastLog=()=>s.log[s.log.length-1]?.text||''

// ---------- Input ----------
$('#board').addEventListener('click',e=>{
 const g=e.target.closest('.hex')
 if(!g||busy||!human()||s.winner!==null)return
 if(hint&&!(hint.kind==='move'&&W.key(...hint.to)===g.dataset.k))hint=null
 const [q,r]=W.parse(g.dataset.k)
 if(aiming){
  const u=s.units.find(u=>u.id===aiming)
  if(W.targets(s,u).some(([a,b])=>a===q&&b===r))return openAim(u,[q,r])
  aiming=null
 }
 if(sel&&chosen.size){
  const info=W.reachable(s,sel.q,sel.r,[...chosen])[W.key(q,r)]
  if(info){
   if(info.attack)return askAttack([q,r])
   keepUndo()
   setSlide([sel.q,sel.r],[q,r])
   W.move(s,sel.q,sel.r,[...chosen],[q,r])
   toast(lastLog().includes('takes')?lastLog():'Marched.')
   sel={q,r};chosen.clear()
   return afterAction()
  }
 }
 sel={q,r}
 chosen=new Set(W.unitsAt(s,q,r).filter(u=>u.owner===s.player&&!u.moved).map(u=>u.id))
 render()
})
$('#board').addEventListener('click',e=>{const z=e.target.closest('[data-z]')?.dataset.z;if(z)setZoom(z==='in'?Math.min(3,zoom+1):Math.max(1,zoom-1))})
$('#info').addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b||busy)return
 if(b.dataset.unit){const id=+b.dataset.unit;chosen.has(id)?chosen.delete(id):chosen.add(id);aiming=null;render();return}
 if(b.dataset.fire){const id=+b.dataset.fire;aiming=aiming===id?null:id;chosen.clear();render();if(aiming)toast('Click a ringed hex to aim at it.');return}
 if(b.id==='fortify'){keepUndo();W.fortify(s,sel.q,sel.r);toast(lastLog());afterAction()}
})
$('#shop').addEventListener('click',e=>{
 const b=e.target.closest('button[data-buy]')
 if(!b||busy)return
 const at=musterAt()
 keepUndo()
 W.buy(s,b.dataset.buy,...at)
 toast(lastLog()+'. They can act next turn.')
 afterAction()
})
// Undo: marches, purchases and walls can be taken back until a die is rolled or a stone thrown.
let undo=[]
function keepUndo(){undo.push(W.clone(s));if(undo.length>30)undo.shift()}
$('#undo').onclick=()=>{
 if(!undo.length||busy||!human())return
 const used=s.hints;s=undo.pop();if(used)s.hints=used;sel=null;chosen.clear();aiming=null;hint=null
 toast('Taken back.');save();render()
}
function afterAction(){
 trail=[];hint=null
 save();render()
 if(s.winner!==null)return victory()
}

// Battle report: each round's dice, filled in where they hit.
const ONE={foot:'footman',knight:'knight',catapult:'catapult',ram:'ram'},MANY={foot:'footmen',knight:'knights',catapult:'catapults',ram:'rams'},SHORT={foot:'Foot',knight:'Kngt',catapult:'Cat',ram:'Ram'}
const countText=list=>Object.entries(list.reduce((m,u)=>(m[u.type]=(m[u.type]||0)+1,m),{})).map(([t,n])=>n+' '+(n===1?ONE:MANY)[t]).join(', ')||'nobody'
function showBattle(b,att,def,bonus,to){
 return new Promise(done=>{
  const h=W.hexAt(s,...to),place=h.town?h.town.name:'the '+W.TERRAIN[h.terrain].name.toLowerCase()
  const ap=att[0].owner,dp=1-ap
  let A=[...att].sort(W.byLoss),D=[...def].sort(W.byLoss)
  $('#btitle').textContent='Battle for '+place
  $('#bsides').textContent=side(ap)+' attacks with '+countText(att)+'. '+side(dp)+' defends with '+countText(def)+(bonus?', at +'+bonus:'')+'.'
  $('#brounds').innerHTML='';$('#bresult').textContent=''
  const rows=b.rounds.map((r,i)=>{
   const die=(d,u,need,p)=>`<span class="die side${p} ${d<=need?'hit':''}" title="${W.UNITS[u.type].name}: hits on ${need} or less">${d}<small>${SHORT[u.type]}</small></span>`
   const html=`<div class="bround"><span class="who">Round ${i+1}<br>${side(ap)}</span><div class="dice">${r.aRolls.map((d,j)=>die(d,A[j],r.aNeed?.[j]??W.UNITS[A[j].type].att,ap)).join('')}</div>
    <span class="who">${side(dp)}</span><div class="dice">${r.dRolls.map((d,j)=>die(d,D[j],r.dNeed?.[j]??Math.min(5,W.UNITS[D[j].type].def+(r.bonus??bonus)),dp)).join('')}</div>
    <span></span><span class="muted">${r.bonus!=null&&r.bonus<bonus&&!(i&&b.rounds[i-1].bonus<bonus)?'The ram breaks the gate, so the walls give no cover. ':''}${i&&r.bonus===bonus&&b.rounds[i-1].bonus<bonus?'The ram is gone, so the walls count again. ':''}${r.aHits} hit${r.aHits===1?'':'s'} for ${side(ap)}, ${r.dHits} for ${side(dp)}</span></div>`
   D=D.slice(r.aHits);A=A.slice(r.dHits)
   return html
  })
  const fresh=b.won?att.filter(u=>!u.vet&&b.attackers.some(x=>x.id===u.id)&&b.attackers.find(x=>x.id===u.id).vet).length:0
  const result=(b.won?side(ap)+' takes '+place+' with '+countText(b.attackers)+' left.'+(fresh?' '+(fresh===1?'One becomes a veteran':fresh+' become veterans')+' (★).':''):side(dp)+' holds '+place+(b.defenders.length?' with '+countText(b.defenders)+' left.':', though every defender fell.'))
  let i=0,timer=null
  const step=()=>{
   if(i<rows.length){sound('clash');$('#brounds').insertAdjacentHTML('beforeend',rows[i++]);$('#brounds').scrollTop=1e6;timer=setTimeout(step,reduced()||hurry?0:550)}
   else{$('#bresult').innerHTML='<b>'+result+'</b>';$('#bclose').textContent='Continue'}
  }
  $('#bclose').textContent='Skip'
  $('#bclose').onclick=()=>{
   if(i<rows.length){clearTimeout(timer);while(i<rows.length)$('#brounds').insertAdjacentHTML('beforeend',rows[i++]);step();return}
   $('#battle').close()
  }
  $('#battle').onclose=()=>{clearTimeout(timer);done()}
  $('#battle').showModal();step()
 })
}

function askAttack(to){
 const ids=[...chosen],o=W.odds(s,to[0],to[1],ids,600)
 const h=W.hexAt(s,...to),foes=W.unitsAt(s,...to)
 const count=countText
 $('#ctitle').textContent='Attack '+(h.town?h.town.name:'the '+W.TERRAIN[h.terrain].name.toLowerCase())+'?'
 const bonus=W.defenseBonus(s,...to)
 $('#cbody').innerHTML=`Your ${count(s.units.filter(u=>ids.includes(u.id)))} against ${count(foes)}${bonus?', who defend at +'+bonus:''}.${h.walls&&s.units.some(u=>ids.includes(u.id)&&u.type==='ram')?' Your ram cancels their walls while it lasts.':''}<br><b>Chance to win: ${Math.round(o.win*100)}%</b>${o.win>0?' · about '+o.survivors.toFixed(1)+' of yours survive on average':''}`
 $('#confirm').showModal()
 $('#cyes').onclick=()=>{
  $('#confirm').close()
  // Copies, because the battle can make some of them veterans afterwards.
  const att=s.units.filter(u=>ids.includes(u.id)).map(u=>({...u})),def=W.unitsAt(s,...to).map(u=>({...u})),bonus=W.defenseBonus(s,...to)
  setSlide([sel.q,sel.r],to)
  const res=W.move(s,sel.q,sel.r,ids,to)
  undo=[]
  if(res.won)sel={q:to[0],r:to[1]}
  chosen.clear()
  afterAction()
  showBattle(res.battle,att,def,bonus,to)
 }
 $('#cno').onclick=()=>$('#confirm').close()
}

// ---------- Aiming ----------
let aimState=null
const canvas=$('#aimcanvas'),ctx=canvas.getContext('2d')
const PX=(canvas.width-90)/8.5,GROUND=215,X0=50
function drawAim(ball){
 const {u,to,length,tail}=aimState
 ctx.clearRect(0,0,canvas.width,canvas.height)
 const sky=ctx.createLinearGradient(0,0,0,GROUND);sky.addColorStop(0,'#e9dcb6');sky.addColorStop(1,'#f3e9cc')
 ctx.fillStyle=sky;ctx.fillRect(0,0,canvas.width,GROUND)
 ctx.fillStyle='#d8c690';ctx.fillRect(0,GROUND,canvas.width,canvas.height-GROUND)
 ctx.strokeStyle='#3b2a1a';ctx.fillStyle='#3b2a1a';ctx.lineWidth=1.5
 ctx.beginPath();ctx.moveTo(0,GROUND);ctx.lineTo(canvas.width,GROUND);ctx.stroke()
 ctx.font='13px Georgia';ctx.textAlign='center'
 for(let i=0;i<=8;i++){const x=X0+i*PX;ctx.beginPath();ctx.moveTo(x,GROUND);ctx.lineTo(x,GROUND+8);ctx.stroke();ctx.fillText(i,x,GROUND+24)}
 ctx.fillText('hexes',X0+8.3*PX,GROUND+40)
 // Hills of the hexes in between, drawn faintly.
 const tx=X0+length*PX
 ctx.strokeStyle='#7a2410';ctx.lineWidth=2
 ctx.beginPath();ctx.moveTo(tx,GROUND);ctx.lineTo(tx,GROUND-58);ctx.stroke()
 ctx.fillStyle=A.FACTION[1-u.owner];ctx.beginPath();ctx.moveTo(tx,GROUND-58);ctx.lineTo(tx+26,GROUND-50);ctx.lineTo(tx,GROUND-42);ctx.fill()
 ctx.fillStyle='rgba(122,36,16,.15)';ctx.fillRect(tx-PX*.5,GROUND-4,PX,8)
 // Catapult
 const ang=+$('#angle').value*Math.PI/180
 ctx.fillStyle='#6b4423';ctx.strokeStyle='#2a1a0c';ctx.lineWidth=2
 ctx.fillRect(X0-24,GROUND-14,48,9)
 ctx.beginPath();ctx.arc(X0-14,GROUND-4,7,0,7);ctx.arc(X0+14,GROUND-4,7,0,7);ctx.fill();ctx.stroke()
 ctx.beginPath();ctx.moveTo(X0,GROUND-12);ctx.lineTo(X0-Math.cos(ang)*34,GROUND-12-Math.sin(ang)*34);ctx.lineWidth=5;ctx.stroke()
 // Wind sock
 ctx.lineWidth=1.5;ctx.fillStyle='#3b2a1a';ctx.textAlign='left'
 const dir=tail>=0?1:-1,wx=canvas.width-170
 ctx.fillText((Math.abs(tail)<.05?'No wind along this throw':tail>0?'Tailwind ':'Headwind ')+(Math.abs(tail)<.05?'':Math.abs(tail).toFixed(1)),wx,24)
 if(Math.abs(tail)>=.05){ctx.strokeStyle='#7a2410';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(wx+20,40);ctx.lineTo(wx+20+dir*Math.abs(tail)*45,40);ctx.stroke()
  ctx.beginPath();ctx.moveTo(wx+20+dir*(Math.abs(tail)*45+9),40);ctx.lineTo(wx+20+dir*Math.abs(tail)*45,34);ctx.lineTo(wx+20+dir*Math.abs(tail)*45,46);ctx.fillStyle='#7a2410';ctx.fill()}
 // Previous throw from this catapult
 const prev=aimState.practice?aimState.prev:throws[u.id]
 if(prev){arc(prev.length,prev.angle,'rgba(59,42,26,.45)',[5,5]);ctx.fillStyle='#3b2a1a';ctx.textAlign='center';ctx.fillText('last: '+prev.angle+'°, '+prev.power,X0+prev.length*PX,GROUND-6)}
 if(ball)arc(ball.length,ball.angle,'#2a1a0c',[],ball.t,ball.ammo==='fire'?'#e0601c':'#2a1a0c')
}
function arc(L,angleDeg,color,dash,t=1,ballColor='#2a1a0c'){
 const tan=Math.tan(angleDeg*Math.PI/180),Lp=Math.max(.01,L)*PX
 const at=f=>{const x=Lp*f;return [X0+x,GROUND-12+12*f-x*tan*(1-f)*.55]}
 ctx.strokeStyle=color;ctx.setLineDash(dash);ctx.lineWidth=2;ctx.beginPath()
 const steps=60,last=Math.round(steps*t)
 for(let i=0;i<=last;i++){const [x,y]=at(i/steps);i?ctx.lineTo(x,y):ctx.moveTo(x,y)}
 ctx.stroke();ctx.setLineDash([])
 if(t<1){const [x,y]=at(last/steps);ctx.fillStyle=ballColor;ctx.beginPath();ctx.arc(x,y,6,0,7);ctx.fill()}
}
function aimText(){
 $('#angleout').textContent=$('#angle').value+'°'
 $('#powerout').textContent=$('#power').value
 drawAim()
}
$('#angle').oninput=aimText;$('#power').oninput=aimText
// The − and + buttons step a slider by one, for fine aim on a phone. Hold to keep stepping.
for(const b of document.querySelectorAll('[data-nudge]')){
 let t=null
 const step=()=>{const el=$('#'+b.dataset.nudge);el.value=+el.value+ +b.dataset.by;aimText()}
 const stop=()=>{clearTimeout(t);clearInterval(t);t=null}
 b.addEventListener('pointerdown',e=>{e.preventDefault();step();t=setTimeout(()=>t=setInterval(step,70),380)})
 for(const ev of ['pointerup','pointerleave','pointercancel'])b.addEventListener(ev,stop)
 b.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();step()}})
}
function openAim(u,to){
 aimOpened=true
 const from=[u.q,u.r]
 aimState={u,to,length:W.euclid(from,to),tail:W.tailwind(s,from,to)}
 const h=W.hexAt(s,...to)
 $('#aimtitle').textContent='Aim at '+(h.town?h.town.name:'the '+W.TERRAIN[h.terrain].name.toLowerCase())+' · '+aimState.length.toFixed(1)+' hexes'
 const prev=throws[u.id]
 if(prev){$('#angle').value=prev.angle;$('#power').value=prev.power}
 const canFire=s.gold[s.player]>=W.FIRE_COST
 $('#ammofire').disabled=!canFire
 if(!canFire)document.querySelector('input[name=ammo][value=stone]').checked=true
 $('#aimhint').textContent='A full-power throw at 45° in still air carries about '+W.MAX_THROW+' hexes. Throws are never quite the same twice.'
 $('#loose').disabled=false
 $('#aim').showModal()
 aimText()
}
$('#aimcancel').onclick=()=>{const p=aimState?.practice;$('#aim').close();if(p){endRange();return}aiming=null;render()}
$('#loose').onclick=async()=>{
 if(aimState?.practice)return rangeLoose()
 const {u,to}=aimState
 const angle=+$('#angle').value,power=+$('#power').value
 $('#loose').disabled=true
 const ammo=document.querySelector('input[name=ammo]:checked').value
 const shot=W.fire(s,u.id,to,angle,power,ammo)
 undo=[]
 sound('whoosh')
 throws[u.id]={angle,power,length:shot.length}
 const frames=reduced()?1:36
 for(let i=1;i<=frames;i++){drawAim({length:shot.length,angle,t:i/frames,ammo});await new Promise(r=>requestAnimationFrame(r))}
 sound(shot.effect==='off'||(W.hexAt(s,...shot.land)&&W.isWater(W.hexAt(s,...shot.land)))?'splash':ammo==='fire'?'fire':'thud')
 await wait(350)
 $('#aim').close()
 aiming=null;lastShot={...shot,fresh:true}
 toast((shot.hit?'On target! ':'')+lastLog(),3600)
 afterAction()
}

// ---------- Firing range ----------
// Practice aiming with no war at stake: ten targets at random distances and winds. Hits score; the best score is kept.
const RANGEKEY='rival-keeps-range',RANGE_SHOTS=10
const rangeBest=()=>+localStorage.getItem(RANGEKEY)||0
function rangeTarget(){
 const r=aimState
 r.length=2+Math.floor(Math.random()*5);r.tail=Math.round((Math.random()*3.2-1.6)*10)/10
 $('#aimtitle').textContent='Firing range · target '+(r.n+1)+' of '+RANGE_SHOTS+' · '+r.length+' hexes'
 $('#loose').disabled=false;$('#loose').innerHTML='<b>Loose!</b>'
 aimText()
}
function openRange(){
 aimOpened=true
 aimState={practice:true,u:{id:'range',owner:0},n:0,hits:0,prev:null}
 $('#aim').classList.add('practice')
 $('#aimhint').textContent='Land a stone within half a hex of the flag. '+(rangeBest()?'Your best is '+rangeBest()+' of '+RANGE_SHOTS+'.':'A full-power throw at 45° in still air carries about '+W.MAX_THROW+' hexes.')
 $('#aimcancel').textContent='Leave the range'
 $('#aim').showModal()
 rangeTarget()
}
$('#aim').addEventListener('close',()=>{if(aimState?.practice)endRange()})
function endRange(){$('#aim').classList.remove('practice');$('#aimcancel').textContent='Cancel';$('#loose').innerHTML='<b>Loose!</b>';aimState=null}
async function rangeLoose(){
 const r=aimState
 if(r.n>=RANGE_SHOTS){r.n=0;r.hits=0;r.prev=null;$('#aimhint').textContent='Ten new targets. Good luck.';return rangeTarget()}
 const angle=+$('#angle').value,power=+$('#power').value
 $('#loose').disabled=true
 let g=0;for(let i=0;i<6;i++)g+=Math.random();g-=3
 const length=Math.max(0,W.carry(angle,power,r.tail)+g*0.12*Math.SQRT2)
 sound('whoosh')
 const frames=reduced()?1:36
 for(let i=1;i<=frames;i++){drawAim({length,angle,t:i/frames,ammo:'stone'});await new Promise(res=>requestAnimationFrame(res))}
 if(aimState!==r)return
 const off=length-r.length,hit=Math.abs(off)<0.5
 sound(hit?'thud':'splash')
 if(hit)r.hits++
 r.n++;r.prev={length,angle,power}
 const say=(hit?'Hit! ':Math.abs(off)<1?'Close: ':'')+(hit?'':(off<0?'short by ':'long by ')+Math.abs(off).toFixed(1)+' hexes. ')+'Score: '+r.hits+' of '+r.n+'.'
 if(r.n<RANGE_SHOTS){$('#aimhint').textContent=say;await wait(700);if(aimState===r)rangeTarget();return}
 const best=rangeBest(),record=r.hits>best
 if(record)localStorage.setItem(RANGEKEY,r.hits)
 $('#aimhint').textContent=say+' '+(record?'A new best!':'Your best is '+best+' of '+RANGE_SHOTS+'.')
 $('#aimtitle').textContent='Firing range · '+r.hits+' of '+RANGE_SHOTS+' on target'
 $('#loose').disabled=false;$('#loose').innerHTML='<b>Shoot again</b>'
}

// ---------- Turns ----------
// Hint: the Warlord's next step in your place, worked out on a copy so the war's dice are untouched.
const placeOf=([q,r])=>{const h=W.hexAt(s,q,r);return h.town?h.town.name:'the '+W.TERRAIN[h.terrain].name.toLowerCase()}
const listUnits=ids=>{const n={};for(const id of ids){const u=s.units.find(u=>u.id===id);if(u)n[u.type]=(n[u.type]||0)+1}
 return Object.entries(n).map(([t,k])=>k>1?k+' '+W.UNITS[t].name.toLowerCase():(t==='foot'?'a footman':t==='knight'?'a knight':'the '+W.UNITS[t].name.toLowerCase())).join(' and ')}
$('#hintbtn').onclick=()=>{
 if(busy||!human()||s.winner!==null)return
 const a=nextAction(JSON.parse(JSON.stringify(s)),'warlord')
 s.hints=(s.hints||0)+1;save()
 aiming=null
 if(!a){hint=null;sel=null;chosen.clear();render();return toast('Nothing more stands out. End your turn.')}
 if(a.kind==='move'){
  hint={kind:'move',from:a.from,to:a.to};sel={q:a.from[0],r:a.from[1]};chosen=new Set(a.ids)
  const info=W.reachable(s,a.from[0],a.from[1],a.ids)[W.key(...a.to)]
  render();return toast('Hint: '+(info?.attack?'attack '+placeOf(a.to)+' with '+listUnits(a.ids)+' from '+placeOf(a.from):'march '+listUnits(a.ids)+' from '+placeOf(a.from)+' to '+placeOf(a.to))+'. Tap the end of the blue arrow to go.')
 }
 if(a.kind==='fire'){
  const u=s.units.find(u=>u.id===a.id);hint={kind:'fire',from:[u.q,u.r],to:a.to};sel={q:u.q,r:u.r};chosen.clear()
  render();return toast('Hint: throw a '+(a.ammo==='fire'?'fire pot':'stone')+' from the catapult at '+placeOf([u.q,u.r])+' at '+placeOf(a.to)+'. The aim is up to you.')
 }
 hint={kind:a.kind,at:a.at};sel=null;chosen.clear();render()
 toast(a.kind==='buy'?'Hint: muster '+W.UNITS[a.type].name.toLowerCase()+' at '+placeOf(a.at)+'.':'Hint: build up the walls at '+placeOf(a.at)+'.')
}
$('#endturn').onclick=()=>{
 hint=null
 if(busy||!human())return
 W.endTurn(s);sel=null;chosen.clear();aiming=null;lastShot=null;undo=[];trail=[]
 save()
 if(s.winner!==null){render();return victory()}
 if(mode==='local'){
  render()
  $('#passtitle').textContent=side(s.player)+"'s turn"
  $('#passbody').textContent='Pass the device to '+side(s.player)+'. Round '+s.round+'. '+side(s.player)+' has '+s.gold[s.player]+' gold.'+(s.weather?' '+W.WEATHER[s.weather].name+': '+W.WEATHER[s.weather].text:'')
  $('#passok').onclick=()=>$('#pass').close()
  $('#pass').showModal()
 }else cpuTurn()
}
let hurry=false
const pause=ms=>wait(hurry?0:ms)
// One line on what Ember did, read from its log entries for the turn.
// Now and then Ember's general says a line after its turn, drawn from what just happened.
const VOICE={
 took:['{t} flies Ember colours now.','{t} was poorly guarded.','One town closer to your keep.','Your banners at {t} burned well.'],
 lost:['A setback at {t}. Nothing more.','You held {t}. Enjoy it while you can.','You fight better than I thought.'],
 stones:['My stones find their mark.','Count your troops, Blue. Then count them again.','The wind favours Ember today.'],
 walls:['Your walls are cracking.','Stone by stone, your keep comes down.'],
 rich:['Gold is not a sword. Not yet.','Rich lands need strong arms to hold them.'],
 ahead:['Yield, and I may spare your keep.','The border is ours. Only the keep remains.'],
 quiet:['Ember waits. Ember is patient.','Your move, Blue. Choose well.']
}
const SQUIRE_VOICE={
 took:['I took {t}! I really did.','{t} is ours now, I think.'],
 lost:['Oh. You were waiting at {t}.','Ouch. {t} was a bad idea.'],
 stones:['I hit something! Was that you?'],
 walls:['Your walls are cracking. Sorry.'],
 rich:['You have so much gold.'],
 ahead:['Am I winning? I think I am winning.'],
 quiet:['Hmm. What would a real general do?']
}
function generalLine(lines){
 if(mode==='local'||!LEVELS[mode])return ''
 let took=null,lost=null,stones=0,walls=0
 for(const l of lines){let m
  if(m=l.match(/ takes (.+)$/))took=m[1]
  else if((m=l.match(/^Blue holds (.+?)\. /))&&/^[A-Z]/.test(m[1]))lost=m[1]
  else if(/ catapult crushes (?!its own)| fire pot burns [1-9]/.test(l))stones++
  else if(/ catapult cracks the walls/.test(l))walls++}
 const a=W.income(s,0),b=W.income(s,1)
 const kind=took?'took':lost?'lost':stones>=2?'stones':walls?'walls':b>=a+6?'ahead':a>=b+6?'rich':s.round%4===0?'quiet':null
 if(!kind||(kind!=='lost'&&s.round%2))return ''
 const set=(mode==='squire'?SQUIRE_VOICE:VOICE)[kind]
 return set[(s.round*7+(s.mapSeed??0))%set.length].replace('{t}',took||lost||'')
}
function turnRecap(lines){
 const took=[],won=[],lost=[];let crushed=0,cracked=0,burned=0,mustered=0
 for(const t of lines){
  let m
  if(m=t.match(/ takes (.+)$/))took.push(m[1])
  else if(m=t.match(/ wins the battle at (.+) with /))won.push(m[1])
  else if(m=t.match(/^Blue holds (.+?)\. /))lost.push(m[1])
  else if(/ catapult crushes (?!its own)/.test(t))crushed++
  else if(/ catapult cracks the walls/.test(t))cracked++
  else if(m=t.match(/ fire pot burns (\d+)/))burned+=+m[1]
  else if(/ musters /.test(t))mustered++
 }
 const list=a=>a.length>1?a.slice(0,-1).join(', ')+' and '+a[a.length-1]:a[0]
 const parts=[]
 if(took.length)parts.push('took '+list([...new Set(took)]))
 const wonOnly=won.filter(p=>!took.includes(p))
 if(wonOnly.length)parts.push('won a battle at '+list([...new Set(wonOnly)]))
 if(lost.length)parts.push('was beaten back at '+list([...new Set(lost)]))
 const hits=crushed+burned
 if(hits)parts.push('knocked out '+hits+' of your troops with catapults')
 if(cracked)parts.push('cracked '+(cracked===1?'one wall':cracked+' walls'))
 if(mustered)parts.push('mustered '+mustered+(mustered===1?' troop':' troops'))
 if(!parts.length)return 'Ember only marched. '
 return 'Ember '+list(parts)+'. '
}
async function cpuTurn(){
 const game=s,logStart=s.log.length
 trail=[]
 busy=true;hurry=fastTurns;render()
 toast('The '+LEVELS[mode].name+' is moving…'+(fastTurns?'':' tap the map to hurry them'))
 await pause(500)
 for(let i=0;i<120&&s.winner===null;i++){
  if(s!==game)return
  const a=nextAction(s,mode)
  if(!a)break
  const big=a.kind==='fire'||(a.kind==='move'&&W.unitsAt(s,a.to[0],a.to[1]).some(u=>u.owner!==s.player))
  if(a.kind==='move'&&big){sel={q:a.from[0],r:a.from[1]};chosen=new Set();render();await pause(280);if(s!==game)return}
  const battleInfo=a.kind==='move'&&big&&!hurry?{att:s.units.filter(u=>a.ids.includes(u.id)).map(u=>({...u})),def:W.unitsAt(s,...a.to).map(u=>({...u})),bonus:W.defenseBonus(s,...a.to)}:null
  if(a.kind==='move')setSlide(a.from,a.to)
  const res=apply(s,a)
  if(a.kind==='move')trail.push({from:a.from,to:a.to,battle:big})
  if(a.kind==='fire')trail.push({from:res.from,to:res.land,shot:true})
  if(battleInfo&&res.battle){render();await showBattle(res.battle,battleInfo.att,battleInfo.def,battleInfo.bonus,a.to);continue}
  if(a.kind==='fire'){lastShot={...res,fresh:true};sel=null;sound(a.ammo==='fire'?'fire':'thud')}
  else if(a.kind==='move'){sel={q:a.to[0],r:a.to[1]};lastShot=null}
  render()
  if(a.kind!=='move'||res.battle||lastLog().includes('takes'))toast(lastLog(),2200)
  await pause(big?650:a.kind==='buy'?120:220)
 }
 if(s!==game)return
 if(s.winner===null)W.endTurn(s)
 sel=null;lastShot=null;busy=false
 save();render()
 if(s.winner!==null)return victory()
 if(s.weather==='gale')sound('gale');else if(s.weather==='harvest')sound('coins')
 const recap=turnRecap(s.log.slice(logStart).filter(l=>l.player===1).map(l=>l.text))
 voice=generalLine(s.log.slice(logStart).filter(l=>l.player===1).map(l=>l.text));drawPanel()
 toast(recap+'Your turn. Round '+s.round+'. You collect '+(W.income(s,0)+(s.weather==='harvest'?3:0))+' gold.'+(s.weather?' '+W.WEATHER[s.weather].name+': '+W.WEATHER[s.weather].text:'')+(trail.length&&s.round<=3?' Red arrows show what Ember just did.':''))
}
// ---------- Your record against each general ----------
const RECKEY='rival-keeps-record'
// Medals for a victory over the computer. Each is checked from the war's own statistics.
const MEDALS=[
 {id:'swift',name:'Swift siege',text:'Take the enemy keep by round 8',won:(st,s,keep)=>keep&&s.round<=8},
 {id:'iron',name:'Iron line',text:'Win losing 3 troops or fewer',won:st=>st.lost[0]<=3},
 {id:'eagle',name:'Eagle eye',text:'Hit with 6 in 10 catapult shots or better, at least 5 shots',won:st=>st.shots[0]>=5&&st.hits[0]/st.shots[0]>=.6},
 {id:'land',name:'Lord of the land',text:'Win at the round limit with twice Ember\'s income',won:(st,s,keep)=>!keep&&W.income(s,0)>=2*W.income(s,1)},
 {id:'bane',name:"Warlord's bane",text:'Beat the Warlord',won:()=>mode==='warlord'||mode==='overlord'},
 {id:'crown',name:'Overlord\'s crown',text:'Beat the Overlord',won:()=>mode==='overlord'},
 {id:'host',name:'Hardened host',text:'Win with 8 or more veterans still standing',won:(st,s)=>s.units.filter(u=>u.owner===0&&u.vet).length>=8},
 {id:'steel',name:'Steel only',text:'Win without firing a single catapult stone',won:st=>st.shots[0]===0}
]
const record=()=>{try{return JSON.parse(localStorage.getItem(RECKEY))||{}}catch{return {}}}
function noteResult(w){
 if(mode==='local'||s.recorded)return
 s.recorded=true
 const r=record(),k=r[mode]??={won:0,lost:0,drawn:0}
 k[w===0?'won':w<0?'drawn':'lost']++
 const got=w===0&&s.stats?MEDALS.filter(m=>m.won(s.stats,s,lastLog().includes('captures the enemy keep'))):[]
 r.medals??={};for(const m of got)r.medals[m.id]=(r.medals[m.id]||0)+1
 s.medals=got.map(m=>m.id)
 if(camp&&w===0&&camp.chapter===chaptersOf(camp.id).length-1){if(camp.id==='march')r.marches=(r.marches||0)+1;else{r.campaigns=(r.campaigns||0)+1;r.marchBoons=camp.boons}}
 if(s.daily){
  const d=r.day?.date===s.daily?r.day:(r.day={date:s.daily,tries:0,best:null})
  d.tries++
  if(w===0){
   const n=Math.min(s.round,W.ROUND_LIMIT);s.dayBest=d.best==null||n<d.best;if(s.dayBest)d.best=n
   const st=r.streak??={last:null,count:0}
   if(st.last!==s.daily){const y=new Date(s.daily+'T12:00');y.setDate(y.getDate()-1);const yd=y.getFullYear()+'-'+String(y.getMonth()+1).padStart(2,'0')+'-'+String(y.getDate()).padStart(2,'0');st.count=st.last===yd?st.count+1:1;st.last=s.daily}
  }
 }
 localStorage.setItem(RECKEY,JSON.stringify(r))
}
// A small map that replays who held what, round by round, with a slider and a play button.
function replayMap(){
 const f=(s.stats?.maps??[]).slice()
 f[Math.min(s.round,W.ROUND_LIMIT)]=W.ownerSnap(s)
 const frames=f.map((m,i)=>m&&[i,m]).filter(Boolean)
 if(frames.length<3)return ''
 const hx=Object.values(s.hexes),cs=hx.map(h=>A.center(h.q,h.r))
 const xs=cs.map(c=>c[0]),ys=cs.map(c=>c[1]),m=A.SIZE+2
 const vb=[Math.min(...xs)-m,Math.min(...ys)-m,Math.max(...xs)-Math.min(...xs)+2*m,Math.max(...ys)-Math.min(...ys)+2*m]
 const polys=hx.map((h,i)=>`<polygon data-i="${i}" data-t="${W.TERRAIN[h.terrain].pass?'':W.isWater(h)?'water':'rock'}" points="${A.pts(A.corners(h.q,h.r,1))}"${h.town?' class="town"':''}/>`).join('')
 replayFrames=frames
 return `<figure class="replay"><figcaption>The war, round by round</figcaption><svg viewBox="${vb.map(n=>n.toFixed(0)).join(' ')}" role="img" aria-label="Map of who held each hex">${polys}</svg>
  <div class="replayrow"><button id="replayplay" type="button" aria-label="Play the replay">▶</button><input id="replayslider" type="range" min="0" max="${frames.length-1}" value="${frames.length-1}" aria-label="Round"><span id="replaylabel"></span></div></figure>`
}

function showFrame(n){
 const [i,m]=replayFrames[n],svg=$('.replay svg')
 if(!svg)return
 svg.querySelectorAll('polygon').forEach(p=>{const o=m[p.dataset.i];p.setAttribute('class',(p.classList.contains('town')?'town ':'')+(o==='-'?'none':o==='0'?'blue':'ember'))})
 $('#replayslider').value=n
 const c=[...m].reduce((a,o)=>(o!=='-'&&a[o]++,a),[0,0])
 $('#replaylabel').textContent=(n===replayFrames.length-1?'End':'Round '+(i+1))+' · Blue '+c[0]+' hexes, Ember '+c[1]
}
function wireReplay(){
 clearInterval(replayTimer);replayTimer=null
 if(!$('.replay'))return
 showFrame(replayFrames.length-1)
 $('#replayslider').oninput=e=>{stopReplay();showFrame(+e.target.value)}
 $('#replayplay').onclick=()=>{
  if(replayTimer)return stopReplay()
  let n=+$('#replayslider').value;if(n>=replayFrames.length-1)n=0
  showFrame(n);$('#replayplay').textContent='❚❚';$('#replayplay').setAttribute('aria-label','Pause the replay')
  replayTimer=setInterval(()=>{if(!$('.replay')||n>=replayFrames.length-1)return stopReplay();showFrame(++n)},matchMedia('(prefers-reduced-motion: reduce)').matches?1400:650)
 }
}
function stopReplay(){clearInterval(replayTimer);replayTimer=null;const b=$('#replayplay');if(b){b.textContent='▶';b.setAttribute('aria-label','Play the replay')}}
// A small line chart of each side's gold per turn, round by round.
function trendChart(){
 const t=(s.stats?.trend??[]).slice()
 t[Math.min(s.round,W.ROUND_LIMIT)]=[W.income(s,0),W.income(s,1)]
 const pts=t.map((v,i)=>v&&[i,v]).filter(Boolean)
 if(pts.length<3)return ''
 const W0=300,H0=110,pad=22,maxX=pts[pts.length-1][0]||1,maxY=Math.max(4,...pts.flatMap(p=>p[1]))
 const x=i=>pad+(W0-pad-6)*i/maxX,y=v=>H0-16-(H0-26)*v/maxY
 const line=k=>pts.map(([i,v],n)=>(n?'L':'M')+x(i).toFixed(1)+' '+y(v[k]).toFixed(1)).join(' ')
 const last=pts[pts.length-1][1]
 const ly=v=>Math.max(9,Math.min(H0-18,v))
 return `<figure class="trend"><figcaption>Gold per turn, round by round</figcaption><svg viewBox="0 0 ${W0} ${H0}" role="img" aria-label="Blue went from ${pts[0][1][0]} to ${last[0]} gold a turn, Ember from ${pts[0][1][1]} to ${last[1]}">
  <line x1="${pad}" y1="${y(0)}" x2="${W0-6}" y2="${y(0)}" class="axis"/><text x="${pad-4}" y="${y(maxY)+4}" text-anchor="end">${maxY}</text><text x="${pad-4}" y="${y(0)+4}" text-anchor="end">0</text>
  <text x="${pad}" y="${H0-2}">round 1</text><text x="${W0-6}" y="${H0-2}" text-anchor="end">end</text>
  <path d="${line(1)}" class="ember"/><path d="${line(0)}" class="blue"/>
  <text x="${x(maxX)-4}" y="${ly(y(last[0])+(last[0]>=last[1]?-5:13))}" text-anchor="end" class="bl">Blue ${last[0]}</text><text x="${x(maxX)-4}" y="${ly(y(last[1])+(last[1]>last[0]?-5:13))}" text-anchor="end" class="el">Ember ${last[1]}</text></svg></figure>`
}

function victory(){
 const w=s.winner
 const wild=s.map==='wild'&&s.mapSeed!=null,again=!camp&&mode
 $('#passalt').hidden=!again
 $('#passalt').textContent=s.daily?"Try today's war again":wild?'Same map again':'Rematch'
 if(!s.daily&&!wild)$('#passalt').onclick=()=>{$('#pass').close();$('#passalt').hidden=true;$('#passok').textContent='Take command';$('#mapsel').value=s.map==='river'?'river':'classic';newWar(again)}
 else if(s.daily)$('#passalt').onclick=()=>{$('#pass').close();$('#passalt').hidden=true;$('#passok').textContent='Take command';newWar('daily')}
 else $('#passalt').onclick=()=>{$('#pass').close();$('#passalt').hidden=true;$('#passok').textContent='Take command';$('#mapsel').value='wild';sharedSeed=s.mapSeed;newWar(again)}
 noteResult(w)
 $('#passok').hidden=false
 sound(w<0?'dirge':mode==='local'||w===0?'horn':'dirge')
 $('#passtitle').textContent=w<0?'A draw':mode==='local'?side(w)+' wins the war!':w===0?'Victory!':'Defeat'
 const st=s.stats
 const row=(label,k,f=v=>v)=>`<tr><td>${label}</td><td>${f(0)}</td><td>${f(1)}</td></tr>`
 $('#passbody').innerHTML=lastLog().replace(/</g,'&lt;')+(st?`<table class="stats"><tr><th></th><th>Blue</th><th>Ember</th></tr>
  ${row('Catapult hits','hits',p=>st.hits[p]+' of '+st.shots[p])}${row('Battles won','won',p=>st.won[p]+' of '+st.battles[p])}
  ${row('Towns taken','towns',p=>st.towns[p])}${row('Troops mustered','bought',p=>st.bought[p])}${row('Troops lost','lost',p=>st.lost[p])}${st.vets?row('Veterans earned','vets',p=>st.vets[p]):''}
  ${row('Gold per turn at the end','inc',p=>W.income(s,p))}</table><p class="muted">Rounds fought: ${Math.min(s.round,W.ROUND_LIMIT)}${s.hints?' · hints used: '+s.hints:''}</p>`+replayMap()+trendChart():'')+(s.medals?.length?'<p class="medals">'+s.medals.map(id=>{const m=MEDALS.find(m=>m.id===id);return `<span class="medal" title="${m.text}">★ ${m.name}</span>`}).join(' ')+'</p>':'')
 $('#passok').textContent='New war'
 $('#passok').onclick=()=>{$('#pass').close();$('#passalt').hidden=true;$('#passok').textContent='Take command';openModes()}
 if(w===1&&mode!=='local'&&st){const tip=lessonTip(st);if(tip)$('#passbody').insertAdjacentHTML('beforeend','<p class="lesson"><b>For next time:</b> '+tip+'</p>')}
 if(camp)$('#passbody').innerHTML+=campaignEnd(w)
 if(s.daily&&mode!=='local'){
  const r=record(),d=r.day?.date===s.daily?r.day:null
  $('#passbody').insertAdjacentHTML('afterbegin','<p class="sharednote">'+(w===0?"Today's war won in "+rounds(Math.min(s.round,W.ROUND_LIMIT))+'. '+(s.dayBest?'That is your best today.':'Your best today is '+rounds(d?.best)+'.')+(r.streak?.count>1?' You have won '+r.streak.count+' days in a row.':'')+' <button class="linkish" id="sharedaily">Share your result</button>':"Today's war isn't won yet. The map stays the same until midnight, so you can try again.")+'</p>')
 }
 wireReplay()
 $('#pass').showModal()
 localStorage.removeItem(SAVE)
}

// After a defeat, one plain tip drawn from how the war went.
function lessonTip(st){
 const keep=lastLog().includes('captures the enemy keep')
 if(st.shots[0]>=4&&st.hits[0]/st.shots[0]<.3)return 'Only '+st.hits[0]+' of your '+st.shots[0]+' stones hit. The firing range under New war is a quick way to sharpen your aim.'
 if(st.bought[0]<st.bought[1]*.7)return 'Ember mustered '+st.bought[1]+' troops to your '+st.bought[0]+'. Spend your gold every turn, and take towns to earn more.'
 if(keep)return 'Ember stormed your keep. Leave a few troops at home and wall it, and tick Show where Ember can strike to see the danger coming.'
 if(st.towns[0]<st.towns[1])return 'Ember took '+st.towns[1]+' towns to your '+st.towns[0]+'. Towns pay every turn, so grab the near ones early.'
 return 'Ember finished with more gold a turn. Hold more towns by round 15.'
}

// ---------- Sharing a Wild lands map ----------
// A link with ?wild=<number> offers a new war on that same map. The dice still differ, because they follow the moves.
let sharedSeed=null
{
 const q=new URLSearchParams(location.search).get('wild')
 if(q&&/^\d{1,10}$/.test(q)&&+q<2**32){sharedSeed=+q;history.replaceState(null,'',location.pathname)}
}
$('#turn').addEventListener('click',async e=>{
 if(e.target.id!=='sharemap')return
 const url=location.origin+location.pathname+'?wild='+s.mapSeed
 try{
  if(navigator.share&&matchMedia('(pointer: coarse)').matches)await navigator.share({title:'Rival Keeps map',text:'Try this Wild lands map in Rival Keeps',url})
  else{await navigator.clipboard.writeText(url);toast('Link copied. It opens this same map for a new war.')}
 }catch(err){if(err?.name!=='AbortError')toast('Copy this link: '+url,6000)}
})

$('#pass').addEventListener('close',()=>$('#passalt').hidden=true)
// After winning Today's war: a short line to paste to friends, with the day, rounds and a few numbers.
$('#passbody').addEventListener('click',async e=>{
 if(e.target.id!=='sharedaily')return
 const st=s.stats,day=new Date(s.daily+'T12:00').toLocaleDateString(undefined,{month:'short',day:'numeric'})
 const text="Rival Keeps, Today's war for "+day+': won in '+rounds(Math.min(s.round,W.ROUND_LIMIT))+(st?(st.shots[0]?', '+st.hits[0]+' of '+st.shots[0]+' catapult hits':'')+', '+st.lost[0]+(st.lost[0]===1?' troop lost':' troops lost'):'')+(s.hints?', '+s.hints+(s.hints===1?' hint':' hints'):'')+'. '+location.origin+location.pathname
 try{
  if(navigator.share&&matchMedia('(pointer: coarse)').matches)await navigator.share({text})
  else{await navigator.clipboard.writeText(text);e.target.textContent='Copied'}
 }catch(err){if(err?.name!=='AbortError')e.target.insertAdjacentHTML('afterend','<br><small>'+text.replace(/</g,'&lt;')+'</small>')}
})
// ---------- Menus ----------
$('#board').addEventListener('pointerdown',()=>{if(busy)hurry=true})
const soundLabel=()=>$('#soundbtn').textContent=soundOn?'Sound on':'Sound off'
$('#soundbtn').onclick=()=>{soundOn=!soundOn;localStorage.setItem('rival-keeps-sound',soundOn?'on':'off');soundLabel();sound('clash')}
soundLabel()
let fastTurns=localStorage.getItem('rival-keeps-speed')==='fast'
const speedLabel=()=>$('#speedbtn').textContent='Ember: '+(fastTurns?'fast':'normal')
$('#speedbtn').onclick=()=>{fastTurns=!fastTurns;localStorage.setItem('rival-keeps-speed',fastTurns?'fast':'normal');speedLabel();if(busy&&fastTurns)hurry=true}
speedLabel()
$('#mapsel').value=localStorage.getItem('rival-keeps-map')||'classic'
function campLabel(){
 const c=campProgress(),r=record(),mc=campProgress('march')
 $('#campbtn').innerHTML=c.chapter||c.boons.length?'<b>Border campaign</b> · continue with war '+(c.chapter+1)+' of '+chaptersOf().length:'<b>Border campaign</b> · five wars in a row, each harder, with boons'
 const open=marchOpen();$('#marchbtn').disabled=!open
 $('#marchbtn').innerHTML=!open?'<b>Ember March</b> · win the Border campaign to open it':localStorage.getItem(CAMPAIGNS.march.key)?'<b>Ember March</b> · continue with war '+(mc.chapter+1)+' of '+chaptersOf('march').length:'<b>Ember March</b> · five hard wars in Ember country, with your boons'
 for(const b of document.querySelectorAll('#modes [data-mode]')){
  const k=r[b.dataset.mode],tag=b.querySelector('.rec')||b.appendChild(Object.assign(document.createElement('small'),{className:'rec'}))
  const d=r.day?.date===today()?r.day:null
  tag.textContent=b.dataset.mode==='daily'?(d?(d.best?'Won today in '+rounds(d.best):'Tried '+d.tries+(d.tries===1?' time':' times')+' today'):(r.streak?.count>1?r.streak.count+' days in a row':'')):b.dataset.mode==='campaign'?(r.campaigns?'Won '+r.campaigns+(r.campaigns===1?' time':' times'):''):b.dataset.mode==='range'?(rangeBest()?'Your best: '+rangeBest()+' of '+RANGE_SHOTS:''):b.dataset.mode==='march'?(r.marches?'Won '+r.marches+(r.marches===1?' time':' times'):''):k?'You: '+k.won+' won, '+k.lost+' lost'+(k.drawn?', '+k.drawn+' drawn':''):''
 }
 $('#camprestart').hidden=!c.chapter
 $('#marchrestart').hidden=!mc.chapter
 const got=MEDALS.filter(m=>r.medals?.[m.id])
 $('#medalline').innerHTML=got.length||r.captain||r.squire||r.warlord||r.overlord?'Medals: '+(got.length?got.map(m=>'<span class="medal" title="'+m.text+'">★ '+m.name+'</span>').join(' '):'none yet')+' <span class="muted">('+got.length+' of '+MEDALS.length+')</span>':''
}
function openModes(){campLabel();$('#modes').showModal()}
$('#newgame').onclick=openModes
$('#camprestart').onclick=()=>{if(confirm('Start the campaign over from the first war? Your boons will be lost.')){localStorage.removeItem(CAMPKEY);campLabel()}}
$('#marchrestart').onclick=()=>{if(confirm('Start the Ember March over from its first war? It starts again with the boons you carried out of the Border campaign.')){localStorage.removeItem(CAMPAIGNS.march.key);campLabel()}}
$('#modes').addEventListener('click',e=>{const m=e.target.closest('button')?.dataset.mode;if(m==='range'){$('#modes').close();openRange()}else if(m){$('#modes').close();newWar(m)}})
$('#howto').onclick=()=>$('#rules').showModal()
$('#logbtn').onclick=()=>{
 $('#log ol').innerHTML=[...s.log].reverse().map(l=>`<li class="${l.player?'e':'b'}">Round ${l.round}: ${l.text.replace(/</g,'&lt;')}</li>`).join('')||'<li>Nothing yet.</li>'
 $('#log').showModal()
}
document.addEventListener('keydown',e=>{if((e.key==='u'||((e.ctrlKey||e.metaKey)&&e.key==='z'))&&!document.querySelector('dialog[open]')&&!e.target.closest('input,select,textarea')){e.preventDefault();$('#undo').click()}
 else if(e.key==='h'&&!e.ctrlKey&&!e.metaKey&&!document.querySelector('dialog[open]')&&!e.target.closest('input,select,textarea'))$('#hintbtn').click()})
// Keyboard: Enter or Space on a focused hex acts like a click; arrow keys move focus to the neighbouring hex.
$('#board').addEventListener('keydown',e=>{
 const g=e.target.closest?.('.hex');if(!g)return
 if(e.key==='Enter'||e.key===' '){e.preventDefault();g.dispatchEvent(new MouseEvent('click',{bubbles:true}));const k=g.dataset.k;requestAnimationFrame(()=>document.querySelector(`.hex[data-k="${k}"]`)?.focus());return}
 const d={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!d)return
 e.preventDefault()
 const [q,r]=W.parse(g.dataset.k),[nq,nr]=[q+d[0],r+d[1]]
 if(W.inBoard(nq,nr))document.querySelector(`.hex[data-k="${nq},${nr}"]`)?.focus()
})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&aiming&&!$('#aim').open){aiming=null;render()}})

whatsNew()
const shared=sharedSeed;sharedSeed=null
if(load()){
 render()
 if(!human())cpuTurn()
 else toast('Welcome back. Your war is where you left it.')
}else newWar('captain')
if(shared!=null){
 sharedSeed=shared
 $('#mapsel').value='wild'
 $('#sharednote').hidden=false
 campLabel();$('#modes').showModal()
}

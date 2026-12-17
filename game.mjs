import {captain} from './captain.mjs'
import {army,roll,bricks,preferredBuild,wallGain,rally,opponent,prepare,tactics,volley,outcome} from './rules.mjs'
import {board,emblem} from './art.mjs'
const $=s=>document.querySelector(s)
let pair,round,result,orders,player,busy,used,current,mode='captain',audio,scouting
const names=['Blue','Ember']
const wait=ms=>new Promise(done=>setTimeout(done,ms))
function tone(freq,end,length,volume=.08){
 if(!audio)return
 const osc=audio.createOscillator(), gain=audio.createGain(), now=audio.currentTime
 osc.connect(gain).connect(audio.destination)
 osc.frequency.value=freq
 osc.frequency.exponentialRampToValueAtTime(end,now+length)
 gain.gain.value=volume
 gain.gain.exponentialRampToValueAtTime(.001,now+length)
 osc.start();osc.stop(now+length)
}
function start(){
 $('#ledger').replaceChildren()
 $('#history').hidden=true
 scouting=[]
 pair=[army(),army()]
 round=1
 result=null
 $('#news').textContent=mode==='local'?'Blue goes first. Lock in secret orders.':'You command Blue. Ember has locked in its move. Choose your dice and fire!'
 next()
}
function next(){
 orders=[]
 if(mode!=='local'){
  const dice=[roll(),roll()].sort((a,b)=>a-b)
  if(mode!=='solo' && dice[0]<3)dice[0]=roll()
  orders[1]=mode==='captain'?captain(pair[1],pair[0],dice,round,scouting):opponent(pair[1],pair[0],dice,round,mode==="hard")
 }
 turn(0)
}
function turn(i){
 player=i
 used=false
 let dice=[roll(),roll()]
 current={dice,index:+(dice[1]<dice[0]),type:preferredBuild(pair[i],pair[i].forge?'wall':'forge'),target:'keep',card:null}
 draw()
}
function face(n){
 return '<div class="face">'+['','5','19','159','1379','13579','134679'][n].split('').map(k=>'<i style="grid-area:'+Math.ceil(k/3)+'/'+((k-1)%3+1)+'"></i>').join('')+'</div>'
}
function draw(boardOnly=false){
 const focus=document.activeElement
 const restore=focus.dataset.card?'[data-card="'+focus.dataset.card+'"]':
  focus.id==='reroll'?'#d'+current.index:focus.id?'#'+focus.id:null
 $('#scene').innerHTML=board(pair)
 let teams=pair.map((a,i)=>`<div class="team"><div class="line"><b>${mode==='local'?names[i]:i?'Ember · CPU':'Blue · You'}</b><b>${a.hp} / 24</b></div><div class="bar"><div style="width:${100*a.hp/24}%"></div></div><small>Wall ${a.wall}/6　 Forge ${a.forge}/5</small></div>`)
 $('.stats').innerHTML=teams.join(`<div><small>ROUND</small><div class="round">${round}/10</div></div>`)
 if(boardOnly)return
 let {dice,index,type,target,card}=current
 const a=pair[player],n=bricks(dice[index])
 const boost=rally(a,pair[1-player])
 const strength=result===null && prepare({...a,spent:[...a.spent]},current)+boost
 const over=result!==null
 $('#tactics').hidden=over
 $('#tactics').innerHTML='<strong>'+names[player]+' tactics</strong>'+Object.entries(tactics).map(([key,[name,desc]])=>{
  const spent=a.spent.includes(key),full=key==='mend'&&a.hp===24
  return '<button data-card="'+key+'" aria-pressed="'+(key===card)+'" class="'+(card===key?'selected':'')+'" '+(spent||full?'disabled':'')+'>'+emblem(key)+name+' <em>'+(spent?'Spent':full?'Full HP':desc)+'</em></button>'
 }).join('')
 const btn=(id,name,on)=>`<button id="${id}" ${preferredBuild(a,id)!==id?"disabled":""} aria-pressed="${on}" class="${on?'selected':''}">${name}</button>`
 $('.controls').innerHTML=result!==null?`<h2>${['Ember wins','Draw','Blue wins!'][result+1]}</h2><button id="again">Play again</button>`:
 `<section><label>1　PICK BUILD DIE</label><div class="dice">${dice.map((d,i)=>btn('d'+i,face(d)+(i===index?'Build':'Fire'),index===i).replace('aria-pressed','aria-label="Die '+d+' for '+(i===index?'building':'firing')+'" aria-pressed')).join('')}</div><button id="reroll" ${used?'disabled':''}>${used?'Reroll used':'↻ Reroll selected die'}</button></section>
 <section><label>2　BUILD</label>${btn('wall',emblem('wall')+(a.wall===6?'Wall full':'Wall +'+wallGain(a,dice[index])),type==='wall')}${btn('forge',emblem('forge')+(a.forge===5?'Forge full':'Forge +'+Math.min(5-a.forge,n)),type==='forge')}</section>
 <section><label>3　AIM</label>${btn('keep',emblem('keep',!player)+'Enemy keep',target==='keep')}${btn('raid',emblem('forge')+'Enemy forge',target==='forge')}</section>
 <section><label>4　LAUNCH</label><button id="fire">${mode==="local"&&!player?"Lock in":"Fire!"}　➜<span>${strength} power${boost?" · Rally +1":""}</span></button></section>`
 if(restore)$(restore)?.focus({preventScroll:true})
}
$('.controls').onclick=e=>{
 let id=e.target.closest('button')?.id
 if(busy||!id||e.target.closest('button').disabled)return
 if(id==='again')return start()
 if(id==='fire')return launch()
 if(id==='reroll'&&!used){
  current.dice[current.index]=roll()
  used=true
  tone(620,150,.17)
 }
 if(id==='d0'||id==='d1')current.index=+id[1]
 if(id==='wall'||id==='forge')current.type=id
 if(id==='raid'||id==='keep')current.target=id==='raid'?'forge':'keep'
 draw()
}
$('#tactics').onclick=e=>{
 const key=e.target.closest('button')?.dataset.card
 if(!busy&&key&&!e.target.closest('button').disabled){current.card=current.card===key?null:key;draw()}
}
async function launch(){
 orders[player]=current
 if(mode==='local'&&!player){
  $('.controls').replaceChildren()
  $('#tactics').replaceChildren()
  handoff(1)
  return
 }
 busy=true
 document.querySelectorAll('main button').forEach(x=>x.disabled=true)
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const preview=pair.map(a=>({...a,spent:[...a.spent]}))
 orders.forEach((order,i)=>prepare(preview[i],order))
 $('#scene').innerHTML=board(preview)
 $('#news').textContent=orders.map((o,i)=>names[i]+' builds a '+o.type+(o.card?' • '+tactics[o.card][0]:'')).join('   /   ')
 $('#scene').classList.add('flying')
 tone(140,670,.35)
 await wait(reduced?0:210)
 orders.forEach((o,i)=>{
  const ball=document.createElement('div')
  ball.className='ball'+(i?' enemy':'')+(o.card==='salvo'?' burning':'')
  ball.style.setProperty('--landing',o.target==='forge'?(i?'5%':'92%'):(i?'13%':'84%'))
  $('#scene').append(ball)
 })
 await wait(reduced?200:750)
 $('#scene').classList.remove('flying')
 tone(135,32,.45,.24)
 const before=pair.map(a=>({...a}))
 const reports=volley(pair,orders)
 if(mode==='captain')scouting.push({type:orders[0].type,target:orders[0].target})
 const entry=document.createElement('article')
 const heading=document.createElement('strong')
 heading.textContent='Round '+round
 entry.append(heading)
 orders.forEach(({dice,index,type,target,card},i)=>{
  const row=document.createElement('p')
  const h=reports[i]
  const gain=preview[i][type]-before[i][type]
  const healed=preview[i].hp-before[i].hp
  const power=h.shield+h.broken+h.damage
  row.textContent=names[i]+' built '+type+' +'+gain+' (die '+dice[index]+'), fired at the '+target+' for '+power+' (die '+dice[1-index]+')'+(card?' with '+tactics[card][0]:'')+(healed?' +'+healed+' HP':'')+(h.boost?' +1 rally':'')+'. Wall absorbed '+h.shield+', forge lost '+h.broken+', keep took '+h.damage+'.'
  entry.append(row)
 })
 $('#ledger').prepend(entry)
 $('#history').hidden=false
 document.querySelector('#history').disabled=false
 const report=h=>[h.damage+' keep',h.shield&&h.shield+' blocked',h.broken&&h.broken+' forge'].filter(Boolean).join(', ')
 $('#news').textContent=reports.map((h,i)=>names[i]+' hit for '+report(h)+(orders[i].card?' · '+tactics[orders[i].card][0]:'')).join('   /   ')
 result=outcome(pair,round)
 if(!pair[0].hp && !pair[1].hp){
  const note='Both keeps fell! Excess damage dealt · Blue '+pair[1].excess+' / Ember '+pair[0].excess
  $('#news').textContent=note
  entry.append(note)
 }
 if(result===null){
  round++
  if(mode==='local'){
   // Do not generate the next private roll until Blue has the device.
   draw(true)
   $('.controls').replaceChildren()
   $('#tactics').replaceChildren()
   handoff(0)
  }else next()
 }else draw()
 reports.forEach((h,i)=>{
  const pop=document.createElement('b')
  pop.className='pop'
  pop.style.left=i?'15%':'85%'
  pop.textContent=h.damage?'−'+h.damage:h.broken?'Forge hit':'Blocked!'
  $('#scene').append(pop)
  setTimeout(()=>pop.remove(),1300)
 })
 busy=false
 document.querySelectorAll('header button').forEach(x=>x.disabled=false)
 if(result!==null){
  for(const freq of result===1?[330,440,660]:[330,247,165]){
   tone(freq,freq,.23)
   await wait(150)
  }
 }
}
$('#pass').oncancel=e=>e.preventDefault()
function handoff(i){
 const dialog=$('#pass')
 dialog.querySelector('h2').textContent='Pass to '+names[i]
 dialog.querySelector('p').textContent=i?'Blue orders locked. Plan in secret.':$('#news').textContent
 $('#ready').onclick=()=>{dialog.close();if(i)turn(1);else next()}
 dialog.showModal()
}
$('#reset').onclick=()=>$('#modes').showModal()
$('#modes').onclick=e=>{
 if(e.target.dataset.mode){
  mode=e.target.dataset.mode
  $('#reset').textContent={captain:'CPU · Captain',solo:'CPU · Rookie',hard:'CPU · Veteran',local:'2 players'}[mode]+' ▾'
  $('#modes').close()
  start()
 }
}
$('#sound').onclick=()=>{
 if(audio){audio.close();audio=null}
 else{audio=new AudioContext();tone(380,760,.22)}
 $('#sound').textContent=audio?'Sound on':'Sound off'
}
start()

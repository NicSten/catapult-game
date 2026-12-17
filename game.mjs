import {army,roll,bricks,build,hit,plan,power,outcome} from './rules.mjs'
import {board} from './art.mjs'
const $=s=>document.querySelector(s)
let pair,dice,index,type,target,used,round,result,busy,enemy,move
function start(){
 pair=[army(),army()]
 round=1
 result=null
 next()
 $('#news').textContent='Choose a build die. The other die powers your catapult.'
}
function next(){
 dice=[roll(),roll()]
 index=+(dice[1]<dice[0])
 used=false
 type=pair[0].forge?'wall':'forge'
 target='keep'
 enemy=[roll(),roll()].sort((a,b)=>a-b)
 if(enemy[0]<3)enemy[0]=roll()
 move=plan(pair[1],pair[0],enemy)
 draw()
}
function face(n){
 return '<div class="face">'+['','5','19','159','1379','13579','134679'][n].split('').map(k=>'<i style="grid-area:'+Math.ceil(k/3)+'/'+((k-1)%3+1)+'"></i>').join('')+'</div>'
}
function draw(){
 $('#scene').innerHTML=board(pair)
 let teams=pair.map((a,i)=>`<div class="team"><div class="line"><b>${i?'Ember · CPU':'Blue · You'}</b><b>${a.hp} / 24</b></div><div class="bar"><div style="width:${100*a.hp/24}%"></div></div><small>Wall ${a.wall}/6　 Forge ${a.forge}/5</small></div>`)
 $('.stats').innerHTML=teams.join(`<div><small>ROUND</small><div class="round">${round}/10</div></div>`)
 let a=pair[0],n=bricks(dice[index]),preview={...a}
 build(preview,type,dice[index])
 const btn=(id,name,on)=>`<button id="${id}" aria-pressed="${on}" class="${on?'selected':''}">${name}</button>`
 $('.controls').innerHTML=result!==null?`<h2>${['Ember wins','Draw','Blue wins!'][result+1]}</h2><button id="again">Play again</button>`:
 `<section><label>1　PICK BUILD DIE</label><div class="dice">${dice.map((d,i)=>btn('d'+i,face(d)+(i===index?'Build':'Fire'),index===i).replace('aria-pressed','aria-label="Die '+d+'" aria-pressed')).join('')}</div><button id="reroll" ${used?'disabled':''}>${used?'Reroll used':'↻ Reroll selected die'}</button></section>
 <section><label>2　BUILD</label>${btn('wall','▦　Wall +'+Math.min(6-a.wall,n+1),type==='wall')}${btn('forge','⚒　Forge +'+Math.min(5-a.forge,n),type==='forge')}</section>
 <section><label>3　AIM</label>${btn('keep','♜　Enemy keep',target==='keep')}${btn('raid','⚒　Enemy forge',target==='forge')}</section>
 <section><label>4　LAUNCH</label><button id="fire">Fire!　➜<span>${power(preview,dice[1-index])} power${preview.forge?' (+2 included)':''}</span></button></section>`
}
$('.controls').onclick=e=>{
 let id=e.target.closest('button')?.id
 if(busy||!id)return
 if(id==='again')return start()
 if(id==='fire')return launch()
 if(id==='reroll'&&!used){dice[index]=roll();used=true}
 if(id==='d0'||id==='d1')index=+id[1]
 if(id==='wall'||id==='forge')type=id
 if(id==='raid'||id==='keep')target=id==='raid'?'forge':'keep'
 draw()
}
async function launch(){
 busy=true
 let [a,b]=pair
 build(a,type,dice[index])
 build(b,move.type,enemy[move.index])
 draw()
 document.querySelectorAll('main button').forEach(x=>x.disabled=true)
 $('#news').textContent='Ember builds a '+move.type+' and aims at your '+move.target+'!'
 $('#scene').classList.add('flying')
 await new Promise(r=>setTimeout(r,210))
 $('#scene').insertAdjacentHTML('beforeend','<div class="ball"></div><div class="ball enemy"></div>')
 await new Promise(r=>setTimeout(r,750))
 $('#scene').classList.remove('flying')
 let out=hit({...a},b,dice[1-index],target)
 // Preserve the rival's pre-impact forge for simultaneous shots.
 let back=hit({...b,forge:b.forge+out.broken},a,enemy[1-move.index],move.target)
 const report=h=>[h.damage+' keep',h.shield&&h.shield+' blocked',h.broken&&h.broken+' forge'].filter(Boolean).join(', ')
 $('#news').textContent='You hit for '+report(out)+'　•　Ember hit for '+report(back)
 result=outcome(pair,round)
 if(result===null){round++;next()}else draw()
 busy=false
 document.querySelectorAll('header button').forEach(x=>x.disabled=false)
}
$('#reset').onclick=start
start()

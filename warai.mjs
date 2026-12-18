// The computer general. nextAction(state, level) returns one action at a time so the app can show each step.
import * as W from './war.mjs'

export const LEVELS={
 squire:{name:'Squire',aim:10,nerve:0.45,guard:0.5},
 captain:{name:'Captain',aim:5,nerve:0.58,guard:1},
 warlord:{name:'Warlord',aim:2.2,nerve:0.66,guard:1.25},
 // The Warlord's mind with a steadier hand and a fuller treasury: an even fight for the best players.
 overlord:{name:'Overlord',aim:1.5,nerve:0.66,guard:1.25,gold:12}
}

// A general's temper for one war, set by the app: bold ones take riskier fights and leave less at home,
// wary ones wait for better odds and guard their keep harder. The Squire has no temper.
export const TEMPERS={
 horse:{name:'a horse lord',text:'it rides hard with knights and picks risky fights',nerve:-.06,guard:.8,mix:'horse'},
 steady:{name:'steady',text:'fights by the book',nerve:0,guard:1},
 siege:{name:'a siege master',text:'it masses catapults and rams, and guards its keep',nerve:.04,guard:1.1,mix:'siege'}
}
const tempered=(s,p,level)=>{const L=LEVELS[level],T=level==='squire'?null:TEMPERS[s.temper?.[p]];return T?{...L,nerve:L.nerve+T.nerve,guard:L.guard*T.guard,mix:T.mix}:L}

const fresh=(s,p)=>s.units.filter(u=>u.owner===p&&!u.moved)
const hasEnemy=(s,q,r,p)=>W.occupant(s,q,r)===1-p
// Attack strength the enemy could bring to a hex next turn: units within two steps, knights count more.
function threat(s,q,r,p){
 return s.units.filter(u=>u.owner===1-p&&u.type!=='catapult'&&W.dist([u.q,u.r],[q,r])<=UNITS_MOVE[u.type]+1)
  .reduce((n,u)=>n+W.attOf(u),0)
}
const UNITS_MOVE={foot:1,knight:2,catapult:1}
function guardStrength(s,q,r,p){
 return W.unitsAt(s,q,r).filter(u=>u.owner===p).reduce((n,u)=>n+Math.min(5,W.defOf(u)+W.defenseBonus(s,q,r)),0)
}
const capOf=p=>W.CAPITALS[p]

function gauss(seed){
 const a=Math.sin(seed*12.9898)*43758.5453,b=Math.sin(seed*78.233)*24634.6345
 const u=a-Math.floor(a),v=b-Math.floor(b)
 return Math.sqrt(-2*Math.log(1-u*.999))*Math.cos(2*Math.PI*v)
}

export function aimFor(s,from,to,level){
 const tail=W.tailwind(s,from,to),length=W.euclid(from,to)
 // Low arcs drift less in the wind, so the computer prefers them when the wind is strong.
 const angle=Math.abs(tail)>1?32:42
 const power=W.idealPower(angle,length,tail)+gauss(s.shots*7.31+s.round*3.7+from[0]*1.3+to[1]*2.1)*LEVELS[level].aim
 return {angle,power:Math.max(0,Math.min(100,Math.round(power)))}
}

function shotValue(s,u,[q,r]){
 const p=s.player,h=W.hexAt(s,q,r),here=W.unitsAt(s,q,r)
 let v=0
 const near=s.units.filter(x=>x.owner===p&&x.type!=='catapult'&&W.dist([x.q,x.r],[q,r])<=2).length
 if(h.walls>0&&h.owner===1-p)v=(h.town?.capital===1-p?5:3)+near*.6
 else if(here.length&&here[0].owner===1-p){
  v=here.reduce((n,x)=>n+W.UNITS[x.type].cost+(x.vet?1.5:0),0)/here.length+(here.some(x=>x.type==='catapult')?1.5:0)
 }else if(here.length)return -9
 if(v<=0)return 0
 // Do not risk landing on our own troops just short of or past the target.
 const from=[u.q,u.r],d=W.euclid(from,[q,r])
 for(const off of [-.8,.8]){
  const [a,b]=W.landing(from,[q,r],d+off)
  if(W.inBoard(a,b)&&W.occupant(s,a,b)===p)v-=4
 }
 return v
}

function fireValue(s,u,[q,r]){
 const p=s.player,h=W.hexAt(s,q,r),here=W.unitsAt(s,q,r)
 if(s.gold[p]<W.FIRE_COST||W.isWater(h)||!here.length||here[0].owner===p)return 0
 let v=here.reduce((n,x)=>n+W.UNITS[x.type].cost,0)*W.BURN_CHANCE+(h.terrain==='forest'?2:0)-W.FIRE_COST*.6
 const from=[u.q,u.r],d=W.euclid(from,[q,r])
 for(const off of [-.8,.8]){
  const [a,b]=W.landing(from,[q,r],d+off)
  if(W.inBoard(a,b)&&W.occupant(s,a,b)===p)v-=4
 }
 return v
}

function battleValue(s,[q,r],p){
 const h=W.hexAt(s,q,r)
 let v=W.unitsAt(s,q,r).reduce((n,u)=>n+W.UNITS[u.type].cost+(u.vet?1.5:0),0)
 if(h.town)v+=h.town.value*3
 if(h.town?.capital===1-p)v+=100
 return v
}

// Units the keep must keep at home, given what the enemy can bring.
function garrisonNeed(s,p,level){
 const [q,r]=capOf(p)
 return threat(s,q,r,p)*tempered(s,p,level).guard
}

// Marching distance: hexes around lakes, mountains and rivers, ignoring troops. Terrain never changes
// during a war, so each goal's distances are worked out once and kept with the map.
const pathCache=new WeakMap()
function pdist(s,from,goal){
 let byGoal=pathCache.get(s.hexes);if(!byGoal)pathCache.set(s.hexes,byGoal=new Map())
 const gk=W.key(...goal)
 let d=byGoal.get(gk)
 if(!d){
  d=new Map([[gk,0]]);const q=[goal]
  while(q.length){const [a,b]=q.shift(),n=d.get(W.key(a,b))
   for(const [c,e] of W.neighbors(a,b)){const k=W.key(c,e),h=s.hexes[k];if(h&&W.TERRAIN[h.terrain].pass&&!d.has(k)){d.set(k,n+1);q.push([c,e])}}}
  byGoal.set(gk,d)
 }
 return d.get(W.key(...from))??W.dist(from,goal)+20
}
function goalFor(s,u,bold=0){
 const p=s.player,from=[u.q,u.r]
 let best=capOf(1-p),bd=Infinity
 // With a clear edge in troops, the whole army heads for the enemy keep.
 if(bold>=.08&&s.round>=6)return best
 for(const h of Object.values(s.hexes)){
  if(!h.town||h.owner===p)continue
  const d=pdist(s,from,[h.q,h.r])+(hasEnemy(s,h.q,h.r,p)?2:0)+(h.town.capital===1-p?-1:0)
  if(d<bd){bd=d;best=[h.q,h.r]}
 }
 return best
}

// How bold to be this turn. A general that is behind late in the war, or has the bigger army, takes riskier fights.
function boldness(s,p,level){
 if(level==='squire')return 0
 const army=q=>s.units.filter(u=>u.owner===q).reduce((n,u)=>n+W.UNITS[u.type].cost+(u.vet?1:0),0)
 const ratio=army(p)/Math.max(1,army(1-p))
 let b=0
 if(ratio>1.3)b+=.08
 if(ratio>1.7)b+=.08
 const behind=W.income(s,p)<W.income(s,1-p)
 if(behind&&s.round>=W.ROUND_LIMIT-5)b+=.12
 if(behind&&s.round>=W.ROUND_LIMIT-1)b+=.12
 return b
}

export function nextAction(s,level='warlord'){
 if(s.winner!==null)return null
 const p=s.player,L0=tempered(s,p,level),bold=boldness(s,p,level)
 const L={...L0,nerve:L0.nerve-bold}
 const myCap=capOf(p)

 // 1. Catapults fire first, while their targets are still standing.
 let shot=null
 for(const u of fresh(s,p).filter(u=>u.type==='catapult'&&!u.fired)){
  for(const t of W.targets(s,u)){
   const v=shotValue(s,u,t)
   if(v>1&&(!shot||v>shot.v))shot={v,u,t,ammo:'stone'}
   if(level!=='squire'){const f=fireValue(s,u,t);if(f>1&&(!shot||f>shot.v))shot={v:f,u,t,ammo:'fire'}}
  }
 }
 if(shot)return {kind:'fire',id:shot.u.id,to:shot.t,ammo:shot.ammo,...aimFor(s,[shot.u.q,shot.u.r],shot.t,level)}

 // 2. Attacks with good odds, best value first.
 const need=garrisonNeed(s,p,level)
 const stacks={}
 for(const u of fresh(s,p))(stacks[W.key(u.q,u.r)]??=[]).push(u)
 let attack=null
 for(const [k,list] of Object.entries(stacks)){
  const [q,r]=W.parse(k)
  const fighters=list.filter(u=>W.UNITS[u.type].att>0)
  if(!fighters.length)continue
  const atHome=q===myCap[0]&&r===myCap[1]
  const rams=list.filter(u=>u.type==='ram')
  const groups=[fighters,fighters.filter(u=>u.type==='knight'),rams.length?[...fighters,...rams]:[]].filter(g=>g.length)
  for(const g of groups){
   let ids=g.map(u=>u.id)
   if(atHome){
    // Leave enough defenders at the keep.
    const keepers=W.unitsAt(s,q,r).filter(u=>u.owner===p&&!ids.includes(u.id))
    let held=keepers.reduce((n,u)=>n+W.defOf(u)+1,0)
    const sorted=[...g].sort((a,b)=>W.defOf(a)-W.defOf(b))
    while(held<need&&sorted.length){const u=sorted.pop();held+=W.defOf(u)+1;ids=ids.filter(i=>i!==u.id)}
    if(!ids.length)continue
   }
   const reach=W.reachable(s,q,r,ids)
   for(const [tk,info] of Object.entries(reach)){
    const isCap=W.hexAt(s,...W.parse(tk)).town?.capital===1-p
    // An empty enemy keep in reach wins the war on the spot.
    if(isCap&&!info.attack)return {kind:'move',from:[q,r],ids,to:W.parse(tk)}
    if(!info.attack)continue
    const t=W.parse(tk),o=W.odds(s,t[0],t[1],ids,250)
    const bar=isCap?L.nerve-.15:L.nerve
    if(o.win<bar)continue
    const v=battleValue(s,t,p)*o.win-ids.reduce((n,i)=>n+W.UNITS[s.units.find(u=>u.id===i).type].cost,0)*(1-o.win)
    if(!attack||v>attack.v)attack={v,from:[q,r],ids,to:t}
   }
  }
 }
 if(attack)return {kind:'move',...attack}

 // 3. Walk into empty towns, then march toward the nearest prize.
 let march=null
 for(const [k,list] of Object.entries(stacks)){
  const [q,r]=W.parse(k)
  let movable=list
  if(q===myCap[0]&&r===myCap[1]){
   let held=0
   const keep=[]
   for(const u of [...list].sort((a,b)=>W.defOf(b)-W.defOf(a)||(a.type==='foot'?-1:1))){
    if(held<need||(level!=='squire'&&held===0&&threat(s,q,r,p)>0)){keep.push(u.id);held+=W.defOf(u)+1}
   }
   movable=list.filter(u=>!keep.includes(u.id))
  }
  // Don't abandon a town that is under threat with its last defender.
  const h=W.hexAt(s,q,r)
  if(h.town&&level!=='squire'&&threat(s,q,r,p)>0&&W.unitsAt(s,q,r).filter(u=>u.owner===p).length<=movable.length){
   movable=movable.slice(1)
  }
  for(const type of ['knight','foot','ram','catapult']){
   const ids=movable.filter(u=>u.type===type).map(u=>u.id)
   if(!ids.length)continue
   const reach=W.reachable(s,q,r,ids)
   const u=movable.find(u=>u.type===type)
   const goal=goalFor(s,u,bold)
   let best=null
   for(const [tk,info] of Object.entries(reach)){
    if(info.attack)continue
    const t=W.parse(tk),th=W.hexAt(s,...t)
    let score=pdist(s,[q,r],goal)-pdist(s,t,goal)
    if(th.town&&th.owner!==p)score+=6+th.town.value
    const danger=threat(s,t[0],t[1],p)
    if(type==='catapult'){
     // Catapults want to sit three to five hexes from enemy troops or walls, never in the front line.
     const foes=s.units.filter(x=>x.owner===1-p).map(x=>[x.q,x.r]).concat(Object.values(s.hexes).filter(x=>x.owner===1-p&&x.walls).map(x=>[x.q,x.r]))
     const near=Math.min(...foes.map(f=>W.dist(t,f)))
     score=near>=3&&near<=5?3:near<3?-4:score*.5
     if(th.terrain==='hills')score+=1
    }
    if(level!=='squire'&&type!=='catapult'){
     // Mass troops into one stack near the enemy keep, since only a single stack can storm it.
     const ec=capOf(1-p),dc=W.dist(t,ec)
     if(dc<=2){
      const friends=W.unitsAt(s,...t).filter(x=>x.owner===p).length
      score+=1.5+friends*1.2+(dc===1?1:0)
     }
    }
    if(level!=='squire'){
     const mine=W.unitsAt(s,...t).filter(x=>x.owner===p).length+ids.length
     if(danger>mine*(2.2+bold*6))score-=4+danger*.3
     if(TERRAIN_DEF(th)>0)score+=.5
    }
    if(score>0.2&&(!best||score>best.score))best={score,t}
   }
   if(best&&(!march||best.score>march.score))march={score:best.score,from:[q,r],ids,to:best.t}
  }
 }
 if(march)return {kind:'move',from:march.from,ids:march.ids,to:march.to}

 // 4. Spend the treasury. Defend the keep first, then build an army with a siege train.
 const gold=s.gold[p]
 const musters=W.musterPoints(s,p)
 if(gold>=3&&musters.length){
  const front=[...musters].sort((a,b)=>W.dist(a,capOf(1-p))-W.dist(b,capOf(1-p)))[0]
  const capHex=W.hexAt(s,...myCap)
  const defense=guardStrength(s,...myCap,p)
  if(threat(s,...myCap,p)*L.guard>defense&&gold>=3)return {kind:'buy',type:'foot',at:myCap}
  if(level!=='squire'&&capHex.walls<2&&threat(s,...myCap,p)>2&&gold>=W.FORT_COST)return {kind:'fortify',at:myCap}
  // Wall a forward town so new troops start near the front instead of a week's march away.
  if(level!=='squire'&&gold>=W.FORT_COST+3&&W.dist(front,capOf(1-p))>5){
   const spots=Object.values(s.hexes).filter(h=>h.town&&h.owner===p&&h.town.capital==null&&!h.walls&&W.canFortify(s,h.q,h.r)
    &&threat(s,h.q,h.r,p)<=guardStrength(s,h.q,h.r,p)+2)
    .sort((a,b)=>W.dist([a.q,a.r],capOf(1-p))-W.dist([b.q,b.r],capOf(1-p)))
   if(spots.length&&W.dist([spots[0].q,spots[0].r],capOf(1-p))<W.dist(front,capOf(1-p)))return {kind:'fortify',at:[spots[0].q,spots[0].r]}
  }
  const mine=s.units.filter(u=>u.owner===p)
  const cats=mine.filter(u=>u.type==='catapult').length,knights=mine.filter(u=>u.type==='knight').length,rams=mine.filter(u=>u.type==='ram').length,foot=mine.length-cats-knights-rams
  // A ram once the front nears enemy walls, so a storm of the keep or a walled town doesn't face their cover.
  const wallsNear=Object.values(s.hexes).some(h=>h.owner===1-p&&h.walls>0&&W.dist([h.q,h.r],front)<=4)
  let type='foot'
  const siege=L.mix==='siege',horse=L.mix==='horse'
  const catCap=siege?2+Math.floor(s.round/4):horse?2+Math.floor(s.round/8):2+Math.floor(s.round/6)
  if(level!=='squire'&&s.round>=(siege?3:5)&&wallsNear&&rams<1+(s.round>=10||siege?1:0)&&gold>=W.UNITS.ram.cost)type='ram'
  else if(gold>=5&&cats<catCap)type='catapult'
  else if(gold>=5&&knights<=foot*(horse?2:siege?.6:1))type='knight'
  if(W.UNITS[type].cost<=gold)return {kind:'buy',type,at:front}
 }
 return null
}
const TERRAIN_DEF=h=>W.TERRAIN[h.terrain].defense+(h.walls>0?1:0)

export function apply(s,a){
 if(a.kind==='fire')return W.fire(s,a.id,a.to,a.angle,a.power,a.ammo)
 if(a.kind==='move')return W.move(s,a.from[0],a.from[1],a.ids,a.to)
 if(a.kind==='buy')return W.buy(s,a.type,...a.at)
 if(a.kind==='fortify')return W.fortify(s,...a.at)
}

// Play the whole turn for the side to move. Used by simulations; the app steps through nextAction itself.
export function playTurn(s,level){
 for(let i=0;i<200;i++){
  const a=nextAction(s,level)
  if(!a)break
  apply(s,a)
  if(s.winner!==null)return
 }
 W.endTurn(s)
}

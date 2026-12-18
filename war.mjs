// Rival Keeps: Siege War. Pure rules engine, shared by the app, the computer general and the tests.
// Board: a hexagon of radius 5 in axial coordinates (q, r). Blue's capital sits at (-5, 5), Ember's at (5, -5).

export const RADIUS=5
export const ROUND_LIMIT=15
export const UNITS={
 foot:{name:'Footmen',cost:3,move:1,att:1,def:2},
 knight:{name:'Knights',cost:5,move:2,att:3,def:2},
 catapult:{name:'Catapult',cost:5,move:1,att:0,def:1,range:5},
 ram:{name:'Ram',cost:4,move:1,att:0,def:1}
}
export const FORT_COST=4, MAX_WALLS=4
export const TERRAIN={
 plain:{name:'Fields',defense:0,stop:false,pass:true},
 forest:{name:'Forest',defense:1,stop:true,pass:true},
 hills:{name:'Hills',defense:1,stop:true,pass:true},
 mountain:{name:'Mountains',defense:0,stop:true,pass:false},
 lake:{name:'Lake',defense:0,stop:true,pass:false},
 river:{name:'River',defense:0,stop:true,pass:false},
 ford:{name:'Ford',defense:0,stop:true,pass:true}
}
export const isWater=h=>h.terrain==='lake'||h.terrain==='river'
// The Greywater map: a river along the middle of the board, three hexes wide in the hex grid's
// q-r direction so no march can skip it. It is crossed at two fords on each flank and through the
// three towns in the middle (Westwatch, Crown Crossing, Eastwatch), which stand on bridges.
const FORDS=new Set(['-2,-1','-1,-2','2,1','1,2'])
export const onRiver=(q,r)=>Math.abs(q-r)<=1
export const SIDES=['Blue','Ember']
export const DIRS=[[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]]

export const key=(q,r)=>q+','+r
export const parse=k=>k.split(',').map(Number)
export const inBoard=(q,r)=>Math.abs(q)<=RADIUS&&Math.abs(r)<=RADIUS&&Math.abs(q+r)<=RADIUS
export const dist=(a,b)=>(Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])+Math.abs(a[0]+a[1]-b[0]-b[1]))/2
export const neighbors=(q,r)=>DIRS.map(([dq,dr])=>[q+dq,r+dr]).filter(([a,b])=>inBoard(a,b))
// Centre-to-centre distance in hex widths. Adjacent hexes are exactly 1 apart.
export function pixel(q,r){return [q+r/2,r*Math.sqrt(3)/2]}
export function euclid(a,b){const [x1,y1]=pixel(...a),[x2,y2]=pixel(...b);return Math.hypot(x2-x1,y2-y1)}

// Blue's half of the map. Ember's half is the same map turned 180 degrees, so both sides are equal.
const FEATURES={
 forest:[[-4,3],[-2,1],[0,2],[-4,0],[-3,5],[1,3]],
 hills:[[-1,1],[-2,3],[-5,3],[2,1]],
 mountain:[[1,2],[-3,-1],[2,3]],
 lake:[[0,4],[-4,-1],[-1,5]]
}
const TOWNS=[
 // q, r, Blue-side name, Ember-side name, value
 [-3,4,'Ashford','Cinderholt',2],
 [-5,2,'Brindle','Emberfall',2],
 [-1,3,'Corran','Smeltby',2],
 [-3,1,'Dunmere','Ashgate',2],
 [-1,0,'Westwatch','Eastwatch',3]
]
export const CAPITALS=[[-5,5],[5,-5]]

// A fresh map for each war: the same towns and keeps, with forests, hills, mountains and lakes scattered at random
// on Blue's half and mirrored for Ember. Every open hex stays reachable and no town is boxed in.
function wildFeatures(seed){
 let x=(seed^0x9e3779b9)>>>0||1
 const rnd=()=>{x^=x<<13;x>>>=0;x^=x>>>17;x^=x<<5;x>>>=0;return x/4294967296}
 const fixed=new Set([...TOWNS.flatMap(([q,r])=>[key(q,r),key(-q,-r)]),key(0,0),...CAPITALS.flatMap(([q,r])=>[key(q,r),...neighbors(q,r).map(([a,b])=>key(a,b))])])
 const half=[]
 for(let q=-RADIUS;q<=RADIUS;q++)for(let r=-RADIUS;r<=RADIUS;r++)if(inBoard(q,r)&&(r>0||(r===0&&q<0))&&!fixed.has(key(q,r))&&!fixed.has(key(-q,-r)))half.push([q,r])
 for(let attempt=0;attempt<200;attempt++){
  const pool=[...half],pick=()=>pool.splice(Math.floor(rnd()*pool.length),1)[0]
  const f={forest:[],hills:[],mountain:[],lake:[]}
  const counts={forest:5+Math.floor(rnd()*3),hills:3+Math.floor(rnd()*3),mountain:2+Math.floor(rnd()*3),lake:2+Math.floor(rnd()*3)}
  for(const [t,n] of Object.entries(counts))for(let i=0;i<n;i++)f[t].push(pick())
  const blocked=new Set([...f.mountain,...f.lake].flatMap(([q,r])=>[key(q,r),key(-q,-r)]))
  const open=[]
  for(let q=-RADIUS;q<=RADIUS;q++)for(let r=-RADIUS;r<=RADIUS;r++)if(inBoard(q,r)&&!blocked.has(key(q,r)))open.push(key(q,r))
  const seen=new Set([open[0]]),queue=[parse(open[0])]
  while(queue.length){const [q,r]=queue.shift();for(const [a,b] of neighbors(q,r)){const k=key(a,b);if(!blocked.has(k)&&!seen.has(k)){seen.add(k);queue.push([a,b])}}}
  if(seen.size!==open.length)continue
  const towns=[...TOWNS.map(([q,r])=>[q,r]),[0,0]]
  if(towns.some(([q,r])=>neighbors(q,r).filter(([a,b])=>!blocked.has(key(a,b))).length<3))continue
  return f
 }
 return FEATURES
}

export function newGame(seed=Date.now(),emberGold=13,map='classic'){
 const hexes={}
 for(let q=-RADIUS;q<=RADIUS;q++)for(let r=-RADIUS;r<=RADIUS;r++){
  if(inBoard(q,r))hexes[key(q,r)]={q,r,terrain:'plain',town:null,owner:null,walls:0}
 }
 const both=(q,r,f)=>{f(hexes[key(q,r)],0);f(hexes[key(-q,-r)],1)}
 const features=map==='wild'?wildFeatures(seed>>>0):FEATURES
 for(const [terrain,list] of Object.entries(features))for(const [q,r] of list)both(q,r,h=>h.terrain=terrain)
 for(const [q,r,a,b,value] of TOWNS)both(q,r,(h,side)=>{h.terrain='plain';h.town={name:side?b:a,value}})
 hexes['0,0'].town={name:'Crown Crossing',value:4}
 hexes['0,0'].terrain='plain'
 // On the Greywater the Old Frontier's lakes are drained, so the river is the only water.
 if(map==='river')for(const h of Object.values(hexes)){if(h.terrain==='lake')h.terrain='plain';if(onRiver(h.q,h.r)&&!h.town)h.terrain=FORDS.has(key(h.q,h.r))?'ford':'river'}
 CAPITALS.forEach(([q,r],side)=>{
  Object.assign(hexes[key(q,r)],{terrain:'plain',town:{name:SIDES[side]+' Keep',value:6,capital:side},owner:side,walls:3})
 })
 const s={round:1,player:0,gold:[0,emberGold],hexes,units:[],nextId:1,winner:null,log:[],seed:seed>>>0||1,mapSeed:seed>>>0,wind:null,shots:0,stats:newStats(),map}
 for(const side of [0,1]){
  const m=side?-1:1
  const place=(type,q,r)=>addUnit(s,type,side,q*m,r*m,false)
  place('foot',-5,5);place('foot',-5,5);place('knight',-5,5);place('catapult',-5,5)
  place('foot',-3,4);place('foot',-5,2)
  hexes[key(-3*m,4*m)].owner=side
  hexes[key(-5*m,2*m)].owner=side
 }
 startTurn(s)
 return s
}

// Seeded generator kept inside the state, so a saved game replays the same luck.
export function random(s){
 let t=s.seed=(s.seed+0x6D2B79F5)>>>0
 t=Math.imul(t^t>>>15,t|1)
 t^=t+Math.imul(t^t>>>7,t|61)
 return ((t^t>>>14)>>>0)/4294967296
}
const d6=s=>1+Math.floor(random(s)*6)
function gauss(s){return Math.sqrt(-2*Math.log(1-random(s)))*Math.cos(2*Math.PI*random(s))}

export function addUnit(s,type,owner,q,r,spent=true){
 const u={id:s.nextId++,type,owner,q,r,moved:spent,fired:spent}
 s.units.push(u)
 return u
}
export const unitsAt=(s,q,r)=>s.units.filter(u=>u.q===q&&u.r===r)
export const hexAt=(s,q,r)=>s.hexes[key(q,r)]
export function occupant(s,q,r){const u=s.units.find(u=>u.q===q&&u.r===r);return u?u.owner:null}
export function income(s,side){
 return Object.values(s.hexes).reduce((n,h)=>n+(h.owner===side&&h.town?h.town.value:0),0)
}
export function defenseBonus(s,q,r){
 const h=hexAt(s,q,r)
 return TERRAIN[h.terrain].defense+(h.walls>0?1:0)
}
export const rangeOf=(s,u)=>UNITS.catapult.range+(hexAt(s,u.q,u.r).terrain==='hills'?1:0)-(s.weather==='fog'?1:0)

// Weather for each round from the second on, the same for both sides. Half the rounds are clear.
// It comes from the map's seed and the round number, so it never changes the dice.
export const WEATHER={
 calm:{name:'Calm',text:'No wind at all this round.'},
 gale:{name:'Gale',text:'The wind blows much harder this round.'},
 fog:{name:'Fog',text:'Catapults reach one hex less this round.'},
 mud:{name:'Mud',text:'Knights move only 1 hex this round.'},
 harvest:{name:'Harvest',text:'Each side gathers 3 extra gold this round.'}
}
export function weatherFor(s,round){
 if(round<2)return null
 let x=((s.mapSeed??0)^Math.imul(round,0x9E3779B1))>>>0
 x^=x<<13;x>>>=0;x^=x>>>17;x^=x<<5;x>>>=0
 const k=x%10
 return k<5?null:['calm','gale','fog','mud','harvest'][k-5]
}

// One character per hex, in board order: 0 Blue, 1 Ember, - nobody.
export function ownerSnap(s){return Object.values(s.hexes).map(h=>h.owner==null?'-':h.owner).join('')}

function log(s,text){s.log.push({round:s.round,player:s.player,text})}

function startTurn(s){
 const p=s.player
 // Each side's income at the start of every round, for the chart at the end of the war.
 if(p===0)((s.stats??=newStats()).trend??=[])[s.round-1]=[income(s,0),income(s,1)]
 // Who held each hex at the start of every round, for the replay at the end of the war.
 if(p===0)(s.stats.maps??=[])[s.round-1]=ownerSnap(s)
 s.weather=weatherFor(s,s.round)
 s.gold[p]+=income(s,p)+(s.weather==='harvest'?3:0)
 for(const u of s.units)if(u.owner===p){u.moved=false;u.fired=false}
 // Wind blows toward one of twelve compass points, up to two hexes of push on a full shot.
 s.wind={angle:Math.floor(random(s)*12)*Math.PI/6,strength:Math.round(random(s)*20)/10}
 if(s.weather==='calm')s.wind.strength=0
 if(s.weather==='gale')s.wind.strength=Math.round(Math.max(1.5,s.wind.strength*1.6)*10)/10
}

export function endTurn(s){
 if(s.winner!==null)return
 s.player=1-s.player
 if(s.player===0){
  s.round++
  if(s.round>ROUND_LIMIT){
   const a=income(s,0),b=income(s,1)
   ;(s.stats.trend??=[])[ROUND_LIMIT]=[a,b]
   ;(s.stats.maps??=[])[ROUND_LIMIT]=ownerSnap(s)
   s.winner=a===b?-1:a>b?0:1
   log(s,'Round limit reached. '+(s.winner<0?'Equal lands: draw.':SIDES[s.winner]+' holds richer lands and wins.'))
   return
  }
 }
 startTurn(s)
}

// ---------- Buying ----------
export function musterPoints(s,side){
 return Object.values(s.hexes).filter(h=>h.owner===side&&h.town&&(h.town.capital===side||h.walls>0)&&occupant(s,h.q,h.r)!==1-side).map(h=>[h.q,h.r])
}
export function buy(s,type,q,r){
 const p=s.player,cost=UNITS[type]?.cost
 if(s.winner!==null||cost==null||s.gold[p]<cost)throw Error('Cannot afford')
 if(!musterPoints(s,p).some(([a,b])=>a===q&&b===r))throw Error('Units muster at your keep or a walled town')
 s.gold[p]-=cost
 stat(s,'bought',p)
 log(s,SIDES[p]+' musters '+UNITS[type].name+' at '+hexAt(s,q,r).town.name)
 return addUnit(s,type,p,q,r,true)
}
export function canFortify(s,q,r){
 const h=hexAt(s,q,r)
 return s.winner===null&&h.owner===s.player&&!!h.town&&h.walls<MAX_WALLS&&s.gold[s.player]>=FORT_COST&&occupant(s,q,r)!==1-s.player
}
export function fortify(s,q,r){
 if(!canFortify(s,q,r))throw Error('Cannot build walls here')
 const h=hexAt(s,q,r)
 s.gold[s.player]-=FORT_COST
 h.walls=Math.min(MAX_WALLS,h.walls+2)
 log(s,SIDES[s.player]+' raises walls at '+h.town.name+' ('+h.walls+')')
}

// ---------- Movement ----------
// Every selected unit must be fresh. The stack moves at the speed of its slowest member.
export function reachable(s,q,r,ids){
 const p=s.player
 const units=s.units.filter(u=>ids.includes(u.id))
 if(!units.length||units.some(u=>u.owner!==p||u.moved||u.q!==q||u.r!==r))return {}
 const mp=Math.min(...units.map(u=>s.weather==='mud'?1:UNITS[u.type].move))
 // Rams can only go into battle alongside troops that fight.
 const canAttack=units.some(u=>UNITS[u.type].att>0)&&units.every(u=>UNITS[u.type].att>0||u.type==='ram')
 const out={},best={[key(q,r)]:mp},queue=[[q,r,mp]]
 while(queue.length){
  const [a,b,left]=queue.shift()
  for(const [c,d] of neighbors(a,b)){
   const h=hexAt(s,c,d),k=key(c,d)
   if(!TERRAIN[h.terrain].pass)continue
   const who=occupant(s,c,d)
   if(who===1-p){if(canAttack)out[k]={attack:true};continue}
   let rest=left-1
   // Forest, hills and towns you do not hold end the move.
   if(TERRAIN[h.terrain].stop||(h.town&&h.owner!==p))rest=0
   if(!(k in out))out[k]={attack:false}
   if(rest>0&&(best[k]??-1)<rest){best[k]=rest;queue.push([c,d,rest])}
  }
 }
 delete out[key(q,r)]
 return out
}

function newStats(){return {shots:[0,0],hits:[0,0],battles:[0,0],won:[0,0],towns:[0,0],lost:[0,0],bought:[0,0]}}
const stat=(s,k,p,n=1)=>{(s.stats??=newStats())[k][p]+=n}
function capture(s,q,r,p){
 const h=hexAt(s,q,r)
 if(h.owner===p)return
 const prev=h.owner
 h.owner=p
 if(h.town){log(s,SIDES[p]+' takes '+h.town.name);stat(s,'towns',p)}
 if(h.town&&h.town.capital===1-p&&prev!==p){
  s.winner=p
  log(s,SIDES[p]+' captures the enemy keep and wins the war!')
 }
}

const LOSS_ORDER={foot:0,ram:1,catapult:2,knight:3}
// Cheapest troops fall first, and within a kind, veterans last.
export const byLoss=(a,b)=>LOSS_ORDER[a.type]-LOSS_ORDER[b.type]||(a.vet?1:0)-(b.vet?1:0)
// Footmen and knights who win an attack become veterans: +1 on their defence rolls, so they hold the ground they took.
export const VET_KINDS=['foot','knight']
export const attOf=u=>UNITS[u.type].att
export const defOf=u=>UNITS[u.type].def+(u.vet?1:0)

// Both sides roll every round. A die at or under the unit's value is a hit.
// Hits land at the same time, cheapest units first, until one side is gone.
// While a ram is still with the attackers, walls give the defenders no bonus.
export function battle(attackers,defenders,bonus,roll,walls=false){
 attackers=[...attackers].sort(byLoss);defenders=[...defenders].sort(byLoss)
 const rounds=[]
 while(attackers.length&&defenders.length&&rounds.length<50){
  const b=bonus-(walls&&attackers.some(u=>u.type==='ram')?1:0)
  const aRolls=attackers.map(u=>roll()),dRolls=defenders.map(u=>roll())
  const aNeed=attackers.map(attOf),dNeed=defenders.map(u=>Math.min(5,defOf(u)+b))
  const aHits=aRolls.filter((d,i)=>d<=aNeed[i]).length
  const dHits=dRolls.filter((d,i)=>d<=dNeed[i]).length
  rounds.push({aRolls,dRolls,aHits,dHits,bonus:b,aNeed,dNeed})
  defenders=defenders.slice(aHits)
  attackers=attackers.slice(dHits)
 }
 return {attackers,defenders,rounds,won:attackers.length>0&&!defenders.length}
}

// Odds by simulation on a throwaway generator, so previews never touch the game's dice.
export function odds(s,q,r,ids,trials=400){
 const att=s.units.filter(u=>ids.includes(u.id)),def=unitsAt(s,q,r),bonus=defenseBonus(s,q,r)
 let seed=(q*73856093^r*19349663^ids.length*83492791)>>>0||7,wins=0,left=0
 const roll=()=>{seed=Math.imul(1664525,seed)+1013904223>>>0;return 1+Math.floor(seed/4294967296*6)}
 const walls=hexAt(s,q,r).walls>0
 for(let i=0;i<trials;i++){const b=battle(att,def,bonus,roll,walls);wins+=b.won;left+=b.attackers.length}
 return {win:wins/trials,survivors:left/trials}
}

export function move(s,q,r,ids,to){
 if(s.winner!==null)throw Error('Game over')
 const [tq,tr]=to
 const target=reachable(s,q,r,ids)[key(tq,tr)]
 if(!target)throw Error('Cannot move there')
 const p=s.player,movers=s.units.filter(u=>ids.includes(u.id))
 for(const u of movers)u.moved=true
 if(!target.attack){
  for(const u of movers){u.q=tq;u.r=tr}
  capture(s,tq,tr,p)
  return {moved:true}
 }
 const defenders=unitsAt(s,tq,tr),h=hexAt(s,tq,tr)
 const result=battle(movers,defenders,defenseBonus(s,tq,tr),()=>d6(s),h.walls>0)
 const dead=new Set([...movers,...defenders].map(u=>u.id))
 for(const u of [...result.attackers,...result.defenders])dead.delete(u.id)
 for(const u of [...movers,...defenders])if(dead.has(u.id))stat(s,'lost',u.owner)
 s.units=s.units.filter(u=>!dead.has(u.id))
 stat(s,'battles',p);if(result.won)stat(s,'won',p)
 const place=h.town?h.town.name:TERRAIN[h.terrain].name.toLowerCase()
 const proven=(result.won?result.attackers:[]).filter(u=>VET_KINDS.includes(u.type)&&!u.vet)
 for(const u of proven)u.vet=true
 if(proven.length)((s.stats??=newStats()).vets??=[0,0])[p]+=proven.length
 if(result.won){
  for(const u of result.attackers){u.q=tq;u.r=tr}
  log(s,SIDES[p]+' wins the battle at '+place+' with '+result.attackers.length+' left'+(proven.length?'; '+proven.length+' become veterans':''))
  capture(s,tq,tr,p)
 }else log(s,SIDES[1-p]+' holds '+place+'. '+SIDES[p]+' loses '+movers.length+(result.defenders.length?'':', and the defenders fell too'))
 return {battle:result,won:result.won}
}

// ---------- Catapults ----------
// A full shot at 45 degrees with no wind carries 7 hexes. Higher arcs fly longer and drift more.
export const MAX_THROW=7
export function tailwind(s,from,to){
 const [x1,y1]=pixel(...from),[x2,y2]=pixel(...to)
 const a=Math.atan2(y2-y1,x2-x1)
 return s.wind.strength*Math.cos(s.wind.angle-a)
}
export function carry(angle,power,tail){
 const rad=angle*Math.PI/180,p=power/100
 return MAX_THROW*p*p*Math.sin(2*rad)+tail*0.6*p*Math.sin(rad)
}
// Where the other side could strike next turn if it chose to: hexes of yours its troops could attack
// or towns of yours they could walk into, and hexes its catapults could reach with a stone.
export function danger(s,side){
 const foe=1-side,c={...s,player:foe,weather:null,units:s.units.map(u=>({...u,moved:false,fired:false}))}
 const march=new Set(),shots=new Set()
 const mine=(q,r)=>occupant(c,q,r)===side||(hexAt(c,q,r).town&&hexAt(c,q,r).owner===side)
 const stacks={}
 for(const u of c.units)if(u.owner===foe)(stacks[key(u.q,u.r)]??=[]).push(u)
 for(const here of Object.values(stacks)){
  const {q,r}=here[0]
  const fighters=here.filter(u=>UNITS[u.type].att>0),fast=fighters.filter(u=>UNITS[u.type].move>1)
  for(const group of [fighters,fast])if(group.length)for(const [k,info] of Object.entries(reachable(c,q,r,group.map(u=>u.id)))){
   const [a,b]=parse(k);if(info.attack||mine(a,b))march.add(k)
  }
  for(const u of here)if(u.type==='catapult')for(const [a,b] of targets(c,u))if(occupant(c,a,b)===side||(hexAt(c,a,b).owner===side&&hexAt(c,a,b).walls))shots.add(key(a,b))
 }
 return {march:[...march],shots:[...shots]}
}

export function targets(s,u){
 if(u.type!=='catapult'||u.owner!==s.player||u.moved||u.fired||s.winner!==null)return []
 const range=rangeOf(s,u)
 return Object.values(s.hexes).filter(h=>{const d=dist([u.q,u.r],[h.q,h.r]);return d>=2&&d<=range}).map(h=>[h.q,h.r])
}
function roundHex(x,y,z){
 let q=Math.round(x),r=Math.round(y),t=Math.round(z)
 const dq=Math.abs(q-x),dr=Math.abs(r-y),dt=Math.abs(t-z)
 if(dq>dr&&dq>dt)q=-r-t;else if(dr>dt)r=-q-t
 return [q,r]
}
// Where a throw of a given length lands on the line from the catapult through the target.
export function landing(from,to,length){
 const t=length/euclid(from,to)
 const q=from[0]+(to[0]-from[0])*t,r=from[1]+(to[1]-from[1])*t
 return roundHex(q,r,-q-r)
}
// Fire pots cost gold. They leave walls standing but can burn every unit on the hex, and they burn forests to fields.
export const FIRE_COST=3, BURN_CHANCE=0.25
export function fire(s,id,to,angle,power,ammo='stone'){
 const u=s.units.find(u=>u.id===id)
 if(!u||!targets(s,u).some(([a,b])=>a===to[0]&&b===to[1]))throw Error('Cannot fire there')
 if(ammo==='fire'){
  if(s.gold[s.player]<FIRE_COST)throw Error('Fire pots cost '+FIRE_COST+' gold')
  s.gold[s.player]-=FIRE_COST
 }
 angle=Math.max(15,Math.min(75,+angle));power=Math.max(0,Math.min(100,+power))
 const from=[u.q,u.r]
 const length=Math.max(0,carry(angle,power,tailwind(s,from,to))+gauss(s)*0.12)
 const [lq,lr]=landing(from,to,length)
 u.fired=u.moved=true
 s.shots++
 stat(s,'shots',s.player)
 const shot={from,to,angle,power,length,land:[lq,lr],effect:'miss',ammo}
 if(!inBoard(lq,lr)){shot.effect='off';log(s,SIDES[s.player]+' catapult overshoots the map');return shot}
 const h=hexAt(s,lq,lr),here=unitsAt(s,lq,lr)
 const place=h.town?h.town.name:TERRAIN[h.terrain].name.toLowerCase()
 if(ammo==='fire'){
  if(isWater(h)){log(s,SIDES[s.player]+' fire pot sinks in the '+place)}
  else{
   const burned=here.filter(()=>random(s)<BURN_CHANCE)
   s.units=s.units.filter(x=>!burned.includes(x))
   shot.victims=burned.map(x=>({type:x.type,owner:x.owner}))
   for(const x of burned)stat(s,'lost',x.owner)
   const forest=h.terrain==='forest'
   if(forest)h.terrain='plain'
   shot.effect=burned.length?'burn':forest?'scorch':'miss'
   if(burned.length)shot.victim=shot.victims[0]
   log(s,SIDES[s.player]+' fire pot '+(burned.length?'burns '+burned.length+' of '+here.length+' units at '+place:here.length?'lands among the troops at '+place+' but nobody burns':'lands on empty '+place)+(forest?', and the forest burns to fields':''))
  }
  shot.hit=lq===to[0]&&lr===to[1]
  if(shot.hit&&shot.effect!=='miss')stat(s,'hits',s.player)
  return shot
 }
 if(h.walls>0){
  h.walls--
  shot.effect='walls'
  log(s,SIDES[s.player]+' catapult cracks the walls of '+place+' ('+h.walls+' left)')
 }else if(here.length){
  const victim=here[Math.floor(random(s)*here.length)]
  s.units=s.units.filter(x=>x!==victim)
  shot.effect='kill';shot.victim={type:victim.type,owner:victim.owner}
  log(s,SIDES[s.player]+' catapult crushes '+(victim.owner===s.player?'its own ':'')+UNITS[victim.type].name.toLowerCase()+' at '+place)
 }else log(s,SIDES[s.player]+' catapult hits empty '+place)
 shot.hit=lq===to[0]&&lr===to[1]
 if(shot.hit&&shot.effect!=='miss')stat(s,'hits',s.player)
 if(shot.victim)stat(s,'lost',shot.victim.owner)
 return shot
}
// The angle-and-power pair that lands exactly on a target. Used by the computer and the tests.
export function idealPower(angle,length,tail){
 let lo=0,hi=100
 for(let i=0;i<40;i++){const mid=(lo+hi)/2;if(carry(angle,mid,tail)<length)lo=mid;else hi=mid}
 return (lo+hi)/2
}
export function clone(s){return JSON.parse(JSON.stringify(s))}

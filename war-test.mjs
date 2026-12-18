import assert from 'node:assert/strict'
import * as W from './war.mjs'

let s=W.newGame(42)
const hexes=Object.values(s.hexes)
assert.equal(hexes.length,91)
// The map is the same for both sides when turned 180 degrees.
for(const h of hexes){
 const m=s.hexes[W.key(-h.q,-h.r)]
 assert.equal(h.terrain,m.terrain,'terrain mirror '+h.q+','+h.r)
 assert.equal(!!h.town,!!m.town)
}
// Every passable hex can be walked to from Blue's keep.
const seen=new Set(['-5,5']),queue=[[-5,5]]
while(queue.length){const [q,r]=queue.shift();for(const [a,b] of W.neighbors(q,r)){const k=W.key(a,b);if(!seen.has(k)&&W.TERRAIN[s.hexes[k].terrain].pass){seen.add(k);queue.push([a,b])}}}
assert.equal(seen.size,hexes.filter(h=>W.TERRAIN[h.terrain].pass).length)
assert.equal(W.income(s,0),10)
assert.equal(s.gold[0],10)
assert.equal(s.gold[1],13)

// Buying only at the keep or walled towns.
const unit=W.buy(s,'foot',-5,5)
assert.ok(unit.moved)
assert.throws(()=>W.buy(s,'foot',-3,4))
W.fortify(s,-3,4)
assert.equal(s.hexes['-3,4'].walls,2)
assert.equal(s.gold[0],3)
assert.throws(()=>W.buy(s,'knight',-3,4))
W.buy(s,'foot',-3,4)
assert.equal(s.gold[0],0)

// Movement: knights go two hexes through home fields, footmen one, entering new land stops a stack.
const keep=W.unitsAt(s,-5,5).filter(u=>!u.moved)
const knight=keep.find(u=>u.type==='knight'),foot=keep.find(u=>u.type==='foot')
const kr=W.reachable(s,-5,5,[knight.id])
assert.ok(kr['-4,4']&&kr['-3,3']&&!kr['-2,2'])
assert.ok(!W.reachable(s,-5,5,[knight.id,foot.id])['-3,3'])
assert.deepEqual(W.reachable(s,-5,5,[unit.id]),{})

// Battles: odds are a probability and the battle leaves one side standing.
const roll=(()=>{let i=0;const seq=[1,6,6,1,2,3];return()=>seq[i++%seq.length]})()
const b=W.battle([{type:'knight'},{type:'foot'}],[{type:'foot'}],0,roll)
assert.ok(b.won||!b.attackers.length)

// Catapults: the ideal throw lands on target in still air.
s=W.newGame(7)
s.wind={angle:0,strength:0}
const cat=s.units.find(u=>u.type==='catapult'&&u.owner===0)
cat.q=-1;cat.r=3
const tgt=[2,0]
assert.ok(W.targets(s,cat).some(([a,b])=>a===2&&b===0))
const p=W.idealPower(45,W.euclid([-1,3],tgt),0)
assert.deepEqual(W.landing([-1,3],tgt,W.carry(45,p,0)),tgt)
// A short throw drops on the line before the target.
assert.deepEqual(W.landing([0,0],[4,0],2.1),[2,0])
// Tailwind carries further, headwind shorter, and high arcs drift more.
assert.ok(W.carry(45,70,1)>W.carry(45,70,0))
assert.ok(W.carry(45,70,-1)<W.carry(45,70,0))
assert.ok(W.carry(70,70,1)-W.carry(70,70,0)>W.carry(30,70,1)-W.carry(30,70,0))
// A hit on a walled hex removes a wall before any unit.
s.hexes['2,0'].walls=1
W.addUnit(s,'foot',1,2,0,false)
const shot=W.fire(s,cat.id,tgt,45,p)
if(shot.land[0]===2&&shot.land[1]===0){assert.equal(shot.effect,'walls');assert.equal(s.hexes['2,0'].walls,0)}
assert.throws(()=>W.fire(s,cat.id,tgt,45,p),/Cannot fire/)

// Capturing the keep wins.
s=W.newGame(3)
for(const u of [...s.units])if(u.owner===1&&u.q===5&&u.r===-5)s.units.splice(s.units.indexOf(u),1)
const k=s.units.find(u=>u.type==='knight'&&u.owner===0)
k.q=4;k.r=-4;s.hexes['4,-4'].owner=0
W.move(s,4,-4,[k.id],[5,-5])
assert.equal(s.winner,0)

// The round limit ends the game on income.
s=W.newGame(5)
for(let i=0;i<2*W.ROUND_LIMIT;i++)W.endTurn(s)
assert.equal(s.winner,-1)
console.log('War rules passed')

// War statistics add up.
{
 const t=W.newGame(77)
 W.buy(t,'foot',-5,5)
 assert.equal(t.stats.bought[0],1)
 assert.equal(t.stats.shots[0],0)
 console.log('Stats passed')
}

// Wild maps: mirrored, fully connected, and different from war to war.
{
 const sigs=new Set()
 for(let seed=1;seed<=40;seed++){
  const t=W.newGame(seed,5,'wild'),hs=Object.values(t.hexes)
  for(const h of hs)assert.equal(h.terrain,t.hexes[W.key(-h.q,-h.r)].terrain)
  const open=hs.filter(h=>W.TERRAIN[h.terrain].pass),seen=new Set([W.key(open[0].q,open[0].r)]),queue=[[open[0].q,open[0].r]]
  while(queue.length){const [q,r]=queue.shift();for(const [a,b] of W.neighbors(q,r)){const k=W.key(a,b);if(!seen.has(k)&&W.TERRAIN[t.hexes[k].terrain].pass){seen.add(k);queue.push([a,b])}}}
  assert.equal(seen.size,open.length)
  for(const c of W.CAPITALS)assert.equal(t.hexes[W.key(...c)].terrain,'plain')
  sigs.add(hs.map(h=>h.terrain[0]).join(''))
 }
 assert.ok(sigs.size>35)
 console.log('Wild maps passed')
}

// Fire pots: cost gold, leave walls, burn forests to fields.
{
 const t=W.newGame(5)
 const cat=t.units.find(u=>u.owner===0&&u.type==='catapult')
 t.hexes['-3,3'].terrain='forest'
 W.addUnit(t,'foot',1,-3,3,false);W.addUnit(t,'foot',1,-3,3,false);W.addUnit(t,'foot',1,-3,3,false)
 const g=t.gold[0],a=45,len=W.euclid([cat.q,cat.r],[-3,3])
 const shot=W.fire(t,cat.id,[-3,3],a,W.idealPower(a,len,W.tailwind(t,[cat.q,cat.r],[-3,3])),'fire')
 assert.equal(t.gold[0],g-W.FIRE_COST)
 if(shot.land[0]===-3&&shot.land[1]===3)assert.equal(t.hexes['-3,3'].terrain,'plain')
 const poor=W.newGame(6);poor.gold[0]=1
 const c2=poor.units.find(u=>u.owner===0&&u.type==='catapult')
 assert.throws(()=>W.fire(poor,c2.id,[-3,3],45,50,'fire'))
 console.log('Fire pots passed')
}

// Both campaigns: every chapter builds a sound war, boons apply, and the computer can finish each one.
{
 const {CAMPAIGNS,BOONS,chapterGame,boonChoices}=await import('./campaign.mjs')
 const {playTurn}=await import('./warai.mjs')
 const all=Object.keys(BOONS)
 for(const id in CAMPAIGNS){const CHAPTERS=CAMPAIGNS[id].chapters
 for(let i=0;i<CHAPTERS.length;i++){
  const plain=chapterGame(70+i,i,[],id),boosted=chapterGame(70+i,i,all,id)
  assert.equal(plain.chapter,i)
  assert.equal(plain.map,CHAPTERS[i].map)
  assert.equal(boosted.gold[0],plain.gold[0]+4)
  const mine=g=>g.units.filter(u=>u.owner===0)
  assert.equal(mine(boosted).length,mine(plain).length+4)
  assert.equal(W.hexAt(boosted,-3,4).walls,2)
  for(const u of plain.units)assert.ok(!['mountain','lake'].includes(W.hexAt(plain,u.q,u.r).terrain),'unit on open ground')
  assert.ok(plain.units.filter(u=>u.owner===0).every(u=>!u.moved),'Blue can act on turn one')
  const ch=boonChoices(i,['knights'])
  assert.equal(ch.length,3);assert.equal(new Set(ch).size,3)
  assert.equal(plain.temper?.[1],CHAPTERS[i].temper)
  const g=chapterGame(90+i,i,['knights'],id)
  while(g.winner===null)playTurn(g,g.player?CHAPTERS[i].foe:'captain')
 }}
 assert.equal(CAMPAIGNS.march.chapters.length,5)
 assert.equal(W.hexAt(chapterGame(1,3,[],'march'),0,0).owner,1)
 const c4=chapterGame(1,3);assert.equal(W.hexAt(c4,0,0).owner,1)
 console.log('Campaign passed')
}

// Rams: they join attacks but can't attack alone, and cancel walls while they stand.
{
 const s=W.newGame(11)
 W.hexAt(s,0,0).walls=2;W.hexAt(s,0,0).owner=1;s.units.push({id:500,type:'foot',owner:1,q:0,r:0,moved:true,fired:true})
 const ram=W.addUnit(s,'ram',0,-1,1,false),foot=W.addUnit(s,'foot',0,-1,1,false)
 assert.ok(!W.reachable(s,-1,1,[ram.id])['0,0'],'a ram alone cannot attack')
 assert.ok(W.reachable(s,-1,1,[ram.id,foot.id])['0,0'].attack,'a ram can join an attack')
 const def=[{type:'foot'}],six=()=>2
 const withRam=W.battle([{type:'foot'},{type:'ram'}],def,1,six,true),without=W.battle([{type:'foot'}],def,1,six,true)
 assert.equal(withRam.rounds[0].bonus,0);assert.equal(without.rounds[0].bonus,1)
 assert.ok(W.odds(s,0,0,[ram.id,foot.id]).win>W.odds(s,0,0,[foot.id]).win)
 console.log('Rams passed')
}

// The Greywater: the river cuts the board in two except at its fords and bridge towns.
{
 const s=W.newGame(5,13,'river')
 const reach=ok=>{const seen=new Set(['-5,5']),q=[[-5,5]];while(q.length){const [a,b]=q.shift();for(const [c,d] of W.neighbors(a,b)){const k=c+','+d,h=s.hexes[k];if(h&&ok(h)&&!seen.has(k)){seen.add(k);q.push([c,d])}}};return seen}
 const pass=h=>W.TERRAIN[h.terrain].pass
 assert.equal(reach(pass).size,Object.values(s.hexes).filter(pass).length,'every land hex can be reached')
 assert.ok(!reach(h=>pass(h)&&!W.onRiver(h.q,h.r)).has('5,-5'),'without the crossings the river cuts the board')
 assert.equal(Object.values(s.hexes).filter(h=>h.terrain==='ford').length,4)
 for(const h of Object.values(s.hexes))assert.equal(h.terrain,s.hexes[(-h.q)+','+(-h.r)].terrain,'mirrored')
 console.log('Greywater passed')
}

// Veterans: footmen and knights who win an attack get +1 on defence rolls, and fall after fresh troops of their kind.
{
 const three=()=>3
 assert.equal(W.battle([{type:'knight'}],[{type:'foot',vet:true}],0,three).rounds[0].dHits,1,'a veteran footman defends on 3')
 assert.equal(W.battle([{type:'knight'}],[{type:'foot'}],0,three).rounds[0].dHits,0,'a fresh footman misses on 3')
 assert.equal(W.attOf({type:'knight',vet:true}),3);assert.equal(W.defOf({type:'foot',vet:true}),3)
 assert.deepEqual([{type:'foot',vet:true,i:1},{type:'foot',i:2}].sort(W.byLoss).map(u=>u.i),[2,1])
 let won=0,held=0
 for(let g=0;g<40;g++){
  const s=W.newGame(4000+g)
  const k=W.addUnit(s,'knight',0,-1,1,false),k2=W.addUnit(s,'knight',0,-1,1,false)
  s.units.push({id:900,type:'foot',owner:1,q:0,r:0,moved:true,fired:true})
  const r=W.move(s,-1,1,[k.id,k2.id],[0,0])
  if(r.won){won++;assert.ok(r.battle.attackers.every(u=>u.vet),'winners become veterans')}
  else{held++;assert.ok(r.battle.defenders.every(u=>!u.vet),'holding does not make veterans')}
  assert.ok(r.battle.rounds.every(x=>x.aNeed.length===x.aRolls.length&&x.dNeed.length===x.dRolls.length))
 }
 assert.ok(won>0)
 console.log('Veterans passed')
}

// Weather: the same for both sides each round, never on round 1, and never touching the dice.
{
 const s=W.newGame(5)
 assert.equal(W.weatherFor(s,1),null)
 const seen=new Set();for(let g=0;g<60;g++)for(let r=2;r<=15;r++)seen.add(W.weatherFor(W.newGame(g),r))
 for(const w of [null,...Object.keys(W.WEATHER)])assert.ok(seen.has(w),'weather '+w+' happens')
 const knight=s.units.find(u=>u.owner===0&&u.type==='knight')
 const far=W.reachable(s,knight.q,knight.r,[knight.id])
 s.weather='mud';const near=W.reachable(s,knight.q,knight.r,[knight.id])
 assert.ok(Object.keys(near).length<Object.keys(far).length,'mud slows knights')
 const cat=s.units.find(u=>u.owner===0&&u.type==='catapult')
 s.weather=null;const r0=W.rangeOf(s,cat);s.weather='fog';assert.equal(W.rangeOf(s,cat),r0-1)
 // Find a seed whose round 2 is calm and one with a harvest, and check them through real turns.
 const find=w=>{for(let g=0;g<500;g++){const x=W.newGame(g);if(W.weatherFor(x,2)===w)return x}}
 const calm=find('calm');W.endTurn(calm);W.endTurn(calm);assert.equal(calm.weather,'calm');assert.equal(calm.wind.strength,0)
 const h=find('harvest'),before=h.gold[0];W.endTurn(h);W.endTurn(h)
 assert.equal(h.gold[0],before+W.income(h,0)+3)
 console.log('Weather passed')
}

// Danger: what Ember could strike next turn, seen from Blue's side.
{
 const s=W.newGame(3)
 const d0=W.danger(s,0);assert.equal(d0.march.length,0,'nothing threatens Blue at the start')
 s.units.push({id:900,type:'knight',owner:1,q:-4,r:4,moved:true,fired:true})
 const d=W.danger(s,0);assert.ok(d.march.includes('-5,5'),'a knight beside the keep threatens it')
 assert.ok(d.march.every(k=>{const [q,r]=W.parse(k);return W.occupant(s,q,r)===0||W.hexAt(s,q,r).owner===0}),'only Blue hexes')
 s.units.push({id:901,type:'catapult',owner:1,q:-2,r:3,moved:true,fired:true})
 assert.ok(W.danger(s,0).shots.includes('-5,5'),'a catapult in range can hit the keep')
 assert.equal(s.player,0);assert.ok(s.units.find(u=>u.id===900).moved,'state untouched')
 console.log('Danger passed')
}

// Tempers change what a general musters, and a war with one still plays to the end.
{
 const {TEMPERS,playTurn}=await import('./warai.mjs')
 assert.deepEqual(Object.keys(TEMPERS).sort(),['horse','siege','steady'])
 const count=t=>{let c={Catapult:0,Knights:0};for(let g=0;g<6;g++){const s=W.newGame(800+g,5);s.temper=[null,t];while(s.winner===null)playTurn(s,'captain')
  for(const l of s.log)if(l.player===1){const m=l.text.match(/musters (\w+)/);if(m&&m[1] in c)c[m[1]]++}}return c}
 const h=count('horse'),g=count('siege')
 assert.ok(h.Knights>g.Knights&&g.Catapult>h.Catapult,'horse lords buy knights, siege masters catapults')
 console.log('Tempers passed')
}

// Every general, temper and map, played to the end: no negative gold, no troops on lakes or mountains,
// no hex shared by both sides, walls within limits.
{
 const {nextAction,apply,TEMPERS}=await import('./warai.mjs')
 const lv=['squire','captain','warlord','overlord'],tk=[null,...Object.keys(TEMPERS)]
 for(let g=0;g<24;g++){
  const s=W.newGame(90000+g,5+(g%9),g%2?'wild':'classic');s.temper=[tk[g%4],tk[(g>>2)%4]]
  let steps=0
  while(s.winner===null){
   assert.ok(steps++<3000,'war ends')
   const a=nextAction(s,lv[(g+s.player)%4]);if(!a){W.endTurn(s);continue}
   apply(s,a)
   assert.ok(s.gold.every(x=>x>=0))
   const by={};for(const u of s.units){assert.ok(W.TERRAIN[W.hexAt(s,u.q,u.r).terrain].pass);(by[u.q+','+u.r]??=new Set()).add(u.owner)}
   assert.ok(Object.values(by).every(o=>o.size===1),'no shared hex')
   assert.ok(Object.values(s.hexes).every(h=>h.walls>=0&&h.walls<=W.MAX_WALLS))
  }
  // A snapshot of who held each hex, one for every round started.
  const n=Object.keys(s.hexes).length
  assert.ok(s.stats.maps.filter(Boolean).every(m=>m.length===n&&/^[01-]+$/.test(m)),'replay snapshots')
  assert.equal(s.stats.maps.filter(Boolean).length,Math.min(s.round,W.ROUND_LIMIT+1),'one snapshot a round')
 }
 console.log('Whole wars passed')
}

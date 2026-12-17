import {army,volley,opponent,outcome} from './rules.mjs'
import assert from 'node:assert/strict'
const order=(card,target='keep')=>({dice:[3,5],index:0,type:'forge',card,target})
let pair=[army(),army()]
pair[1].wall=4
const hits=volley(pair,[order('vault','forge'),order('salvo','forge')])
assert.deepEqual(hits.map(h=>h.damage),[5,8])
assert.equal(pair[1].wall,4)
assert.throws(()=>volley(pair,[order('vault'),order()]))
volley(pair,[order('mend'),order()])
assert.equal(pair[0].hp,13)
assert.equal(outcome([army(),army()],10),0)
assert.equal(outcome([{hp:0},army()],1),-1)

const wall={...order(),type:'wall'}
pair=[army(),{...army(),forge:2}]
const blocks=volley(pair,[wall,wall])
assert.deepEqual(blocks.map(h=>h.shield),[3,4])
pair=[{...army(),hp:18},{...army(),hp:21}]
const rallyHits=volley(pair,[order('mend'),order()])
assert.deepEqual(rallyHits.map(h=>h.damage),[8,7])
pair=[{...army(),hp:2},{...army(),hp:3}]
volley(pair,[order(),order()])
assert.equal(outcome(pair,4),-1)
assert.equal(outcome(pair.reverse(),4),1)
assert.equal(opponent(army(),army(),[2,5],1,true).target,'forge')
assert.equal(opponent(army(),army(),[2,5],1,false).target,'keep')

// A rejected second order must leave both armies untouched.
pair=[army(),{...army(),spent:['salvo']}]
const snapshot=structuredClone(pair)
for(const bad of [order('salvo'),order('mend'),{...order(),dice:[0,7]},
 {...order(),index:2},{...order(),type:'keep'},order(null,'wall')]){
 assert.throws(()=>volley(pair,[order('salvo'),bad]))
 assert.deepEqual(pair,snapshot)
}
const capped={...army(),forge:1,wall:6,hp:14}
assert.equal(opponent(capped,army(),[6,1],4,true).type,'forge')

// Swap the sides across dice, defenses and tactics. Health lost plus
// remaining defenses and overkill must account for the entire volley.
for(let x=1;x<=6;x++)for(let y=1;y<=6;y++){
 for(const card of [null,'mend','vault','salvo']){
  const initial=[{...army(),hp:x,wall:y},{...army(),hp:y,forge:x%6}]
  const orders=[{...order(card,'forge'),dice:[x,y]},{...wall,dice:[y,x]}]
  const forward=structuredClone(initial),reverse=structuredClone(initial).reverse()
  const reports=volley(forward,orders)
  assert.deepEqual(volley(reverse,[...orders].reverse()).reverse(),reports)
  assert.deepEqual(reverse.reverse(),forward)
  for(const [i,h] of reports.entries()){
   const power=i?x+(x%6?2:0):y+2+(card==='salvo'?3:0)
   assert.equal(h.damage+h.broken+h.shield,power+h.boost)
   const defender=forward[1-i]
   const healed=i&&card==='mend'?4:0
   assert.equal(defender.hp-defender.excess,initial[1-i].hp+healed-h.damage)
   assert.ok(defender.wall<=6&&defender.forge<=5&&defender.hp>=0)
  }
 }
}
console.log('Rules passed')

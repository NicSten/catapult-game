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
console.log('Rules passed')

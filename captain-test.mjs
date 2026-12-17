import assert from 'node:assert/strict'
import {army,opponent,volley,outcome} from './rules.mjs'
import {captain} from './captain.mjs'
let seed=Number(process.argv[2]||53)
const die=()=>1+Math.floor((seed=Math.imul(1664525,seed)+1013904223>>>0)*6/2**32)
function rollPair(){
 const d=[die(),die()].sort((a,b)=>a-b)
 if(d[0]<3)d[0]=die()
 return d
}
let wins=0,draws=0
for(let i=0;i<1000;i++){
 const pair=[army(),army()],history=[]
 for(let r=1;r<=10;r++){
  const snapshot=JSON.stringify(pair)
  const dice=rollPair()
  const move=captain(...pair,dice,r,history)
  assert.equal(JSON.stringify(pair),snapshot)
  assert.deepEqual(move.dice,dice)
  const rival=opponent(pair[1],pair[0],rollPair(),r,true)
  volley(pair,[move,rival])
  history.push({type:rival.type,target:rival.target})
  const end=outcome(pair,r)
  if(end!==null){
   wins+=end===1
   draws+=end===0
   break
  }
 }
}
console.log('Captain vs Veteran',{wins,draws,losses:1000-wins-draws})

// Same board and roll, different public play histories.
const predict=(type,target)=>captain({...army(),hp:17},{...army(),hp:16},
 [1,5],4,Array(3).fill({type,target}))
assert.equal(predict('wall','keep').target,'keep')
assert.equal(predict('forge','forge').target,'forge')

// A projected defeat should still use the stronger shot and avoid a full wall.
const last=captain({...army(),hp:14,forge:1,wall:6},army(),[6,1],10)
assert.equal(last.index,1)
assert.equal(last.type,'forge')

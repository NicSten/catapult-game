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

let seed=47
const die=()=>1+Math.floor((seed=Math.imul(1664525,seed)+1013904223>>>0)*6/2**32)
for(let strategy of ['default','raid','adaptive']){
 let wins=0,rounds=0,draws=0
 for(let i=0;i<5000;i++){
  let pair=[army(),army()]
  for(let r=1;;r++){
   let orders=pair.map((a,j)=>{
    const dice=[die(),die()].sort((x,y)=>x-y)
    if((!j||strategy==='adaptive')&&dice[0]<3)dice[0]=die()
    const p=opponent(a,pair[1-j],dice,r)
    if(!j && strategy!=='adaptive'){
     p.index=+(dice[0]>dice[1])
     p.type=a.forge?'wall':'forge'
     p.target=strategy==='raid'?'forge':'keep'
     if(strategy==='default')p.card=null
    }
    return p
   })
   volley(pair,orders)
   let result=outcome(pair,r)
   if(result!==null){wins+=(result+1)/2;rounds+=r;draws+=result===0;break}
  }
 }
 console.log(strategy,{score:wins/50,rounds:rounds/5000,draws:draws/50})
}

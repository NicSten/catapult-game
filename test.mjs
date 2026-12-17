import {army,build,hit,outcome,plan} from './rules.mjs'
import assert from 'node:assert/strict'
let a=army(),b=army()
build(a,'forge',2);build(b,'wall',4);build(b,'forge',3)
assert.deepEqual(hit(a,b,5,'forge'),{shield:3,broken:2,damage:2})
assert.equal(b.hp,22)
let seed=47
const die=()=>1+((seed=Math.imul(1664525,seed)+1013904223>>>0)%6)
for(let strategy of ['wall','forge','bot']){
 let wins=0,rounds=0,limit=0
 for(let i=0;i<5000;i++){
 let pair=[army(),army()]
 for(let r=1;;r++){
 let shots=[],before=pair.map(a=>({...a}))
 for(let j of [0,1]){
 let d=[die(),die()].sort((x,y)=>x-y)
 if(d[0]<3)d[0]=die()
 let a=pair[j],b=pair[1-j]
 let p=plan(a,{...b,forge:before[1-j].forge,wall:before[1-j].wall},d)
 if(!j && strategy!='bot')p={type:strategy,index:+(d[0]>d[1]),target:'keep'}
 build(a,p.type,d[p.index])
 shots.push([{...a},b,d[1-p.index],p.target])
 }
 shots.forEach(args=>hit(...args))
 let result=outcome(pair,r)
 if(result!==null){wins+=(result+1)/2;rounds+=r;limit+=r===10;break}
 }
 }
 console.log(strategy,wins/50,rounds/5000,limit/50)
}

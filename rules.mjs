export function army(){return {hp:24,wall:0,forge:0,spent:[]}}
export const roll=()=>1+Math.floor(Math.random()*6)
export const bricks=d=>Math.ceil(d/2)
export const wallGain=(a,d)=>Math.min(6-a.wall,bricks(d)+(a.forge?1:2))
export const rally=(a,b)=>a.hp+3<=b.hp?1:0
// At both caps the build die is still committed, even though nothing is gained.
export function preferredBuild(a,type){
 if(type==='wall' && a.wall===6 && a.forge<5)return 'forge'
 if(type==='forge' && a.forge===5 && a.wall<6)return 'wall'
 return type
}
export function build(a,type,d){
 if(type==='wall') a.wall+=wallGain(a,d)
 else a.forge=Math.min(5,a.forge+bricks(d))
}
export function power(a,d){return d+(a.forge?2:0)}
export function hit(a,b,d,target){
 let n=power(a,d), shield=Math.min(n,b.wall)
 b.wall-=shield
 n-=shield
 let broken=target==='forge'?Math.min(n,b.forge):0
 b.forge-=broken
 b.excess=Math.max(0,n-broken-b.hp)
 b.hp=Math.max(0,b.hp-n+broken)
 return {shield,broken,damage:n-broken}
}
export function outcome(pair,round){
 let [a,b]=pair
 if(round<10 && a.hp && b.hp)return null
 return Math.sign(a.hp-b.hp || (b.excess||0)-(a.excess||0))
}
export function plan(a,b,dice){
 let hi=+(dice[1]>dice[0]),lo=1-hi
 let type=!a.forge && a.hp>5?'forge':'wall'
 type=preferredBuild(a,type)
 if(type==='wall' && bricks(dice[hi])-bricks(dice[lo])===dice[hi]-dice[lo] && a.hp<=6 && dice[hi]<b.hp+b.wall)hi=lo
 let n=dice[hi]+(a.forge||type==='forge'?2:0)+rally(a,b)-b.wall
 return {type,index:1-hi,target:b.forge && b.forge<=n && n<b.hp && b.hp>6?'forge':'keep'}
}

// Each captain may spend one of these orders per volley, once each per match.
export const tactics={
 salvo:['Barrage','+3 power'],
 vault:['High arc','Bypass walls'],
 mend:['Masons','Restore 4 HP']
}
export function prepare(a,order){
 const {type,dice,index,card}=order
 if(card){
  if(!Object.hasOwn(tactics,card)||a.spent.includes(card))throw Error('Unavailable tactic')
  a.spent.push(card)
  if(card==='mend')a.hp=Math.min(24,a.hp+4)
 }
 build(a,type,dice[index])
 return power(a,dice[1-index])+(card==='salvo'?3:0)
}
function checkOrder(a,o){
 if(!o || !Array.isArray(o.dice) || o.dice.length!==2 ||
    !validDie(o.dice[0]) || !validDie(o.dice[1]) ||
    (o.index!==0 && o.index!==1) ||
    (o.type!=='wall' && o.type!=='forge') ||
    (o.target!=='keep' && o.target!=='forge'))throw Error('Invalid order')
 if(o.card!=null && (!Object.hasOwn(tactics,o.card)||a.spent.includes(o.card)||
    (o.card==='mend' && a.hp===24)))throw Error('Unavailable tactic')
}
const validDie=n=>Number.isInteger(n)&&n>=1&&n<=6

export function volley(pair,orders){
 // Validate both commands before spending either player's resources.
 if(orders.length!==2)throw Error('Expected two orders')
 checkOrder(pair[0],orders[0])
 checkOrder(pair[1],orders[1])
 // Capture both powers before either forge can be destroyed.
 const boost=pair.map((a,i)=>rally(a,pair[1-i]))
 const strengths=orders.map((order,i)=>prepare(pair[i],order)+boost[i])
 return orders.map(({target,card},i)=>{
  const defender=pair[1-i]
  const wall=defender.wall
  if(card==='vault')defender.wall=0
  const report=hit({forge:0},defender,strengths[i],target)
  if(card==='vault')defender.wall=wall
  return {...report,boost:boost[i]}
 })
}
export function opponent(a,b,dice,round,hard=false){
 const order={...plan(a,b,dice),dice,card:null}
 const ready=k=>!a.spent.includes(k)
 const n=prepare({...a},order)+rally(a,b)
 if(ready('vault') && (b.wall>=3 || (round>=4 && b.forge)))order.card='vault'
 else if(ready('salvo') && (round>=3 || b.hp<=n+3))order.card='salvo'
 else if(ready('mend') && a.hp<=20)order.card='mend'
 if(order.card==='salvo'||round>=5)order.target='keep'
 if(hard && round<=2 && b.forge<3 && n>=5)order.target='forge'
 return order
}

export function army(){return {hp:24,wall:0,forge:0}}
export const roll=()=>1+Math.floor(Math.random()*6)
export const bricks=d=>Math.ceil(d/2)
export function build(a,type,d){
 if(type==='wall') a.wall=Math.min(6,a.wall+bricks(d)+1)
 else a.forge=Math.min(5,a.forge+bricks(d))
}
export function power(a,d){return d+(a.forge?2:0)}
export function hit(a,b,d,target){
 let n=power(a,d), shield=Math.min(n,b.wall)
 b.wall-=shield
 n-=shield
 let broken=target==='forge'?Math.min(n,b.forge):0
 b.forge-=broken
 b.hp=Math.max(0,b.hp-n+broken)
 return {shield,broken,damage:n-broken}
}
export function outcome(pair,round){
 let [a,b]=pair
 if(round<10 && a.hp && b.hp)return null
 return Math.sign(a.hp-b.hp)
}
export function plan(a,b,dice){
 let hi=+(dice[1]>dice[0]),lo=1-hi
 let type=!a.forge && a.hp>5?'forge':'wall'
 if(dice[hi]>=b.hp+b.wall && a.forge)type='wall'
 if(type==='wall' && bricks(dice[hi])-bricks(dice[lo])===dice[hi]-dice[lo] && a.hp<=6 && dice[hi]<b.hp+b.wall)hi=lo
 let n=dice[hi]+(a.forge||type==='forge'?2:0)-b.wall
 return {type,index:1-hi,target:b.forge && b.forge<=n && n<b.hp && b.hp>6?'forge':'keep'}
}

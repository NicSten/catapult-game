import {army,volley,outcome,opponent} from './rules.mjs'
const count=Number(process.argv[2]||10000)
const seed=Number(process.argv[3]||1234)
const styles=['noCards','direct','raid','fortress','rush','flex','mirror']
function player(style,a,b,dice,r){
 if(style==='mirror')return opponent(a,b,dice,r,true)
 const index=+(dice[0]>dice[1])
 const type=style==='fortress'||a.forge?'wall':'forge'
 const target=style==='raid'||(style==='flex' && r<4 && b.forge<3)?'forge':'keep'
 const sequence=style==='rush'?['salvo','vault','mend']:['mend','salvo','vault']
 const card=style==='noCards'?null:sequence.find(k=>!a.spent.includes(k)&&(k!=='mend'||a.hp<=20)&&(k!=='vault'||b.wall||b.forge))??null
 return {index,type,target,dice,card}
}
for(const hard of [false,true]){
 console.log(hard?'Veteran':'Rookie','  score% draws% rounds comeback% limit%')
 for(const style of styles){
  let state=seed,wins=0,draws=0,total=0,trailing=0,recovered=0,limit=0
  const die=()=>1+Math.floor((state=Math.imul(1664525,state)+1013904223>>>0)*6/2**32)
  for(let m=0;m<count;m++){
   const pair=[army(),army()]
   let behind=false
   // Reserve a complete dice stream per match, even when it ends early.
   for(let r=1;r<=10;r++){
    const dice=[true,hard].map(reroll=>{
     const d=[die(),die()].sort((a,b)=>a-b), spare=die()
     if(reroll&&d[0]<3)d[0]=spare
     return d
    })
    const [a,b]=pair
    volley(pair,[player(style,a,b,dice[0],r),opponent(b,a,dice[1],r,hard)])
    const result=outcome(pair,r)
    if(result!==null){
     wins+=result>0
     draws+=result===0
     total+=r
     limit+=r===10
     trailing+=behind
     recovered+=behind&&result>0
     for(let k=r;k<10;k++)for(let i=0;i<6;i++)die()
     break
    }
    if(r===2)behind=a.hp+4<=b.hp
   }
  }
  console.log(style.padEnd(10),...[(wins+draws/2)*100/count,draws*100/count,total/count,100*recovered/trailing,limit*100/count].map(x=>x.toFixed(2)))
 }
}

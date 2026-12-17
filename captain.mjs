import {opponent,volley,outcome,tactics,preferredBuild} from './rules.mjs'

const copyArmy=a=>({...a,spent:[...a.spent]})

// Estimate next-round value in points of keep health.
function position(a){
 const reserve=a.spent.reduce((sum,key)=>sum+({salvo:2.3,mend:2.9,vault:1.2})[key],0)
 return a.hp+.65*a.wall+(a.forge?2.5+.25*a.forge:0)-reserve
}

export function captain(cpu,blue,dice,round,history=[]){
 // Sample plausible replies. These dice are hypothetical, never the player's roll.
 const replies=[]
 for(const roll of [[1,3],[2,5],[3,4],[3,6],[4,5],[5,6]]){
  const predicted=opponent(blue,cpu,roll,round,true)
  replies.push(predicted,{...predicted,target:'keep',type:blue.forge?'wall':'forge'})
  for(const past of history.slice(-3)){
   replies.push({...predicted,type:past.type,target:past.target})
  }
 }
 let best,top=-Infinity,bestMargin=-Infinity
 const cards=[null,...Object.keys(tactics).filter(k=>!cpu.spent.includes(k)&&(k!=='mend'||cpu.hp<24))]
 for(const index of [0,1]){
  for(const type of ['wall','forge']){
   if(preferredBuild(cpu,type)!==type)continue
   for(const target of ['keep','forge']){
    for(const card of cards){
     const order={dice,index,type,target,card}
     let score=0,margin=0
     for(const [sample,reply] of replies.entries()){
      const pair=[copyArmy(cpu),copyArmy(blue)]
      volley(pair,[order,reply])
      // Prefer the better immediate margin if all projected outcomes tie.
      margin+=pair[0].hp-pair[1].hp+pair[1].excess-pair[0].excess
      let result=outcome(pair,round)
      // Project one more exchange with both captains using standard tactics.
      if(result===null){
       const [a,b]=pair
       const nextDice=[[2,4],[3,6],[3,5],[4,5],[1,3]][sample%5]
       volley(pair,[opponent(a,b,nextDice,round+1,true),opponent(b,a,nextDice,round+1,true)])
       result=outcome(pair,round+1)
      }
      score+=result===null?position(pair[0])-position(pair[1]):24*result
     }
     if(score>top || (score===top && margin>bestMargin)){best=order;top=score;bestMargin=margin}
    }
   }
  }
 }
 return best
}

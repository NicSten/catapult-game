// Computer against computer. node war-sim.mjs [games] [seed]
import * as W from './war.mjs'
import {playTurn} from './warai.mjs'
const games=Number(process.argv[2]||100),seed=Number(process.argv[3]||1)
const pairs=[['warlord','warlord'],['warlord','captain'],['captain','warlord'],['warlord','squire'],['captain','squire']]
for(const [a,b] of pairs){
 let res={blue:0,ember:0,draw:0},rounds=0,shots=0,t0=Date.now()
 for(let g=0;g<games;g++){
  const s=W.newGame(seed*1000+g)
  while(s.winner===null)playTurn(s,s.player?b:a)
  res[s.winner<0?'draw':s.winner?'ember':'blue']++
  rounds+=Math.min(s.round,W.ROUND_LIMIT);shots+=s.shots
 }
 console.log(a.padEnd(8),'vs',b.padEnd(8),res,'rounds',(rounds/games).toFixed(1),'shots/game',(shots/games).toFixed(1),'ms/game',((Date.now()-t0)/games).toFixed(0))
}

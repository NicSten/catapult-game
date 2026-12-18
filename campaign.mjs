// The Border Campaign: five linked wars against Ember, each harder than the last.
// After each victory you pick a boon that stays with you for the rest of the campaign.
import * as W from './war.mjs'

export const CHAPTERS=[
 {title:'The Fords of Ashford',foe:'squire',map:'classic',gold:5,
  intro:'Ember raiders are testing the border. Drive them back and show the Squire who holds these lands.'},
 {title:'The Smoking Woods',foe:'captain',map:'wild',gold:5,temper:'horse',
  intro:'The fighting moves into unknown country. The Captain has never lost in the woods, and rides there with a host of knights.'},
 {title:'The Walled Towns',foe:'captain',map:'classic',gold:6,temper:'siege',
  intro:'Ember has walled Cinderholt and Emberfall and garrisoned them. Their troops can now muster close to the border, and the Captain is bringing up catapults and rams.',
  ember:{walls:[[3,-4,2],[5,-2,2]],units:[['foot',3,-4],['foot',5,-2]]}},
 {title:'Crown Crossing',foe:'captain',map:'classic',gold:5,
  intro:'The Captain has seized Crown Crossing, the richest town in the middle of the map. Take it back.',
  ember:{own:[[0,0]],units:[['foot',0,0]]}},
 {title:'The Last Siege',foe:'warlord',map:'wild',gold:13,
  intro:'One war left. The Warlord has rebuilt Ember Keep to full strength and brought a second catapult and more knights. End this.',
  ember:{walls:[[5,-5,4]],units:[['catapult',5,-5],['knight',5,-5]]}}
]

// The Ember March: unlocked by winning the Border campaign. Five hard wars in Ember's own country.
export const MARCH=[
 {title:'Over the Border',foe:'warlord',map:'classic',gold:15,
  intro:'The border is safe at last. Now carry the war into Ember country. The Warlord holds the line and has walled Cinderholt.',
  ember:{walls:[[3,-4,2]]}},
 {title:'The Ashen Hills',foe:'warlord',map:'wild',gold:15,temper:'horse',
  intro:'Beyond the border the land turns wild and broken. The Warlord rides out to meet you with a host of knights.'},
 {title:'The Fortress Line',foe:'warlord',map:'classic',gold:9,temper:'siege',
  intro:'Ember has walled Cinderholt, Emberfall and Smeltby and garrisoned all three. The Warlord means to grind you down with stones.',
  ember:{walls:[[3,-4,2],[5,-2,2],[1,-3,2]],units:[['foot',3,-4],['foot',5,-2],['foot',1,-3]]}},
 {title:'The Burning Crown',foe:'overlord',map:'classic',gold:9,
  intro:'The Overlord itself takes the field and holds Crown Crossing, the richest town on the map. Win it back.',
  ember:{own:[[0,0]],units:[['foot',0,0],['foot',1,0]]}},
 {title:'Emberfall Keep',foe:'overlord',map:'wild',gold:20,
  intro:'The last war of the March. The Overlord waits behind the full walls of Ember Keep with catapults and knights. Take it and the war is over for good.',
  ember:{walls:[[5,-5,4]],units:[['catapult',5,-5],['knight',5,-5],['catapult',4,-5]]}}
]

export const CAMPAIGNS={
 border:{name:'Border campaign',title:'The Border campaign',key:'rival-keeps-campaign',chapters:CHAPTERS},
 march:{name:'Ember March',title:'The Ember March',key:'rival-keeps-march',chapters:MARCH}
}

export const BOONS={
 chest:{name:'War chest',text:'Start each war with 4 more gold.'},
 knights:{name:'Veteran knights',text:'An extra veteran knight waits at your keep.'},
 engineers:{name:'Siege engineers',text:'An extra catapult waits at your keep.'},
 ashford:{name:'Walls at Ashford',text:'Ashford starts with 2 walls, so you can muster there.',once:true},
 levy:{name:'Border levy',text:'Two extra footmen hold Brindle.'}
}


// Builds the war for one chapter, with every boon the player has earned so far.
export function chapterGame(seed,i,boons=[],id='border'){
 const list=CAMPAIGNS[id].chapters,ch=list[i]
 const s=W.newGame(seed,ch.gold,ch.map)
 const e=ch.ember||{}
 for(const [q,r] of e.own||[])W.hexAt(s,q,r).owner=1
 for(const [q,r,w] of e.walls||[])W.hexAt(s,q,r).walls=w
 for(const [t,q,r] of e.units||[])W.addUnit(s,t,1,q,r,false)
 for(const b of boons){
  if(b==='chest')s.gold[0]+=4
  if(b==='knights')W.addUnit(s,'knight',0,-5,5,false).vet=true
  if(b==='engineers')W.addUnit(s,'catapult',0,-5,5,false)
  if(b==='ashford')W.hexAt(s,-3,4).walls=Math.max(2,W.hexAt(s,-3,4).walls)
  if(b==='levy'){W.addUnit(s,'foot',0,-5,2,false);W.addUnit(s,'foot',0,-5,2,false)}
 }
 s.chapter=i
 if(ch.temper)s.temper=[null,ch.temper]
 if(s.stats?.trend)s.stats.trend[0]=[W.income(s,0),W.income(s,1)]
 return s
}

// Three boons to choose from after chapter i. Most can be taken again and stack; walls at Ashford only once.
export function boonChoices(i,taken=[]){
 const all=Object.keys(BOONS).filter(b=>!(BOONS[b].once&&taken.includes(b)))
 // Rotate so each break offers a different mix, favouring ones not taken yet.
 const fresh=all.filter(b=>!taken.includes(b)),old=all.filter(b=>taken.includes(b))
 const order=[...fresh,...old]
 const k=i%order.length
 return [...order.slice(k),...order.slice(0,k)].slice(0,3)
}


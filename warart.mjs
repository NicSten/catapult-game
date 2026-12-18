// Inked parchment war map: watercolour terrain, sepia ink, wax-seal factions and painted wooden tokens.
import {TERRAIN} from './war.mjs'
export const SIZE=40
export const INK='#3b2a1a'
export const FACTION=['#2c4f8c','#b23a24']
export const FACTION_LIGHT=['#9db4dc','#e8a08c']
const SQ3=Math.sqrt(3)
export const center=(q,r)=>[SIZE*SQ3*(q+r/2),SIZE*1.5*r]
export function corners(q,r,inset=0){
 const [x,y]=center(q,r),R=SIZE-inset
 return Array.from({length:6},(_,i)=>{const a=Math.PI/180*(60*i-30);return [x+R*Math.cos(a),y+R*Math.sin(a)]})
}
export const pts=c=>c.map(p=>p.map(n=>n.toFixed(1)).join(',')).join(' ')
const WASH={plain:'#e3d6a4',forest:'#a9b585',hills:'#d6b67c',mountain:'#b9ada0',lake:'#a9c3c2',river:'#9dbcc4',ford:'#c4cfae'}

export function defs(){
 return `<defs>
 <filter id="paper" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 .35  0 0 0 0 .25  0 0 0 0 .12  0 0 0 -1.4 .9"/></filter>
 <filter id="wash" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="2" seed="9"/><feDisplacementMap in="SourceGraphic" scale="3"/></filter>
 <radialGradient id="vignette" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#4a2e12" stop-opacity=".35"/></radialGradient>
 <radialGradient id="wood"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></radialGradient>
 <symbol id="tree" viewBox="-6 -12 12 14" overflow="visible"><path d="M0-11L-5-2H5Z" fill="#5d7441" stroke="${INK}" stroke-width="1"/><path d="M0-2v3" stroke="${INK}" stroke-width="1.2"/></symbol>
 <symbol id="hill" viewBox="-10 -7 20 8" overflow="visible"><path d="M-10 0Q-4-8 0-6Q4-8 10 0" fill="#c39a58" stroke="${INK}" stroke-width="1.1"/><path d="M-3-4l-2 3M0-5l-1 4M3-4l0 3" stroke="${INK}" stroke-width=".7"/></symbol>
 <symbol id="peak" viewBox="-12 -16 24 17" overflow="visible"><path d="M-12 0L-3-15L3-7L6-11L12 0Z" fill="#a1958a" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/><path d="M-3-15L0 0M6-11L5 0" stroke="${INK}" stroke-width=".7" opacity=".6"/><path d="M-3-15L-6-9L-3-10L-1-8Z" fill="#f4eee0"/></symbol>
 <symbol id="wave" viewBox="-10 -3 20 6" overflow="visible"><path d="M-10 0q2.5-3 5 0t5 0t5 0t5 0" fill="none" stroke="#5b7f86" stroke-width="1.2"/></symbol>
 <symbol id="house" viewBox="-5 -9 10 10" overflow="visible"><path d="M-4 0V-5L0-9L4-5V0Z" fill="#efe2c0" stroke="${INK}" stroke-width="1"/><path d="M-5-4.5L0-9.5L5-4.5" fill="none" stroke="#8a3d22" stroke-width="1.6"/></symbol>
 <symbol id="g-foot" viewBox="-10 -10 20 20"><path d="M-6-7h12v5q0 7-6 10q-6-3-6-10Z" fill="#f6ecd2" stroke="#21160c" stroke-width="1.2"/><path d="M0-7v17M-6-2h12" stroke="#21160c" stroke-width="1"/></symbol>
 <symbol id="g-knight" viewBox="-10 -10 20 20"><path d="M-5 8h11l-1-6q2-3 1-7q-2-5-7-5l-1-2-1 3q-4 2-5 7l3 1l2-2q1 3-2 6Z" fill="#f6ecd2" stroke="#21160c" stroke-width="1.1" stroke-linejoin="round"/><circle cx="1" cy="-5" r="1" fill="#21160c"/></symbol>
 <symbol id="g-ram" viewBox="-10 -10 20 20"><path d="M-7-2L-2-8h6l3 6" fill="none" stroke="#f6ecd2" stroke-width="1.6" stroke-linejoin="round"/><path d="M-8 1h15" stroke="#f6ecd2" stroke-width="3.4" stroke-linecap="round"/><path d="M8-1.5v5" stroke="#f6ecd2" stroke-width="2.2" stroke-linecap="round"/><circle cx="-4" cy="6" r="2.2" fill="#21160c" stroke="#f6ecd2"/><circle cx="3" cy="6" r="2.2" fill="#21160c" stroke="#f6ecd2"/></symbol>
 <symbol id="g-catapult" viewBox="-10 -10 20 20"><path d="M-8 6h16M-6 6l3-6h6l3 6" fill="none" stroke="#f6ecd2" stroke-width="2"/><path d="M0 0L7-8" stroke="#f6ecd2" stroke-width="2.2" stroke-linecap="round"/><circle cx="7.5" cy="-8.5" r="2.4" fill="#f6ecd2"/><circle cx="-5" cy="7" r="2" fill="#21160c" stroke="#f6ecd2"/><circle cx="5" cy="7" r="2" fill="#21160c" stroke="#f6ecd2"/></symbol>
 </defs>`
}

function seeded(q,r,i){const v=Math.sin(q*127.1+r*311.7+i*74.7)*43758.5453;return v-Math.floor(v)}

export function terrainArt(h){
 const [x,y]=center(h.q,h.r)
 const at=(id,dx,dy,w,hgt)=>`<use href="#${id}" x="${(x+dx-w/2).toFixed(1)}" y="${(y+dy-hgt/2).toFixed(1)}" width="${w}" height="${hgt}"/>`
 if(h.town)return ''
 if(h.terrain==='forest')return [[-12,-6],[6,-10],[14,4],[-4,8],[-16,10],[2,-1]].map(([a,b],i)=>at('tree',a+seeded(h.q,h.r,i)*3,b,13,15)).join('')
 if(h.terrain==='hills')return at('hill',-8,-4,24,10)+at('hill',9,6,22,9)+at('hill',-6,13,16,7)
 if(h.terrain==='mountain')return at('peak',-5,0,34,24)+at('peak',11,10,22,16)
 if(h.terrain==='lake')return at('wave',-6,-8,18,5)+at('wave',6,2,18,5)+at('wave',-4,12,14,5)
 // The river runs gently downhill from left to right across the map, so its ripples lean the same way.
 if(h.terrain==='river')return `<g transform="rotate(23 ${x} ${y})" opacity=".9">`+at('wave',-10,-9,20,5)+at('wave',8,-1,20,5)+at('wave',-6,8,20,5)+at('wave',10,14,14,5)+'</g>'
 if(h.terrain==='ford')return `<g opacity=".85"><g transform="rotate(23 ${x} ${y})">`+at('wave',-12,-12,14,4)+at('wave',12,12,14,4)+`</g>`+[[-7,-2],[0,3],[7,-1],[-2,-7],[4,8]].map(([a,b])=>`<ellipse cx="${x+a}" cy="${y+b}" rx="3.2" ry="2.2" fill="#b7a98f" stroke="${INK}" stroke-width=".7"/>`).join('')+'</g>'
 return seeded(h.q,h.r,9)>.6?`<path d="M${x-12} ${y+12}l3-4l2 4M${x+8} ${y-14}l2-4l2 4" stroke="${INK}" stroke-width=".7" fill="none" opacity=".45"/>`:''
}

export function townName(h){
 if(!h.town)return ''
 const [x,y]=center(h.q,h.r)
 return `<text x="${x}" y="${y+SIZE*.78}" class="townname">${h.town.name}</text>`
}

export function townArt(h){
 const [x,y]=center(h.q,h.r)
 if(!h.town)return ''
 const name=''
 if(h.town.capital!=null){
  const c=FACTION[h.town.capital]
  return `<g transform="translate(${x} ${y-13}) scale(.8)" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round">
  <path d="M-15 12V-6h5v4h4v-4h4v4h4v-4h4v4h4v-4h5V12Z" fill="#e6d6ae"/>
  <path d="M-4 12V5q4-6 8 0v7Z" fill="${INK}"/>
  <path d="M0-6V-24" /><path d="M0-24l13 4-13 4Z" fill="${c}"/>
  </g>${name}`
 }
 return `<use href="#house" x="${x-13}" y="${y-22}" width="10" height="10"/><use href="#house" x="${x-2}" y="${y-26}" width="12" height="12"/><use href="#house" x="${x+5}" y="${y-18}" width="9" height="9"/>${name}`
}

export function wallsArt(h){
 if(!h.walls)return ''
 const [x,y]=center(h.q,h.r)
 return `<g transform="translate(${x-SIZE*.62} ${y-SIZE*.42})"><rect x="-1" y="-7" width="${6*h.walls+2}" height="9" rx="2" fill="#efe2c0" stroke="${INK}"/>${Array.from({length:h.walls},(_,i)=>`<rect x="${1+6*i}" y="-5" width="4" height="5" fill="#8f8170" stroke="${INK}" stroke-width=".6"/>`).join('')}</g>`
}

// A five-pointed star, for stacks that hold veterans.
const star=(x,y,r)=>'M'+[...Array(10)].map((_,i)=>{const a=-Math.PI/2+i*Math.PI/5,d=i%2?r*.45:r;return (x+d*Math.cos(a)).toFixed(1)+' '+(y+d*Math.sin(a)).toFixed(1)}).join('L')+'Z'
export function tokens(h,units){
 if(!units.length)return ''
 const [x,y]=center(h.q,h.r)
 const owner=units[0].owner
 const groups=['foot','knight','catapult','ram'].map(t=>[t,units.filter(u=>u.type===t)]).filter(([,l])=>l.length)
 const step=groups.length>3?19:24,start=-(groups.length-1)*step/2,oy=h.town?8:2
 return groups.map(([t,l],i)=>{
  const cx=x+start+i*step,cy=y+oy
  const fresh=l.filter(u=>!u.moved).length
  return `<g class="token${fresh?'':' spent'}"><ellipse cx="${cx+1}" cy="${cy+3}" rx="11" ry="10" fill="#000" opacity=".25"/>
  <circle cx="${cx}" cy="${cy}" r="11" fill="${FACTION[owner]}" stroke="#2a1a0c" stroke-width="1.6"/><circle cx="${cx}" cy="${cy}" r="11" fill="url(#wood)"/>
  <use href="#g-${t}" x="${cx-8}" y="${cy-8}" width="16" height="16"/>
  ${l.some(u=>u.vet)?`<path d="${star(cx-9,cy+9,5.5)}" fill="#e8c25a" stroke="#2a1a0c" stroke-width="1" class="vetstar"/>`:''}
  ${l.length>1?`<circle cx="${cx+9}" cy="${cy-9}" r="6.5" fill="#f4e7c4" stroke="#2a1a0c"/><text x="${cx+9}" y="${cy-6.2}" class="count">${l.length}</text>`:''}</g>`
 }).join('')
}

export function catapultIcon(color='#2c4f8c'){
 return `<svg viewBox="-12 -12 24 24" width="22" height="22"><circle r="11" fill="${color}" stroke="#2a1a0c" stroke-width="1.5"/><use href="#g-catapult" x="-8" y="-8" width="16" height="16"/></svg>`
}
export function unitIcon(type,owner){
 return `<svg viewBox="-12 -12 24 24" width="24" height="24" aria-hidden="true"><circle r="11" fill="${FACTION[owner]}" stroke="#2a1a0c" stroke-width="1.5"/><use href="#g-${type}" x="-8" y="-8" width="16" height="16"/></svg>`
}
export {TERRAIN}

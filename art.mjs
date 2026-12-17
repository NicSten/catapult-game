const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const tree=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})"><path stroke="#493d39" stroke-width="8" d="M0 0v-40"/><path fill="#185753" d="M0-104l-22 45h8l-16 27h11l-18 23 37-6 37 6-18-23h11L14-59h8Z"/><path fill="#328268" d="M0-104l-22 45h8l-16 27h11l-18 23 37-6Z"/></g>`
function gradient(id,colors,vertical=false){
 return `<linearGradient id="${id}" x2="${vertical?0:1}" y2="${vertical?1:0}">${colors.split(' ').map((color,i,list)=>`<stop offset="${i/(list.length-1)}" stop-color="#${color}"/>`).join('')}</linearGradient>`
}
function materials(){
 return gradient('stone','cea580 fff1cc ffeac0 dfb78d aa7965')+
 gradient('gold','fef6ac ffc24b ba662a',true)+gradient('timber','ffd783 cd7432 874026',true)+
 gradient('iron','bbcdd8 637387 293344',true)+gradient('blue','5ad4ff 247ada 263b88')+
 gradient('red','ffad49 eb4930 942433')+gradient('grass','e4e977 aac94d 679b42',true)+
 gradient('river','fff7bc 83dedd 379cb4',true)+gradient('sky','55b9d9 a6e4e5 fff2bb fff3be',true)
}
function tower(x,y,s,c,main=false){
 const red=c==='url(#red)'
 return `<g transform="translate(${x} ${y}) scale(${s})" stroke-width="3">
 <path fill="url(#stone)" d="M-30 0v-85h60V0Z"/>
 <g stroke="#805244" opacity=".4" stroke-width="1.5">
 ${repeat(5,k=>`<path d="M-30 ${-12-k*12}q30 5 60 0m${k%2?-19:-9} 0v-12m-24 0v12"/>`)}</g>
 <path fill="url(#stone)" d="M-34 0v-9q34 5 68 0V0q-34 6-68 0ZM-37-95h74v19l-8 10q-29 5-58 0l-8-10Z"/>
 <path fill="none" stroke="#956a55" d="M-36-77q36 6 72 0M-21-78v10m42 0v-10M0-76v11"/>
 <path fill="#453549" d="M-8-28v-17q0-6 8-10 8 4 8 10v17Z"/>
 <path stroke="#ffc04c" d="M0-45v12"/>
 <path fill="${c}" d="${red?'M-42-93l14-20 5-30 23-13 23 13 5 30 14 20Z':'M-42-93Q-12-125 0-158Q12-125 42-93Z'}"/>
 <path stroke="#fff4b7" opacity=".48" fill="none" d="M-29-97l18-36m-12 24q24 4 46 0m-41-13q18 4 36 0"/>
 <path fill="url(#gold)" d="M-43-95q43 5 86 0v7q-43 6-86 0Z"/>
 ${main?`<path d="M0-155v-40"/><path fill="${c}" d="M0-194q16-7 34 0t29-1l-12 15 10 10q-12 6-31-1t-30 2Z"/>
 <path fill="#ffdc67" stroke="none" d="${red?'M11-177l10-13 10 15-10-6Z':'M8-184l10-8 10 9-10 8Z'}"/>`:''}
 <circle cy="-156" r="5" fill="url(#gold)"/></g>`
}
function wheel(x){
 return `<g transform="translate(${x} 0)" stroke-width="3">
 <circle r="22" fill="url(#iron)"/><circle r="17" fill="#623320"/>
 ${repeat(4,k=>`<path transform="rotate(${k*45})" d="M0-16V16" stroke="#eba55d" stroke-width="4"/>`)}
 <circle r="8" fill="url(#gold)"/><circle r="2" fill="#30283a" stroke="none"/></g>`
}
function engine(c){
 return `<g transform="translate(412 300)" class="engine">
 <ellipse cy="15" rx="74" ry="12" stroke="none" fill="#36603e" opacity=".6"/>
 <path fill="url(#timber)" d="M-63-21H62V0H-63ZM-42-21L-6-80H6L42-21H24L0-58l-24 37Z"/>
 <path stroke="#8a4427" stroke-width="2" d="M-57-11h111M-31-24L-4-70M31-24L4-70"/>
 <path fill="${c}" d="M-18-18h36v19L0 12-18 1Z"/><path fill="#ffd567" stroke="none" d="M-10-10H10L0 2Z"/>
 <g class="arm"><path fill="url(#timber)" d="M-64-115L51-35l-10 15-115-84Z"/>
 <path stroke="#ffdb87" stroke-width="3" d="M-42-98l-9 12m13-9-9 12m13-9-9 12m68 29-9 11m13-8-9 11"/>
 <g class="load"><circle cx="-67" cy="-120" r="19" fill="url(#iron)"/><path stroke="#deeaf0" stroke-width="3" fill="none" d="M-80-123q3-9 13-9"/></g>
 <path fill="url(#gold)" d="M-94-117h54q-24 46-54 0Z"/>
 <path fill="url(#iron)" d="M35-45l22 14-12 20-23-15Z"/></g>
 ${wheel(-41)}${wheel(41)}
 <circle cy="-63" r="12" fill="url(#iron)"/><circle cy="-63" r="6" fill="url(#gold)" stroke-width="2"/></g>`
}
function smoke(hp){
 if(hp>12)return ''
 const count=hp===0?10:hp<=6?6:3
 return repeat(count,k=>`<circle cx="${120+Math.sin(k)*12+k*4}" cy="${205-k*19}" r="${10+k*2}" fill="#3c3437" opacity="${.66-k*.05}"/>`)+
 '<path fill="#fa7427" d="M99 226q-8-15 10-44l5 20 12-30q22 45 6 54Z"/><path fill="#ffdd56" d="M109 226l10-24 6 24Z"/>'
}
function side(a,i){
 let c=i?'url(#red)':'url(#blue)'
 return `<g transform="${i?'translate(1200) scale(-1 1)':''}">
 ${tree(20,285,1.65)}${tree(68,290,1.15)}${tree(324,272,.88)}${tree(356,267,.58)}
 <path fill="#83634c" stroke="#493e39" stroke-width="4" d="M-5 258L489 305l22 37-26 24 45 65H-5Z"/>
 <path fill="#574840" d="M350 340l88 3 15 44 7-45 42 2-24 23 43 60H360Z"/>
 <path fill="#82b944" stroke="#344632" stroke-width="5" d="M-5 244Q180 222 391 273L492 294l18 38-43 14-166-8-71 36-235 29Z"/>
 <path fill="url(#grass)" d="M0 246Q180 226 389 276L490 296l9 22-77 7-142-13-75 32L0 360Z"/>
 ${repeat(30,k=>`<path d="M${k*73%436} ${295+k*41%41}l-5-7 8 4 4-6" fill="#77a33c"/>`)}
 <ellipse cx="183" cy="282" rx="145" ry="22" fill="#456939" opacity=".55"/>
 <g stroke="#332940" stroke-width="4" stroke-linejoin="round">
 <path fill="#f1d789" stroke="none" d="M150 277h56l34 24-71 17 98 22-77 21-95-38 83-24Z"/>
 ${tower(180,252,1.16,c,true)}
 <path fill="url(#stone)" d="M93 279v-90h20v12h18v-12h20v12h58v-12h20v12h18v-12h20v90Z"/>
 <path stroke="#986749" d="M110 213h139m-133 38h34m60 0h36"/>
 ${tower(105,281,.83,c)}${tower(255,281,.83,c)}
 <path fill="url(#gold)" d="M148 284v-37a32 32 0 0 1 64 0v37Z"/>
 <path fill="#814029" d="M155 284v-37a25 25 0 0 1 50 0v37Z"/>
 <path stroke-width="3" d="M167 227v56m13-60v60m13-56v56m-38-34h50m-50 23h50"/>
 <circle cx="180" cy="258" r="5" fill="url(#gold)" stroke-width="2"/>
 <path fill="${c}" d="M158 165h44v32q-5 12-22 17-17-5-22-17Z"/>
 <path fill="#ffe69c" stroke="none" d="${i?'M180 172q-2 10 6 13l4-6q11 17-10 24-18-6-10-20l4 5Z':'M180 170l6 12 10 4-10 5-6 13-6-13-10-5 10-4Z'}"/>
 ${repeat(a.wall,k=>`<g transform="translate(${284+k%2*30} ${266-21*Math.floor(k/2)})" stroke-width="3"><rect width="30" height="21" rx="3" fill="url(#iron)"/><path stroke="#dae9ed" d="M4 4h22"/><circle cx="15" cy="12" r="3" stroke="none" fill="#ffd164"/></g>`)}
 ${a.forge?`<path fill="#a77359" d="M35 285v-69h18v69Z"/><path fill="url(#stone)" d="M35 301v-53h68v53Z"/><path fill="${c}" d="M23 252l45-37 47 37Z"/><path fill="#482831" d="M50 301v-23a19 19 0 0 1 38 0v23Z"/><path fill="#ff962e" stroke="none" d="M55 298l3-18 6 6 7-19 11 31Z"/><path fill="none" stroke="#fff1b5" d="M64 296l6-10 4 10"/>`:''}
 ${engine(c)}</g>${smoke(a.hp)}
 ${repeat(16,k=>`<g transform="translate(${k*67%314} ${349+k*71%33-k*67%314*.1})"><path d="M-12 4L-17-8-4 0 0-15 4 0 16-7 10 5Z" fill="#407c42"/><circle cy="-6" r="4" fill="${k%3?'#ffe687':'#fffce4'}"/></g>`)}
 </g>`
}
export function board(pair){
 return `<svg viewBox="0 0 1200 400" xmlns="http://www.w3.org/2000/svg">
 <defs>${materials()}</defs>
 <rect width="1200" height="400" fill="url(#sky)"/><circle cx="600" cy="124" r="66" fill="#fff7c5"/>
 ${[55,358,756,1030].map((x,i)=>`<path fill="#fffae1" transform="translate(${x} ${40+i%2*41})" d="M-80 0q0-17 33-14 22-52 60-17 42-6 44 19 29-5 32 12Z"/>`).join('')}
 <path fill="#7cb3ae" d="M0 250L303 67l126 105 64-54 126 111L819 47l165 153 216-90v240H0Z"/>
 <path fill="#fff8dc" d="M240 105l63-38 58 48-51-20-8 18-17-18ZM755 105l64-58 74 69-61-32-11 24-19-21Z"/>
 <path fill="#488e7b" d="M0 245L339 137l267 115 263-126 331 151v123H0Z"/>
 <path fill="#87be64" d="M0 208Q311 159 620 260Q952 142 1200 222v178H0Z"/>
 <path fill="url(#river)" d="M565 251h70l-50 23 109 29-91 37 170 60H420l132-67 79-24-87-33Z"/>
 <path stroke="#d4f4cd" stroke-width="5" d="M567 365h49m-104 25h66m23-66h24m-43-41h19"/>
 ${repeat(9,k=>tree(360+k*24,266+k%3*5,.38+k%4*.08)+tree(840-k*24,266+k%3*5,.38+k%4*.08))}
 ${pair.map(side).join('')}</svg>`
}

export function emblem(key,red=false){
 const cloth=red?'#e54b2c':'#3585d2'
 const shapes={
  keep:`<path fill="#fff1c3" d="M7 36V13h7v6h5v-6h6v6h5v-6h7v23Z"/><path fill="${cloth}" d="M18 36V26q4-7 8 0v10Z"/>`,
  wall:'<path fill="#b6cada" d="M3 36V24h19v12ZM22 36V24h19v12ZM10 24V12h24v12Z"/><path stroke="white" d="M14 16h16M7 28h11m8 0h11"/>',
  forge:'<path fill="#f87727" d="M20 3q16 10 12 19l7-6q7 22-17 25Q0 39 7 17l6 6Q20 15 20 3Z"/><path fill="#ffe683" stroke="none" d="M22 37q-11-3 0-17 12 14 0 17"/>',
  salvo:[ [12,30],[32,30],[22,13] ].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="9" fill="#53657b"/><path stroke="#c8e6f1" d="M${x-5} ${y-2}l4-3"/>`).join(''),
  vault:'<path d="M4 34Q17-17 36 25" fill="none" stroke-width="5"/><path fill="#ffb82e" d="M24 26l17-9-2 20Z"/>',
  mend:'<path fill="#56b17b" d="M15 4h14v11h11v14H29v11H15V29H4V15h11Z"/>',
  round:'<path fill="#ffc84d" d="M22 3l6 12 13 2-10 10 3 14-12-7-12 7 3-14L3 17l13-2Z"/>'
 }
 return `<svg class="badge" aria-hidden="true" viewBox="0 0 44 44" stroke="#26283b" stroke-width="3" stroke-linejoin="round">${shapes[key]}</svg>`
}

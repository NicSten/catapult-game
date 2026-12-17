const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const tree=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})"><path stroke="#493d39" stroke-width="8" d="M0 0v-40"/><path fill="#185753" d="M0-104l-22 45h8l-16 27h11l-18 23 37-6 37 6-18-23h11L14-59h8Z"/><path fill="#328268" d="M0-104l-22 45h8l-16 27h11l-18 23 37-6Z"/></g>`
function tower(x,y,s,c){
 return `<g transform="translate(${x} ${y}) scale(${s})">
 <path fill="#fae6ae" d="M-28 0v-82h56V0Z"/><path stroke="none" fill="#c59c72" d="M9 0v-82h19V0ZM-27-70h54v11h-54Z"/>
 <path fill="#fff1c5" d="M-34-70v-25h14v10h13v-10H7v10h13v-10h14v25Z"/>
 <path fill="${c}" d="M-36-98L0-156l36 58Z"/><path fill="#fff" opacity=".28" stroke="none" d="M-30-100L0-151l-10 51Z"/>
 <path d="M0-155v-34"/><path fill="${c}" d="M1-188l43 6-11 8 11 10-43-5Z"/>
 <path fill="#29333c" d="M-8-31v-14q6-14 12 0v14Z"/>
 <path stroke="#b48765" stroke-width="4" d="M-23-54h8m24 34h10m-39 7h7"/></g>`
}
function smoke(hp){
 if(hp>12)return ''
 const count=hp===0?10:hp<=6?6:3
 return repeat(count,k=>`<circle cx="${120+Math.sin(k)*12+k*4}" cy="${205-k*19}" r="${10+k*2}" fill="#3c3437" opacity="${.66-k*.05}"/>`)+
 '<path fill="#fa7427" d="M99 226q-8-15 10-44l5 20 12-30q22 45 6 54Z"/><path fill="#ffdd56" d="M109 226l10-24 6 24Z"/>'
}
function side(a,i){
 let c=i?'#e84e35':'#2875df'
 return `<g transform="${i?'translate(1200) scale(-1 1)':''}">
 ${tree(20,285,1.65)}${tree(68,290,1.15)}${tree(324,272,.88)}${tree(356,267,.58)}
 <path fill="#83634c" stroke="#493e39" stroke-width="4" d="M-5 258L489 305l22 37-26 24 45 65H-5Z"/>
 <path fill="#574840" d="M350 340l88 3 15 44 7-45 42 2-24 23 43 60H360Z"/>
 <path fill="#82b944" stroke="#344632" stroke-width="5" d="M-5 244Q180 222 391 273L492 294l18 38-43 14-166-8-71 36-235 29Z"/>
 <path fill="#c9dc5c" d="M0 246Q180 226 389 276L490 296l9 22-77 7-142-13-75 32L0 360Z"/>
 ${repeat(30,k=>`<path d="M${k*73%436} ${295+k*41%41}l-5-7 8 4 4-6" fill="#77a33c"/>`)}
 <ellipse cx="183" cy="282" rx="145" ry="22" fill="#456939" opacity=".55"/>
 <g stroke="#342c32" stroke-width="4" stroke-linejoin="round">
 ${tower(181,259,1.15,c)}
 <path fill="#e4bc86" d="M93 279v-79h182v79Z"/>
 ${tower(105,281,.78,c)}${tower(255,281,.78,c)}
 <path fill="#754738" d="M152 284v-41a26 26 0 0 1 52 0v41Z"/><path d="M165 224v58m13-64v64m13-58v58"/>
 <path fill="${c}" d="M161 175h34v26l-17 10-17-10Z"/><path fill="white" stroke="none" d="M178 180l8 11-8 11-8-11Z"/>
 ${repeat(a.wall,k=>`<rect x="${285+k%2*29}" y="${282-20*Math.floor(k/2)}" width="29" height="20" rx="3" fill="#ddd1b3"/>`)}
 ${a.forge?`<path fill="#bd7440" d="M38 299v-53h68v53Z"/><path fill="${c}" d="M27 249l45-37 45 37Z"/><path fill="#ffad22" d="M56 299v-22a15 15 0 0 1 30 0v22Z"/>`:''}
 <g transform="translate(412 300)" class="engine">
 <ellipse cy="13" rx="68" ry="10" stroke="none" fill="#668c34"/>
 <path fill="#bd733b" d="M-59-17H57V0H-59ZM-33-17L0-77l34 60H18L0-50l-17 33Z"/>
 <g class="arm"><path fill="#f0ad54" d="M-63-110L45-36l-8 10-110-73Z"/><circle cx="-67" cy="-119" r="17" fill="#535568"/><path fill="#aa6035" d="M-93-115h51q-22 42-51 0Z"/></g>
 ${[-38,36].map(x=>`<circle cx="${x}" r="19" fill="#94512e"/><circle cx="${x}" r="9" fill="#f4c16d"/>`).join('')}
 <circle cy="-63" r="8" fill="#ffd782"/></g></g>${smoke(a.hp)}</g>`
}
export function board(pair){
 return `<svg viewBox="0 0 1200 400" xmlns="http://www.w3.org/2000/svg">
 <defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#78cdda"/><stop offset=".65" stop-color="#fff2bf"/></linearGradient></defs>
 <rect width="1200" height="400" fill="url(#sky)"/><circle cx="600" cy="124" r="66" fill="#fff7c5"/>
 ${[55,358,756,1030].map((x,i)=>`<path fill="#fffae1" transform="translate(${x} ${40+i%2*41})" d="M-80 0q0-17 33-14 22-52 60-17 42-6 44 19 29-5 32 12Z"/>`).join('')}
 <path fill="#7cb3ae" d="M0 250L303 67l126 105 64-54 126 111L819 47l165 153 216-90v240H0Z"/>
 <path fill="#fff8dc" d="M240 105l63-38 58 48-51-20-8 18-17-18ZM755 105l64-58 74 69-61-32-11 24-19-21Z"/>
 <path fill="#488e7b" d="M0 245L339 137l267 115 263-126 331 151v123H0Z"/>
 <path fill="#87be64" d="M0 208Q311 159 620 260Q952 142 1200 222v178H0Z"/>
 <path fill="#53bbbf" d="M565 251h70l-50 23 109 29-91 37 170 60H420l132-67 79-24-87-33Z"/>
 <path stroke="#d4f4cd" stroke-width="5" d="M567 365h49m-104 25h66m23-66h24m-43-41h19"/>
 ${repeat(9,k=>tree(360+k*24,266+k%3*5,.38+k%4*.08)+tree(840-k*24,266+k%3*5,.38+k%4*.08))}
 ${pair.map(side).join('')}</svg>`
}

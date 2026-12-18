import { readFileSync,writeFileSync } from 'node:fs'
import {board,emblem} from './art.mjs'
import {army} from './rules.mjs'
const read=file=>readFileSync(file,'utf8')
const code=['rules','captain','art','game'].map(name=>read(name+'.mjs').replace(/^import .*$/gm,'').replace(/^export /gm,'')).join('\n')
writeFileSync('Rival-Keeps.html',read('index.html').replace(/<!--app-->[\s\S]*?<!--\/app-->\n?/g,'').replace(/<script type="module" src="game.mjs"><\/script>/,()=>'<script type="module">'+code+'</script>'))
const track=(title,n)=>'<p>'+title+'</p><div>'+Array.from({length:n+1},(_,i)=>'<span>'+i+'</span>').join('')+'</div>'
const base=name=>'<section><h2>'+name+'</h2>'+track('Keep',24)+track('Wall',6)+track('Forge',5)+'</section>'
writeFileSync('Tabletop.html',`<!doctype html><meta charset="utf-8"><title>Rival Keeps • Print landscape</title>
<style>@page{size:A4 landscape;margin:9mm}body{font:1.4vw system-ui;color:#202941;margin:0}svg{display:block;width:100%}article{display:flex;gap:4%}section{width:48%}div{display:flex;flex-wrap:wrap}span{border:1px solid;width:7%;text-align:center;line-height:9mm}h2,p{margin:.2em 0}p{float:left;clear:left;width:12%}div{margin-bottom:.4em}</style>
${board([army(),army()])}<article>${base('Blue Keep')+base('Ember Keep')}</article>${track('Round',10)}`)

function pieces(red){
 const name=red?'Ember':'Blue'
 const color=red?'#a63121':'#185b99'
 const cards=[['salvo','Barrage','Add 3 power'],['vault','High arc','Bypass walls'],['mend','Masons','Restore 4 HP']]
 return `<section style="color:${color}"><h2>${name}</h2>
 <div>${['keep','wall','forge'].map(k=>`<span>${emblem(k,red)}</span>`).join('')}</div>
 ${cards.map(([key,title,description])=>`<article>${emblem(key,red)}<strong>${title}</strong>${description}<small>${name} • Single use</small></article>`).join('')}</section>`
}
writeFileSync('Pieces.html',`<!doctype html><meta charset="utf-8"><title>Rival Keeps • Pieces</title>
<style>
@page{size:A4 landscape;margin:12mm}
body{font:14px system-ui;color:#202941}
section{display:flex;align-items:center;gap:5mm;margin:7mm 0}
h2{width:24mm}article,span{border:1mm solid;box-sizing:border-box;display:block;text-align:center}
article{width:56mm;height:54mm;border-radius:4mm;padding:3mm}
span{height:9mm;width:9mm;margin:3mm;border-radius:50%}
span svg{width:100%}article svg{width:17mm}strong,small{display:block;margin:1mm}
strong{font: bold 19px Georgia}small{font-size:11px}
footer{display:flex;align-items:center}
</style><h1>Rival Keeps • Pieces</h1>
Cut along the outlines. Use the small markers for keep health, wall and forge. Play tactics face down and discard after revealing.
${pieces(false)}${pieces(true)}
<footer><span>${emblem('round')}</span>Round marker　 •　 Print both sheets at 100% scale.</footer>`)

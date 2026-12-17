import { readFileSync,writeFileSync } from 'node:fs'
import {board} from './art.mjs'
import {army} from './rules.mjs'
const read=file=>readFileSync(file,'utf8')
const code=['rules','art','game'].map(name=>read(name+'.mjs').replace(/^import .*$/gm,'').replace(/^export /gm,'')).join('\n')
writeFileSync('Rival-Keeps.html',read('index.html').replace(/<script type="module" src="game.mjs"><\/script>/,()=>'<script type="module">'+code+'</script>'))
const track=(title,n)=>'<p>'+title+'</p><div>'+Array.from({length:n+1},(_,i)=>'<span>'+i+'</span>').join('')+'</div>'
const base=name=>'<section><h2>'+name+'</h2>'+track('Keep',24)+track('Wall',6)+track('Forge',5)+'</section>'
writeFileSync('Tabletop.html',`<!doctype html><meta charset="utf-8"><title>Rival Keeps • Print landscape</title>
<style>@page{size:landscape;margin:9mm}body{font:1.4vw system-ui;color:#202941;margin:0}svg{display:block;width:100%}article{display:flex;gap:4%}section{width:48%}div{display:flex;flex-wrap:wrap}span{border:1px solid;width:7%;text-align:center;line-height:1.7}h2,p{margin:.2em 0}p{float:left;clear:left;width:12%}div{margin-bottom:.4em}</style>
${board([army(),army()])}<article>${base('Blue Keep')+base('Ember Keep')}</article>${track('Round',10)}`)

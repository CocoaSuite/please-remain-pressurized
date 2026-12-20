// Bundle these four ES modules into one offline, double-clickable HTML file.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
const read=file=>readFileSync(new URL(file,import.meta.url),'utf8')
const source=['station','view','link','game'].map(name=>
  read('src/'+name+'.js').replace(/^import .*$/gm,'').replace(/^export /gm,'')
).join('\n')
const page=read('index.html')
  .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('style.css')+'</style>')
  .replace('<script type="module" src="src/game.js"></script>',()=>'<script>\n(()=>{\n"use strict";\n'+source+'\n})()\n</script>')
mkdirSync('dist',{recursive:true})
writeFileSync('dist/Please-Remain-Pressurized.html',page)

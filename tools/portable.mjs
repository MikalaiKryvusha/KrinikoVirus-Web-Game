import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'

const load = name => readFileSync('web/'+name,'utf8')
const script=['ai','match','paint','text','music','main'].map(name=>
  load(name+'.js').replace(/^import .*$/gm,'').replace(/^export /gm,'')
).join('\n\n')
const page=load('index.html')
  .replace('src="icon.svg"','src="data:image/svg+xml,'+encodeURIComponent(load('icon.svg'))+'"')
  .replace('href="icon.svg"','href="data:image/svg+xml,'+encodeURIComponent(load('icon.svg'))+'"')
  .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+load('style.css')+'</style>')
  .replace('<script type="module" src="main.js"></script>',()=>'<script type="module">'+script+'</script>')
mkdirSync('dist',{recursive:true})
writeFileSync('dist/KrinikoVirus.html',page)
console.log('Portable game written to dist/KrinikoVirus.html')

// Show the looks of carried boosts with the real sprites, movement and colours
// on one page. New proposals go through own() or into the list of looks.
//   node design/auras/build.mjs      writes dist/instagram/boosts/index.html
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
const strip=file=>readFileSync(file,'utf8').replace(/^import .*$/gm,'').replace(/^export /gm,'')
const modules=['boostrules','skills','objectives','strategy','mind','ai','match','boostart','blast','auras','swarm','paint'].map(name=>strip('web/'+name+'.js'))
mkdirSync('dist/instagram/boosts',{recursive:true})
const out='dist/instagram/boosts/index.html'
writeFileSync(out,readFileSync('design/auras/index.html','utf8').replace('//MODULES',()=>modules.join('\n\n')))
console.log(out)

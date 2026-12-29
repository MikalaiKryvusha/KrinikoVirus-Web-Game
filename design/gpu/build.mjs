// A page that measures how many viruses a device draws at 60 frames a second,
// one Canvas 2D command per virus against one instanced WebGL 2 call.
//   node design/gpu/build.mjs      writes dist/instagram/gpu/index.html
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
const strip=file=>readFileSync(file,'utf8').replace(/^import .*$/gm,'').replace(/^export /gm,'')
const modules=['boostrules','skills','objectives','strategy','mind','ai','match','boostart','blast','auras','swarm','paint'].map(name=>strip('web/'+name+'.js'))
mkdirSync('dist/instagram/gpu',{recursive:true})
writeFileSync('dist/instagram/gpu/index.html',readFileSync('design/gpu/index.html','utf8').replace('//MODULES',()=>modules.join('\n\n')))
console.log('dist/instagram/gpu/index.html')

// Put the current game on the owner's private page, dist/instagram/play/.
//   node tools/preview.mjs
// Separate files, as on the public site. The offline build holds all music in
// one file of 50 MB and starts only when the whole of it has arrived, over a
// slow link that was an endless loading screen (29 December 2026, 21:16).
import {cpSync,readFileSync,writeFileSync} from 'node:fs'
import {syncVersion} from './version.mjs'
const {version,number}=syncVersion(),out='dist/instagram/play/'
cpSync('web',out,{recursive:true})
// The public key changes with each release. Here every build needs its own, or
// a browser would mix files of two builds.
const page=readFileSync('web/index.html','utf8'),key='?v='+version
if(!page.includes('main.js'+key))throw Error('web/index.html has no key '+key)
writeFileSync(out+'index.html',page.replaceAll(key,key+'.'+number))
console.log(out,version+' ('+number+')')

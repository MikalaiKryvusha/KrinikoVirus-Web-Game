// Render the proposed sounds in Chromium and build the listening page.
//   node design/sounds/build.mjs [kind,kind]   writes dist/instagram/sounds/
//   node design/sounds/build.mjs --game        renders missing chosen ones into web/sounds/
// The films of the blasts come from design/blasts/record.mjs.
import {createRequire} from 'node:module'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {pickupSounds} from '../../web/sounds.js'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const strip=file=>readFileSync(file,'utf8').replace(/^import .*$/gm,'').replace(/^export /gm,'')
const out='dist/instagram/sounds/',game=process.argv.includes('--game'),chosen=Object.values(pickupSounds).flat(),only=game?null:process.argv[2]?.split(','),ORDER=['biobomb','wave','berserk','immunity','rush','reserve','fertility','budding','phobia']
mkdirSync(out,{recursive:true})
const browser=await chromium.launch()
try{
  const p=await browser.newPage(),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.setContent('<script type="module">'+strip('design/sounds/kit.js')+strip('design/sounds/sounds.js')+';Object.assign(window,{sounds,render})</script>')
  const list=await p.evaluate(order=>order.map(kind=>({kind,name:sounds[kind].name,film:sounds[kind].film,variants:sounds[kind].variants.map(({no,name,says},i)=>({no:no??i+1,name,says}))})),ORDER)
  // Once every variant of a kind is in the game, the owner has decided.
  for(const s of list){for(const v of s.variants)v.game=chosen.includes(s.kind+'-'+v.no);s.approved=s.variants.every(v=>v.game)}
  const jobs=list.flatMap(({kind,variants})=>variants.map((_,i)=>[kind,i])).filter(([kind])=>!only||only.includes(kind))
  for(const [kind,i] of jobs){
    const {no,name}=list.find(s=>s.kind===kind).variants[i]
    // An approved file stays as it was heard. Delete it to render it anew.
    if(game&&(!chosen.includes(kind+'-'+no)||existsSync('web/sounds/'+kind+'-'+no+'.mp3')))continue
    const {data,seconds,bad}=await p.evaluate(async([kind,i])=>{
      // Leave the codec some room above the peaks.
      const b=await render(sounds[kind].variants[i],sounds[kind].light),l=b.getChannelData(0),r=b.getChannelData(1),pcm=new Int16Array(2*b.length)
      let bad=0,text=''
      for(let j=0;j<b.length;j++){if(!Number.isFinite(l[j]+r[j]))bad++;pcm[2*j]=27000*l[j];pcm[2*j+1]=27000*r[j]}
      const bytes=new Uint8Array(pcm.buffer)
      for(let j=0;j<bytes.length;j+=32768)text+=String.fromCharCode(...bytes.subarray(j,j+32768))
      return {data:btoa(text),seconds:b.duration,bad}
    },[kind,i])
    if(bad)throw Error(kind+' '+(i+1)+' has broken samples')
    const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','s16le','-ar','48000','-ac','2','-i','-',...game?['-c:a','libmp3lame','-b:a','160k','web/sounds/'+kind+'-'+no+'.mp3']:['-c:a','aac','-b:a','192k','-movflags','+faststart',out+kind+'-'+no+'.m4a']],{stdio:['pipe','inherit','inherit']})
    ff.stdin.end(Buffer.from(data,'base64'))
    if((await once(ff,'close'))[0])throw Error('ffmpeg')
    console.log(kind+'-'+no,name,seconds.toFixed(1)+' s')
  }
  if(errors.length)throw Error(errors.join('\n'))
  if(!game)writeFileSync(out+'index.html',readFileSync('design/sounds/index.html','utf8').replace('//MODULES',()=>strip('web/boostart.js')).replace('/*LIST*/null',()=>JSON.stringify(list)).replace('/*STAMP*/0',()=>Date.now()))
  console.log(game?'web/sounds/':out+'index.html')
}finally{await browser.close()}

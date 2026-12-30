// Film the two trailers of plan 27, Russian and English, from one performance.
//   node design/trailer/render.mjs --stills [shot …]   boards of single frames in .work/film301/
//   node design/trailer/render.mjs [shot …]            films the shots, then joins and encodes everything
//   node design/trailer/render.mjs --join              only joins, mixes the sound and encodes
// Every shot has a page of its own, so four of them are filmed at once.
import {createRequire} from 'node:module'
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join,dirname} from 'node:path'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {serve} from '../../tools/serve.mjs'
import {gameBuild} from '../../web/version.js'
import {FPS,LENGTH,SIZE,SONG,HITS,BOOSTS,litAt,shots,shot} from './cut.mjs'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const QR=require(join(dirname(process.execPath),'node_modules/npm/node_modules/qrcode-terminal/vendor/QRCode'))
const repo='https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game',languages=['ru','en'],RATE='7M'
const flags=process.argv.slice(2).filter(a=>a.startsWith('--')),names=process.argv.slice(2).filter(a=>!a.startsWith('--'))
const stills=flags.includes('--stills'),joinOnly=flags.includes('--join')
const work='.work/film301/',out='dist/instagram/3.0.1/'
mkdirSync(work,{recursive:true});mkdirSync(out,{recursive:true})
const ff=args=>execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y',...args],{windowsHide:true,maxBuffer:64e6})
const part=(name,lang)=>work+name+'-'+lang+'.mkv'

async function film(){
  // The bars around the record move with a small spectrum of the song.
  const pcm=ff(['-ss',String(SONG.start),'-i',SONG.file,'-t',String(LENGTH),'-ar','12000','-ac','1','-f','f32le','-'])
  const samples=new Float32Array(pcm.buffer,pcm.byteOffset,Math.floor(pcm.length/4))
  const levels=frame=>Array.from({length:32},(_,i)=>{
    const freq=50*Math.pow(100,i/31)
    let re=0,im=0
    for(let n=0;n<800;n++){
      const v=(samples[Math.round(frame*12000/FPS)+n-400]||0)*(.5-.5*Math.cos(n*Math.PI/400)),a=n*freq*Math.PI/6000
      re+=v*Math.cos(a);im+=v*Math.sin(a)
    }
    return Math.max(.02,Math.min(1,Math.log1p(Math.hypot(re,im)*.7)/3.2))
  })
  const code=new QR(-1,0)
  code.addData(repo);code.make()
  const moments=JSON.parse(readFileSync('design/trailer/moments.json','utf8'))
  const server=await serve(),browser=await chromium.launch()
  // Two pairs of shots share one running battle.
  const jobs=[['zone','mind'],['online','devices'],...shots.map(s=>[s.name]).filter(([n])=>!['zone','mind','online','devices'].includes(n))]
    .filter(job=>!names.length||job.some(n=>names.includes(n)))
  // The heaviest first, so that nobody waits at the end.
  jobs.sort((a,b)=>Number(b[0]==='boosts')-Number(a[0]==='boosts'))
  async function camera(){
    const page=await browser.newPage({viewport:{width:SIZE[0],height:SIZE[1]}})
    page.setDefaultTimeout(120000)
    page.on('pageerror',e=>console.log('ERR',e.message))
    for(const name of ['studio.js','cut.mjs'])await page.route('**/'+name,r=>r.fulfill({contentType:'text/javascript',body:readFileSync('design/trailer/'+name,'utf8')}))
    await page.route('**/film.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><body></body>'}))
    await page.goto('http://127.0.0.1:'+server.address().port+'/film.html')
    await page.evaluate(async set=>{window.take=await (await import('./studio.js')).studio(set)},{moments,modules:code.modules,version:'3.0.1',repo})
    return page
  }
  async function shoot(job){
    const page=await camera()
    for(const s of job.map(shot)){
      const began=Date.now(),picks=stills?[0,.12,.3,.45,.6,.75,.9,1].map(v=>Math.min(s.to-1,Math.round(s.from+v*(s.to-s.from)))):null
      if(HITS[s.name]&&picks)picks.push(...[6,20,45,80].map(v=>HITS[s.name]+v).filter(f=>f<s.to))
      const coders=stills?[]:languages.map(lang=>{
        const proc=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate',String(FPS),'-c:v','mjpeg','-i','pipe:0',
          '-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-preset','ultrafast','-qp','7','-threads','2',part(s.name,lang)],{stdio:['pipe','ignore','inherit'],windowsHide:true})
        return {proc,done:once(proc,'exit')}
      })
      for(let frame=s.from;frame<s.to;frame++){
        const wanted=!picks||picks.includes(frame)
        const pictures=await page.evaluate(a=>window.take(...a),[s.name,frame,s.name==='music'?levels(frame):[],wanted])
        if(!wanted)continue
        for(const [i,data] of pictures.entries()){
          const bytes=Buffer.from(data,'base64')
          if(stills)writeFileSync(work+s.name+'-'+languages[i]+'-'+String(frame).padStart(4,'0')+'.jpg',bytes)
          else if(!coders[i].proc.stdin.write(bytes))await once(coders[i].proc.stdin,'drain')
        }
      }
      for(const {proc} of coders)proc.stdin.end()
      for(const {done} of coders)if((await done)[0]!==0)throw Error('ffmpeg '+s.name)
      if(stills)execFileSync('magick',['montage',...[...new Set(picks)].sort((a,b)=>a-b).map(f=>work+s.name+'-ru-'+String(f).padStart(4,'0')+'.jpg'),'-tile','6x','-geometry','300x533+3+3','-background','#122136',work+'board-'+s.name+'.jpg'],{windowsHide:true})
      console.log(s.name,s.to-s.from,'frames',((Date.now()-began)/1000).toFixed(1)+' s')
    }
    await page.close()
  }
  try{
    await Promise.all(Array.from({length:4},async()=>{while(jobs.length)await shoot(jobs.shift())}))
  }finally{await browser.close();server.close()}
}

// The song sits a little lower while the game itself is heard.
function sound(){
  const at=frame=>frame/FPS,hits=[['biobomb-11',at(HITS.bomb),1],['wave-4',at(HITS.push),1]]
  const lights=BOOSTS.map((kind,i)=>[{rush:'rush-13',immunity:'immunity-19',berserk:'berserk-6',reserve:'reserve-5',fertility:'fertility-9',budding:'budding-4',phobia:'phobia-17'}[kind],at(litAt(i)),{budding:1.1,fertility:.9}[kind]??.72])
  const all=[...hits,...lights],show=shot('boosts')
  const duck=hits.map(([,t])=>`(1-.6*gte(t,${t.toFixed(4)})*exp(-max(0,t-${t.toFixed(4)})/1.2))`).join('*')+
    `*(1-.38*min(1,max(0,(t-${at(show.from).toFixed(3)})/.2))*min(1,max(0,(${at(show.to).toFixed(3)}-t)/.5)))`
  const inputs=['-ss',String(SONG.start),'-t',String(LENGTH),'-i',SONG.file,...all.flatMap(([name])=>['-i','web/sounds/'+name+'.mp3'])]
  // Two windows stand side by side, so do their voices.
  const pan=i=>i<2?0:i%2?.35:-.35
  const graph=[`[0:a]aresample=48000,volume=-5dB,volume='${duck}':eval=frame[song]`,
    ...all.map(([,t,gain],i)=>`[${i+1}:a]aresample=48000,aformat=channel_layouts=stereo,stereotools=balance_out=${pan(i)},volume=${gain},adelay=${Math.round(t*1000)}:all=1,apad=whole_dur=${LENGTH}[s${i}]`),
    `[song]${all.map((_,i)=>`[s${i}]`).join('')}amix=inputs=${all.length+1}:normalize=0:duration=first,alimiter=limit=.89:level=0,afade=t=in:st=0:d=0.1,afade=t=out:st=${LENGTH-1.4}:d=1.4[mix]`].join(';')
  ff([...inputs,'-filter_complex',graph,'-map','[mix]','-t',String(LENGTH),'-ar','48000','-c:a','pcm_s16le',work+'sound.wav'])
}
function encode(){
  sound()
  for(const lang of languages){
    for(const s of shots)if(!existsSync(part(s.name,lang)))throw Error('Film '+s.name+' first')
    writeFileSync(work+lang+'.txt',shots.map(s=>"file '"+s.name+'-'+lang+".mkv'").join('\n')+'\n')
  }
  return Promise.all(languages.map(async lang=>{
    const video=['-c:v','libx264','-preset','slow','-profile:v','high','-level:v','4.2','-b:v',RATE,'-maxrate','10M','-bufsize','14M','-g',String(2*FPS),'-pix_fmt','yuv420p',
      '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv','-passlogfile',work+'pass-'+lang]
    const run=async args=>{const proc=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y',...args],{stdio:['ignore','inherit','inherit'],windowsHide:true});if((await once(proc,'exit'))[0])throw Error('ffmpeg '+lang)}
    const list=['-f','concat','-safe','0','-i',work+lang+'.txt']
    await run([...list,...video,'-pass','1','-an','-f','null','-'])
    await run([...list,'-i',work+'sound.wav','-map','0:v','-map','1:a',...video,'-pass','2','-c:a','aac','-b:a','192k','-metadata','title=Krinik-O-Virus 3.0.1 | '+lang.toUpperCase(),'-metadata','comment='+repo,'-movflags','+faststart',out+'krinik-o-virus-'+lang+'.mp4'])
    // The cover is the bomb in full flame.
    ff(['-ss',String((HITS.bomb+14)/FPS),'-i',out+'krinik-o-virus-'+lang+'.mp4','-frames:v','1','-q:v','2',out+'krinik-o-virus-'+lang+'.jpg'])
    console.log(out+'krinik-o-virus-'+lang+'.mp4')
  }))
}
console.log('Game build',gameBuild.number)
if(!joinOnly)await film()
if(!stills)await encode()

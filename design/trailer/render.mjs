// Run from the repository root. --preview renders proof frames and no video.
// [TESTED: 2026-12-29 · both encodes in testcases/reports/2026-12-29_210.md]
import {createRequire} from 'node:module'
import {mkdirSync,writeFileSync} from 'node:fs'
import {join,dirname} from 'node:path'
import {spawn,execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {serve} from '../../tools/serve.mjs'
import {gameBuild} from '../../web/version.js'
import {studio} from './film.mjs'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const QR=require(join(dirname(process.execPath),'node_modules/npm/node_modules/qrcode-terminal/vendor/QRCode'))
const repo='https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game'
const qr=new QR(-1,0)
qr.addData(repo);qr.make()
const root='dist/instagram/2.1.0',proof='.work/promo210'
mkdirSync(root,{recursive:true});mkdirSync(proof,{recursive:true})
const song='web/music/pathogen_protocol.mp3',start=98.571429
const preview=process.argv.includes('--preview')
const languages=['ru','en']
const ff=(args)=>execFileSync('ffmpeg',['-hide_banner','-loglevel','error',...args],{windowsHide:true,maxBuffer:16000000})
// A small spectrum for the moving record. Samples come only from the owner's song.
const pcm=ff(['-ss',String(start),'-i',song,'-t','60','-ar','12000','-ac','1','-f','f32le','-'])
const samples=new Float32Array(pcm.buffer,pcm.byteOffset,Math.floor(pcm.length/4))
function meter(frame){
  if(frame<1100||frame>1240)return []
  return Array.from({length:32},(_,i)=>{
    const freq=50*Math.pow(100,i/31)
    let re=0,im=0
    for(let n=0;n<800;n++){
      const v=samples[frame*400+n-400]*(.5-.5*Math.cos(n*Math.PI/400))
      const a=n*freq*Math.PI/6000
      re+=v*Math.cos(a);im+=v*Math.sin(a)
    }
    return Math.max(.02,Math.min(1,Math.log1p(Math.hypot(re,im)*.7)/3.2))
  })
}
const server=await serve()
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:1080,height:1920}})
const encoders=[]
try{
  await page.route('**/studio.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><body></body>'}))
  await page.goto('http://127.0.0.1:'+server.address().port+'/studio.html')
  await page.evaluate(studio,{repo,modules:qr.modules,version:gameBuild.version})
  if(!preview)for(const lang of languages){
    const args=['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','pipe:0',
      '-ss',String(start),'-i',song,'-map','0:v','-map','1:a','-t','60',
      '-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
      '-c:v','libx264','-preset','veryfast','-threads','5','-profile:v','high','-level:v','4.1','-b:v','8M','-minrate','8M','-maxrate','8M',
      '-bufsize','16M','-x264-params','nal-hrd=cbr:force-cfr=1:filler=1','-g','60','-r','30',
      '-af','volume=-4dB,afade=t=in:st=0:d=0.11,afade=t=out:st=58.6:d=1.4','-c:a','aac','-b:a','192k','-ac','2','-ar','48000',
      '-metadata','title=Krinik-O-Virus '+gameBuild.version+' | '+lang.toUpperCase(),'-metadata','comment='+repo,
      '-movflags','+faststart',root+'/krinik-o-virus-'+lang+'.mp4']
    const proc=spawn('ffmpeg',args,{stdio:['pipe','ignore','inherit'],windowsHide:true})
    encoders.push({proc,done:once(proc,'exit')})
  }
  const frames=preview?[0,72,151,209,274,313,387,475,524,618,710,807,922,1047,1147,1282,1455,1586,1742]:Array.from({length:1800},(_,i)=>i)
  const epoch=Date.now()
  for(const frame of frames){
    const images=await page.evaluate(([i,v])=>window.render(i,v),[frame,meter(frame)])
    for(const [index,data] of images.entries()){
      const b=Buffer.from(data,'base64'),lang=languages[index]
      if(preview)writeFileSync(proof+'/'+lang+frame+'.jpg',b)
      else{
        if(frame===72)writeFileSync(root+'/krinik-o-virus-'+lang+'.jpg',b)
        const stream=encoders[index].proc.stdin
        if(!stream.write(b))await once(stream,'drain')
      }
    }
    if(frame%120===0||preview)console.log(frame,((Date.now()-epoch)/1000).toFixed(2))
  }
  for(const e of encoders)e.proc.stdin.end()
  for(const e of encoders)if((await e.done)[0]!==0)throw Error('FFmpeg failed')
  if(preview)for(const lang of languages){
    execFileSync('magick',['montage',...frames.map(f=>proof+'/'+lang+f+'.jpg'),'-tile','5x4','-geometry','245x435+2+2','-background','#122136',proof+'/'+lang+'-board.jpg'],{windowsHide:true})
  }
}finally{
  for(const {proc} of encoders)if(proc.exitCode===null)proc.kill()
  await browser.close();server.close()
}

// Render the actual README button assets at the source and mobile sizes.
// Check the outline, clipping and ink separately from the page alignment.
import {createRequire} from 'node:module'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const browser=await chromium.launch()
try{
  const page=await browser.newPage({viewport:{width:520,height:260}})
  await page.setContent('<style>body{margin:0;background:#16181b}img{display:block;margin:auto}</style>')
  const readme=readFileSync('README.md','utf8')
  for(const width of [520,460,328]){
    await page.evaluate(()=>document.querySelectorAll('img').forEach(el=>el.remove()))
    for(const lang of ['en','ru']){
      const file='design/play-'+lang+'.svg'
      assert.ok(readme.includes('?lang='+lang+'"><img src="'+file+'"'))
      const src='data:image/svg+xml;base64,'+readFileSync(file).toString('base64')
      const result=await page.evaluate(async({src,width})=>{
        const img=new Image()
        img.src=src;img.width=width
        document.body.append(img)
        await img.decode()
        const canvas=document.createElement('canvas')
        canvas.width=width;canvas.height=img.height
        const c=canvas.getContext('2d',{willReadFrequently:true})
        c.drawImage(img,0,0,width,img.height)
        const h=canvas.height
        const pixels=c.getImageData(0,0,width,h).data
        let x1=width,y1=h,x2=0,y2=0
        for(let y=Math.floor(h*.2);y<h*.8;y++)for(let x=width*.18|0;x<width*.82;x++){
          if(pixels[(y*width+x)*4+1]>90)continue
          x1=Math.min(x,x1);x2=Math.max(x,x2);y1=Math.min(y,y1);y2=Math.max(y,y2)
        }
        const gap=(x,y,dx,dy)=>{
          let edge
          for(let n=0;n<h/2;n++){
            const pos=((y+n*dy)*width+x+n*dx)*4
            if(pixels[pos+3]>127)edge??=n
            if(pixels[pos+1]>165 && pixels[pos+3]>127)return n-edge
          }
          throw Error('Missing button face')
        }
        return {rim:[gap(0,h>>1,1,0),gap(width-1,h>>1,-1,0),gap(width>>1,0,0,1),gap(width>>1,h-1,0,-1)],
          ink:[x1,x2,y1,y2],centre:[(x1+x2+1-width)/2,(y1+y2+1-h)/2]}
      },{src,width})
      console.log(lang,width,result)
      assert.ok(Math.max(...result.rim)-Math.min(...result.rim)<=1,'uniform border')
      assert.ok(result.ink[1]-result.ink[0]>width*.27 && result.ink[3]-result.ink[2]>width*.065)
      assert.ok(result.centre.every(n=>Math.abs(n)<=2),'centred play icon and caption')
    }
    if(process.argv.includes('--capture'))await page.screenshot({path:'.work/play-'+width+'.png'})
  }
}finally{await browser.close()}

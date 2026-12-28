import { createRequire } from 'node:module'
import { writeFile } from 'node:fs/promises'
import { serve } from './serve.mjs'

const require=createRequire(import.meta.url)
const { chromium }=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const server=await serve()
const browser=await chromium.launch()
try {
  const page=await browser.newPage()
  await page.goto('http://127.0.0.1:'+server.address().port+'/')
  const cover=await page.evaluate(async()=>{
    const {backdrop,paintMenu,prepareTexture}=await import('./paint.js')
    prepareTexture()
    const el=document.createElement('canvas')
    el.width=1800;el.height=580
    const c=el.getContext('2d')
    paintMenu(c,backdrop(el.width,el.height,true),0)
    c.font='900 140px "Segoe UI",sans-serif'
    c.letterSpacing='-7px'
    const left=900-c.measureText('Krinik-O-Virus').width/2
    c.fillStyle='#f6ffff'
    c.fillText('Krinik-',left,342)
    c.fillStyle='#65ffe2'
    c.fillText('O-Virus',left+c.measureText('Krinik-').width,342)
    return el.toDataURL('image/webp',.94).split(',')[1]
  })
  await writeFile('design/cover.webp',Buffer.from(cover,'base64'))
} finally {
  await browser.close()
  server.close()
}

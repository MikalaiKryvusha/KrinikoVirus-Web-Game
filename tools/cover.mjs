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
    const {backdrop}=await import('./paint.js')
    const el=backdrop(1800,580,true)
    const c=el.getContext('2d')
    c.font='900 154px "Segoe UI",sans-serif'
    c.letterSpacing='-7px'
    const left=900-c.measureText('KrinikoVirus').width/2
    c.fillStyle='#f6ffff'
    c.fillText('Kriniko',left,342)
    c.fillStyle='#65ffe2'
    c.fillText('Virus',left+c.measureText('Kriniko').width,342)
    return el.toDataURL('image/webp',.94).split(',')[1]
  })
  await writeFile('design/cover.webp',Buffer.from(cover,'base64'))
} finally {
  await browser.close()
  server.close()
}

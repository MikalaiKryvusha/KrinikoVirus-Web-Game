// Builds everything a browser, a phone or a social network shows about the
// game outside the game: icons, the link card, install screenshots, one
// manifest per language and the site map. Run `npm run site` after changing
// the art, a slogan, a description or the list of languages.
import { createRequire } from 'node:module'
import { mkdir, writeFile } from 'node:fs/promises'
import { serve } from './serve.mjs'
import { strings, languageNames } from '../web/text.js'
import { publicSite, shots } from './site-data.mjs'

const require=createRequire(import.meta.url)
const { chromium }=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
await mkdir('web/site',{recursive:true})
const save=(name,data)=>writeFile('web/'+name,typeof data==='string'&&!name.endsWith('.svg')&&!/\.(webmanifest|xml)$/.test(name)?Buffer.from(data,'base64'):data)

// The turquoise virus of the menu, redrawn for small sizes. Fewer and thicker
// spikes and a bold helix stay readable in a browser tab.
function vectorIcon(){
  const teal='#4fffe1',shade='#0e6d74',n=11,round=v=>Math.round(v*100)/100
  let spikes=''
  for(let i=0;i<n;i++){
    const a=i*2*Math.PI/n+.12,[c,s]=[Math.cos(a),Math.sin(a)]
    spikes+=`<path d="M${round(19*c)} ${round(19*s)}L${round(27*c)} ${round(27*s)}"/>`
  }
  let balls=''
  for(let i=0;i<n;i++){
    const a=i*2*Math.PI/n+.12
    balls+=`<circle cx="${round(27.6*Math.cos(a))}" cy="${round(27.6*Math.sin(a))}" r="3.1"/>`
  }
  const strand=k=>'M'+Array.from({length:25},(_,i)=>{const x=-14.4+i*1.2;return round(x)+' '+round(5.4*Math.sin((i/24)*2.1*Math.PI+k*Math.PI))}).join('L')
  const rungs=[-9.6,-4.6,4.6,9.6].map(x=>{const y=5.4*Math.sin((x+14.4)/28.8*2.1*Math.PI);return `M${x} ${round(-y)}V${round(y)}`}).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-32 -32 64 64">
<defs><radialGradient id="g" cx="-.33" cy="-.43" r="1.1" gradientUnits="objectBoundingBox" gradientTransform="translate(.5 .5) scale(.7)"><stop offset="0" stop-color="${teal}"/><stop offset=".34" stop-color="${shade}"/><stop offset=".78" stop-color="#041127"/><stop offset="1" stop-color="${shade}"/></radialGradient></defs>
<g stroke="${shade}" stroke-width="4.6">${spikes}</g><g fill="${teal}" stroke="#d6fffa" stroke-width=".8">${balls}</g>
<circle r="20.4" fill="url(#g)" stroke="${teal}" stroke-width="2.2"/>
<g transform="rotate(-26)" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${rungs}" stroke="${teal}" stroke-opacity=".55" stroke-width="1.6"/><path d="${strand(0)}" stroke="#f2fffd" stroke-width="3"/><path d="${strand(1)}" stroke="${teal}" stroke-width="3"/></g>
</svg>
`
}

const server=await serve(),browser=await chromium.launch()
const origin='http://127.0.0.1:'+server.address().port+'/'
try{
  await save('icon.svg',vectorIcon())
  const page=await browser.newPage({viewport:{width:1280,height:720}})
  await page.goto(origin+'?lang=en')
  await page.waitForSelector('#play')
  // Large icons use the artwork of the menu itself.
  const drawn=await page.evaluate(async({names})=>{
    const {art,backdrop,paintMenu,prepareTexture}=await import('./paint.js')
    prepareTexture()
    const canvas=(w,h=w)=>{const el=document.createElement('canvas');el.width=w;el.height=h;return el}
    const icon=(size,share,round)=>{
      const el=canvas(size),c=el.getContext('2d')
      if(round!==null){
        c.beginPath();c.roundRect(0,0,size,size,round*size);c.clip()
        const g=c.createRadialGradient(size*.3,size*.75,0,size*.5,size*.5,size*.8)
        g.addColorStop(0,'#0b4a55');g.addColorStop(.55,'#071d2e');g.addColorStop(1,'#040d1b')
        c.fillStyle=g;c.fillRect(0,0,size,size)
      }
      c.imageSmoothingQuality='high'
      const d=size*share
      c.drawImage(art[0],(size-d)/2,(size-d)/2,d,d)
      return el.toDataURL('image/png').split(',')[1]
    }
    const card=canvas(1200,630),c=card.getContext('2d')
    paintMenu(c,backdrop(1200,630,true),0)
    const veil=c.createRadialGradient(600,315,60,600,315,560)
    veil.addColorStop(0,'#040c1ac8');veil.addColorStop(.6,'#040c1a70');veil.addColorStop(1,'#040c1a00')
    c.fillStyle=veil;c.fillRect(0,0,1200,630)
    c.textBaseline='alphabetic'
    c.font='900 116px "Segoe UI",sans-serif';c.letterSpacing='-5px'
    const left=600-c.measureText('Krinik-O-Virus').width/2
    c.shadowColor='#000a';c.shadowBlur=26
    c.fillStyle='#f6ffff';c.fillText('Krinik-',left,322)
    c.fillStyle='#65ffe2';c.fillText('O-Virus',left+c.measureText('Krinik-').width,322)
    c.letterSpacing='0px';c.font='600 38px "Segoe UI",sans-serif';c.textAlign='center'
    c.fillStyle='#dcebf5';c.fillText(names.slogan,600,392)
    return {small:icon(96,1.44,null),mid:icon(192,1.32,.22),big:icon(512,1.32,.22),mask:icon(512,1.12,0),apple:icon(180,1.24,0),
      card:card.toDataURL('image/jpeg',.86).split(',')[1]}
  },{names:{slogan:publicSite.slogan}})
  await save('site/icon-96.png',drawn.small)
  await save('site/icon-192.png',drawn.mid)
  await save('site/icon-512.png',drawn.big)
  await save('site/icon-maskable.png',drawn.mask)
  await save('site/apple-touch.png',drawn.apple)
  await save('site/card.jpg',drawn.card)
  await page.close()

  // Install screenshots come from real matches between computer players.
  for(const [name,{width,height,mode,seconds,seats}] of Object.entries(shots)){
    const p=await browser.newPage({viewport:{width:width/2,height:height/2},deviceScaleFactor:2,locale:'en-US',reducedMotion:'reduce'})
    await p.addInitScript(()=>{localStorage.setItem('kv.musicPaused','yes');localStorage.setItem('kv.boosts','on')})
    await p.route('**/match.js*',async route=>{
      const source=await (await route.fetch()).text()
      await route.fulfill({contentType:'text/javascript',body:source.replace('const m={w,h,capacity:CAP','const m=globalThis.match={w,h,capacity:CAP')})
    })
    await p.goto(origin+'?lang=en')
    await p.click('#play');await p.click('#'+mode)
    for(let i=0;i<seats;i++)await p.selectOption('#slot'+i,'ai')
    await p.evaluate(()=>{window.realNow=Date.now;Date.now=()=>20261229})
    await p.click('#begin');await p.evaluate(()=>{Date.now=window.realNow})
    await p.click('#action')
    await p.evaluate(async seconds=>{
      const {step,STEP}=await import('./match.js')
      while(match.ticks<seconds/STEP&&match.winner===null)step(match)
    },seconds)
    await p.waitForTimeout(700)
    await writeFile('web/site/'+name+'.jpg',await p.screenshot({type:'jpeg',quality:84}))
    await p.close()
  }
}finally{
  await browser.close()
  server.close()
}

const icons=[
  {src:'icon-192.png',sizes:'192x192',type:'image/png',purpose:'any'},
  {src:'icon-512.png',sizes:'512x512',type:'image/png',purpose:'any'},
  {src:'icon-maskable.png',sizes:'512x512',type:'image/png',purpose:'maskable'},
  {src:'../icon.svg',sizes:'any',type:'image/svg+xml',purpose:'any'}
]
for(const lang of Object.keys(languageNames)){
  const t=strings[lang]
  await save('site/'+lang+'.webmanifest',JSON.stringify({
    id:publicSite.path,name:publicSite.name,short_name:'O-Virus',description:t.about,
    lang,dir:lang==='ar'?'rtl':'ltr',
    start_url:'../',scope:'../',display:'fullscreen',display_override:['fullscreen','standalone'],orientation:'landscape',
    background_color:'#040b17',theme_color:'#04111e',categories:['games','strategy','entertainment'],
    icons,
    // Browsers show the wide pictures on a computer and the others on a phone.
    screenshots:Object.entries(shots).map(([name,{width,height,mode,wide}])=>({src:name+'.jpg',sizes:width+'x'+height,type:'image/jpeg',
      ...(wide?{form_factor:'wide'}:{form_factor:'narrow'}),label:publicSite.name+' · '+t[mode==='growth'?'growthMode':mode]})),
    shortcuts:[{name:t.play,url:'../',icons:[icons[0]]}]
  },null,1)+'\n')
}
const address=lang=>publicSite.url+(lang?'?lang='+lang:'')
const links=['<xhtml:link rel="alternate" hreflang="x-default" href="'+address()+'"/>',
  ...Object.keys(languageNames).map(lang=>'<xhtml:link rel="alternate" hreflang="'+lang+'" href="'+address(lang)+'"/>')].join('\n  ')
await save('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'+
  [null,...Object.keys(languageNames)].map(lang=>'<url><loc>'+address(lang)+'</loc>\n  '+links+'\n</url>').join('\n')+'\n</urlset>\n')
console.log('Icons, card,',Object.keys(shots).length,'screenshots,',Object.keys(languageNames).length,'manifests and the site map written to web/')

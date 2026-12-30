// Ask Chromium whether the page can be installed, and read the head the way
// a crawler that runs scripts does. The offline file must stay free of tags
// that need a server.
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {serve} from '../tools/serve.mjs'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const live=process.argv.includes('--public')?'https://mikalaikryvusha.github.io/KrinikoVirus-Web-Game/':null
const server=live?null:await serve(),browser=await chromium.launch()
const origin=live??'http://127.0.0.1:'+server.address().port+'/'
try{
  // The language of a link lasts until the player chooses another one. An
  // unknown language and an earlier choice stay out of it.
  {
    const p=await (await browser.newContext({locale:'en-US'})).newPage()
    const visit=async query=>{await p.goto(origin+query);await p.waitForSelector('#play');return p.getAttribute('html','lang')}
    assert.equal(await visit('?lang=xx'),'en')
    assert.equal(await p.evaluate(()=>localStorage.getItem('kv.locale')),null)
    assert.equal(await visit('?lang=ru'),'ru')
    assert.equal(await visit(''),'ru')
    await p.evaluate(()=>localStorage.setItem('kv.locale','de'))
    assert.equal(await visit('?lang=ru'),'ru')
    assert.equal(await visit(''),'de')
    await p.context().close()
  }
  for(const [query,lang,canonical] of [['?lang=ru','ru','?lang=ru'],['?lang=ar','ar','?lang=ar'],['','en',''],['?lang=xx','en','']]){
    const p=await browser.newPage({locale:'en-US'})
    const missing=[]
    p.on('response',r=>{if(r.status()>=400)missing.push(r.url())})
    p.on('pageerror',e=>missing.push(e.message))
    await p.goto(origin+query)
    await p.waitForSelector('#play')
    const head=await p.evaluate(()=>({lang:document.documentElement.lang,
      canonical:[...document.querySelectorAll('link[rel=canonical]')].map(l=>l.getAttribute('href')),
      manifest:document.querySelector('#manifest').getAttribute('href'),
      about:document.querySelector('meta[name=description]').content}))
    assert.equal(head.lang,lang)
    assert.deepEqual(head.canonical,['https://mikalaikryvusha.github.io/KrinikoVirus-Web-Game/'+canonical])
    assert.equal(head.manifest,'site/'+lang+'.webmanifest')
    const cdp=await p.context().newCDPSession(p)
    const manifest=await cdp.send('Page.getAppManifest')
    assert.deepEqual(manifest.errors,[])
    const data=JSON.parse(manifest.data)
    assert.deepEqual([data.name,data.short_name,await p.getAttribute('meta[name=apple-mobile-web-app-title]','content'),
      await p.getAttribute('meta[name=application-name]','content')],Array(4).fill('Krinik-O-Virus'))
    assert.equal(data.description,head.about)
    for(const image of [...data.icons,...data.screenshots]){
      const res=await p.request.get(new URL(image.src,manifest.url).href)
      assert.equal(res.status(),200,image.src)
      assert.ok(res.headers()['content-type'].startsWith(image.type),image.src+' '+res.headers()['content-type'])
    }
    const {installabilityErrors}=await cdp.send('Page.getInstallabilityErrors')
    // Headless browsers run in a private window, everything else must be fine.
    assert.deepEqual(installabilityErrors.map(e=>e.errorId).filter(id=>id!=='in-incognito'),[],JSON.stringify(installabilityErrors))
    assert.deepEqual(missing,[])
    console.log(query||'plain address',lang,'installable,',data.icons.length,'icons,',data.screenshots.length,'screenshots,',head.about.slice(0,40)+'…')
    await p.close()
  }
  {
    const p=await browser.newPage({locale:'en-US'})
    await p.goto(origin+'?lang=en')
    await p.waitForSelector('#play')
    await p.selectOption('#quickLang','ru')
    const data=JSON.parse((await (await p.context().newCDPSession(p)).send('Page.getAppManifest')).data)
    assert.equal(data.lang,'ru')
    assert.equal(data.description,await p.getAttribute('meta[name=description]','content'))
    console.log('The install window follows a language chosen in the menu')
    await p.close()
  }
  if(!live){
    const p=await browser.newPage({offline:true})
    await p.goto(pathToFileURL(resolve('dist/Krinik-O-Virus.html')).href)
    await p.waitForSelector('#play')
    assert.equal(await p.locator('link[rel=manifest],link[rel=canonical],meta[property]').count(),0)
    assert.ok((await p.getAttribute('link[rel=icon]','href')).startsWith('data:image/png;base64,'))
    console.log('The offline file carries its own icon and no web tags')
  }
}finally{await browser.close();server?.close()}

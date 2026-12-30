// What browsers, phones, search engines and social networks read about the game.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync,statSync} from 'node:fs'
import {strings,languageNames} from '../web/text.js'
import {publicSite,shots} from '../tools/site-data.mjs'

const html=readFileSync(new URL('../web/index.html',import.meta.url),'utf8')
const file=name=>new URL('../web/'+name,import.meta.url)
const tags=name=>Array.from(html.split('</head>')[0].matchAll(new RegExp('<'+name+'\\b([^>]*)>','g')),([,text])=>
  Object.fromEntries(Array.from(text.matchAll(/([\w:-]+)="([^"]*)"/g),([,k,v])=>[k,v])))
const meta=Object.groupBy(tags('meta').filter(t=>t.name||t.property),t=>t.name??t.property)
const one=key=>{assert.equal(meta[key]?.length,1,key+' stands once');return meta[key][0].content}
// Read the size from the picture itself.
function size(name){
  const data=readFileSync(file(name))
  if(name.endsWith('.png')){assert.equal(data.toString('latin1',1,4),'PNG');return [data.readUInt32BE(16),data.readUInt32BE(20)]}
  for(let i=2;i<data.length;){
    const kind=data[i+1],length=data.readUInt16BE(i+2)
    if(kind>=0xc0&&kind<=0xc3)return [data.readUInt16BE(i+7),data.readUInt16BE(i+5)]
    i+=2+length
  }
}

test('the head describes the game to search engines and social networks',()=>{
  const title=/<title>(.*?)<\/title>/.exec(html)[1]
  assert.ok(title.startsWith(publicSite.name) && title.length<=65,title)
  assert.equal(one('description'),strings.en.about)
  assert.ok(one('description').length>=70 && one('description').length<=160)
  assert.equal(one('og:description'),strings.en.about)
  assert.equal(one('twitter:description'),strings.en.about)
  assert.equal(one('og:title'),publicSite.name+' · '+publicSite.slogan)
  assert.equal(one('og:title'),one('twitter:title'))
  assert.equal(one('og:url'),publicSite.url)
  assert.equal(one('og:type'),'website')
  assert.equal(one('twitter:card'),'summary_large_image')
  assert.equal(one('og:image'),one('twitter:image'))
  assert.equal(one('og:image'),publicSite.url+'site/card.jpg')
  assert.deepEqual(size('site/card.jpg'),[Number(one('og:image:width')),Number(one('og:image:height'))])
  // Some messengers drop larger pictures.
  assert.ok(statSync(file('site/card.jpg')).size<300_000)
  assert.ok(one('og:image:alt') && one('twitter:image:alt'))
  assert.equal(meta['og:locale:alternate'].length+1,Object.keys(languageNames).length)
  assert.match(one('viewport'),/viewport-fit=cover/)
})

test('every language has an address, a manifest and an entry in the site map',()=>{
  const codes=Object.keys(languageNames).sort()
  const links=tags('link').filter(t=>t.hreflang)
  assert.deepEqual(links.map(t=>t.hreflang).filter(l=>l!=='x-default').sort(),codes)
  for(const t of links)assert.equal(t.href,publicSite.url+(t.hreflang==='x-default'?'':'?lang='+t.hreflang))
  const map=readFileSync(file('sitemap.xml'),'utf8')
  assert.deepEqual(Array.from(map.matchAll(/<loc>(.*?)<\/loc>/g),m=>m[1]).sort(),links.map(t=>t.href).sort())
  assert.equal(map.match(/hreflang=/g).length,(codes.length+1)**2)
  assert.deepEqual(readdirSync(file('site')).filter(n=>n.endsWith('.webmanifest')).sort(),codes.map(l=>l+'.webmanifest'))
  for(const lang of codes){
    const m=JSON.parse(readFileSync(file('site/'+lang+'.webmanifest'),'utf8'))
    assert.equal(m.short_name,publicSite.name,lang+' home screen')
    assert.equal(m.description,strings[lang].about,lang)
    assert.deepEqual([m.name,m.lang,m.dir,m.id],[publicSite.name,lang,lang==='ar'?'rtl':'ltr',publicSite.path])
    assert.deepEqual([m.start_url,m.scope,m.display,m.orientation],['../','../','fullscreen','landscape'])
    for(const icon of m.icons){
      assert.equal(size('site/'+icon.src).join('x'),icon.sizes)
    }
    assert.ok(['any','maskable'].every(p=>m.icons.some(i=>i.purpose===p&&i.sizes==='512x512')))
    assert.ok(m.icons.some(i=>i.sizes==='192x192'))
    for(const kind of ['wide','narrow']){
      const list=m.screenshots.filter(s=>s.form_factor===kind)
      assert.ok(list.length>=2 && list.every(s=>s.sizes===list[0].sizes),kind+' screenshots share one shape')
    }
    for(const s of m.screenshots)assert.equal(size('site/'+s.src).join('x'),s.sizes)
  }
  assert.equal(Object.keys(shots).length,4)
})

test('structured data is valid and repeats the visible facts',()=>{
  const data=JSON.parse(/<script type="application\/ld\+json">(.*?)<\/script>/.exec(html)[1])
  assert.equal(data['@context'],'https://schema.org')
  assert.ok(data['@type'].includes('VideoGame'))
  assert.deepEqual([data.name,data.description,data.url],[publicSite.name,strings.en.about,publicSite.url])
  assert.deepEqual(data.inLanguage.slice().sort(),Object.keys(languageNames).sort())
  assert.equal(data.offers.price,'0')
  for(const url of [...data.image,...data.screenshot])assert.ok(statSync(file(url.slice(publicSite.url.length))).size>1000)
})

test('icons exist in the promised sizes',()=>{
  assert.match(html.slice(0,html.indexOf('</head>')),/<link rel="icon"/,'the icon belongs to the head')
  const icons=Array.from(html.matchAll(/<link rel="(icon|apple-touch-icon)" href="([^"]+)"[^>]*sizes="([^"]+)"/g),([,rel,href,sizes])=>({rel,href,sizes}))
  assert.deepEqual(icons.map(t=>[t.rel,t.href]).sort(),[['apple-touch-icon','site/apple-touch.png'],['icon','site/icon-96.png']])
  for(const t of icons)assert.equal(size(t.href).join('x'),t.sizes)
})

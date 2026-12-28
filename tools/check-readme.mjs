// Check the bilingual storefront without a network or Markdown dependency.
import {readFileSync,statSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import {soundtrack} from '../web/soundtrack.js'

export function checkReadme(source){
  const readme=source.replaceAll('\r','')
  const ids=['english','russian']
  const starts=ids.map(id=>{
    const anchor='<a id="'+id+'"></a>'
    assert.equal(readme.split(anchor).length,2,'Expected one '+anchor)
    return readme.indexOf(anchor)
  })
  assert.ok(starts[0]<starts[1],'Expected English before Russian')
  const headers=ids.map((id,i)=>{
    const part=readme.slice(starts[i],starts[i+1])
    const lang=i?'ru':'en',alt=i?'ИГРАТЬ':'PLAY'
    const image='design/play-'+lang+'.svg'
    const url='https://mikalaikryvusha.github.io/KrinikoVirus-Web-Game/?lang='+lang
    const action='<a href="'+url+'"><img src="'+image+'" width="460" alt="'+alt+'"></a>'
    assert.equal(part.split(action).length,2,'Expected one launch link for '+lang)
    const end=part.indexOf('</p>',part.indexOf(action))
    assert.ok(end>=0,'Incomplete launch block')
    const header=part.slice(0,end+4)
    for(const marker of ['![Krinik-O-Virus](design/cover.webp)','<h1 align="center">Krinik-O-Virus</h1>',
      '<a href="#english"><img src="design/en.svg"', '<a href="#russian"><img src="design/ru.svg"'])
      assert.ok(header.includes(marker),'Missing header element '+marker)
    assert.match(header,/<h3 align="center"><em>[^<\n]+<\/em><\/h3>/)
    const lead=header.match(/<p align="center">([^<\n]+)<\/p>/)?.[1]
    assert.ok(lead?.includes(i?'от двух до четырёх колоний':'2–4 virus colonies'),'Missing description for '+lang)
    const shots=i?['mobile','small','boostGuide','squads'].map(id=>'design/flow-map/screens/'+id+'.webp'):
      ['menu','field','boosts','setup'].map(id=>'design/gallery/'+id+'-en.webp')
    const images=new Set(Array.from(part.matchAll(/!\[[^\]]+\]\(([^)]+)\)/g),m=>m[1]))
    for(const path of ['design/swarm.gif',...shots])assert.ok(images.has(path),'Missing '+lang+' image '+path)
    for(const track of soundtrack)assert.ok(part.includes('](web/'+track.url+')'),'Missing '+lang+' track '+track.id)
    return header.replace('id="'+id+'"','id="locale"').replace(/<em>[^<]+<\/em>/,'<em>slogan</em>')
      .replace(lead,'description').replace(action,'launch')
  })
  assert.equal(headers[0],headers[1],'Both language sections must have the same header')
  // Cover Markdown links, inline images and the HTML language and play controls.
  const paths=new Set(Array.from(readme.matchAll(/(?:\]\(|(?:href|src)=")([^")\n]+)/g),m=>m[1]))
  for(const path of paths){
    if(path.startsWith('https://'))continue
    const [file,fragment]=path.split('#')
    if(!file){assert.ok(ids.includes(fragment),'Missing section '+path);continue}
    assert.ok(statSync(file).isFile(),path)
    if(fragment){
      const headings=readFileSync(file,'utf8').split('\n').filter(l=>/^#+ /.test(l))
      assert.ok(headings.some(l=>l.replace(/^#+ /,'').trim().toLowerCase().replaceAll(' ','-')===fragment),path)
    }
  }
  return paths
}

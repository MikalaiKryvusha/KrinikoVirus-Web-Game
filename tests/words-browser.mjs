// Topic names of the guide never break inside a word, in any language on the
// smallest phones. A hyphen and scripts without spaces may break a line.
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {serve} from '../tools/serve.mjs'
import {languageNames} from '../web/text.js'
const require=createRequire(import.meta.url)
const {chromium}=require(require.resolve('playwright',{paths:[process.cwd(),'../KUIPS']}))
const server=await serve(),browser=await chromium.launch(),broken=[]
try{
  for(const lang of Object.keys(languageNames))for(const [width,height] of [[568,320],[640,360],[667,375],[844,390]]){
    const p=await browser.newPage({viewport:{width,height}})
    await p.addInitScript(()=>localStorage.setItem('kv.musicPaused','yes'))
    await p.goto('http://127.0.0.1:'+server.address().port+'/?lang='+lang)
    await p.click('#help')
    for(const tab of ['helpBasics','helpModes']){
      await p.click('#'+tab)
      broken.push(...(await p.evaluate(()=>{
        const out=[]
        for(const button of document.querySelectorAll('#topics button')){
          const texts=document.createTreeWalker(button,NodeFilter.SHOW_TEXT)
          for(let node;node=texts.nextNode();)for(const word of node.textContent.matchAll(/[\p{L}]{4,}/gu)){
            if(/[\u3040-\u9fff\uac00-\ud7af]/.test(word[0]))continue
            const r=document.createRange()
            r.setStart(node,word.index);r.setEnd(node,word.index+word[0].length)
            if(new Set(Array.from(r.getClientRects(),q=>Math.round(q.top))).size>1)out.push(word[0])
          }
          if(button.scrollWidth>button.clientWidth+1)out.push('too wide '+button.textContent)
        }
        const lesson=document.querySelector('#lesson')
        if(lesson.scrollWidth>lesson.clientWidth+1||lesson.clientWidth<260)out.push('lesson '+lesson.clientWidth)
        return out
      })).map(text=>[lang,width,tab,text].join(' ')))
    }
    await p.close()
  }
  assert.deepEqual(broken,[])
  console.log('Guide topics keep their words whole in',Object.keys(languageNames).length,'languages')
}finally{await browser.close();server.close()}

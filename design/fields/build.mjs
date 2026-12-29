// Combine the KUIPS palette, game icon and captured layers in a private,
// self-contained phone page. The main flow map is never regenerated here.
// [TESTED: 2026-12-29 · KUIPS and browser comparison, testcases/reports/2026-12-29_fields.md]
import {readFile, writeFile} from 'node:fs/promises'
import {execFileSync} from 'node:child_process'
import {ids,studyDir,more,defaultLevel,soft} from './patterns.mjs'

const dir=studyDir+'/'
const read=path=>readFile(path,'utf8')
const uri=async(path,type)=>'data:image/'+type+';base64,'+(await readFile(path)).toString('base64')
const library='design/flow-map/design-system.json'
const {scheme}=JSON.parse(await read(library))
const tokens=Object.entries(scheme.dark.tokens).map(([k,v])=>k+':'+v+';').join('')
const candidates=soft?3:more?6:4
const images={}
for(const id of [...ids,'scene2','scene4'])images[id]=await uri(dir+id+'.webp','webp')
const html=(await read('design/fields/gallery.html'))
  .replace('__TOKENS__',()=>tokens)
  .replace('__LABELS__',JSON.stringify(ids))
  .replace('__COUNT__',candidates)
  .replace('__LEVEL__',defaultLevel)
  .replace('__COMPARE__',more||soft?'Вариант D и фоны из двух версий игры. Яркость D зафиксирована на 60 %.':'Фон из двух версий игры. Здесь яркость остаётся исходной.')
  .replaceAll('__ICON__',await uri('web/site/icon-96.png','png'))
  .replace('__IMAGES__',()=>JSON.stringify(images))
await writeFile(dir+'index.html',html)

const manifest=dir+'flow-map.json',out=dir+'sheet.html'
const {screen,project}=JSON.parse(await read('design/flow-map/flow-map.json'))
const screens=ids.map((id,i)=>({
  id:'field'+i,name:id.length===1?'Вариант '+id:'Версия '+id,
  file:dir+'screens/match-'+id+'.webp'
}))
const columns=more||soft?3:2
const groups=soft?['Мягкие фоны','Для сравнения']:['Первая группа','Вторая группа','Для сравнения']
const layout=groups.map((name,row)=>({
  name,places:Array.from({length:columns},(_,x)=>['field'+(columns*row+x),x,0])
}))
await writeFile(manifest,JSON.stringify({project,lang:'ru',title:'Фон игрового поля',description:'Сравнение фонов на одном кадре партии.',screen,screens,layout,links:[]},null,2))
function kuips(command,...args){
  execFileSync(process.execPath,['../KUIPS/bin/kuips.mjs',command,'--manifest',manifest,...args],{stdio:'inherit'})
}
kuips('layout')
kuips('build','--library',library,'--out',out,'--no-home')
kuips('check','--out',out)

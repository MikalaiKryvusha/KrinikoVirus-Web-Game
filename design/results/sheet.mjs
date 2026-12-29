// Build the separate review sheet without publishing it to the shared KUIPS home.
// [TESTED: 2026-12-29 · testcases/reports/2026-12-29_results_design.md]
import {createServer} from 'node:http'
import {once} from 'node:events'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
const root='dist/results/',manifest=root+'flow-map.json',out=root+'sheet.html'
mkdirSync(root+'screens/',{recursive:true})
const html=readFileSync(root+'index.html')
const server=createServer((req,res)=>{
  res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'})
  res.end(html)
})
server.listen(0,'127.0.0.1')
await once(server,'listening')
const base='http://127.0.0.1:'+server.address().port+'/'
const rows=[
  ['A · Сводка',[['a','Итоги','A'],['achart','Ход партии','A&view=chart'],['aplayer','Колония и пик численности','A&player=0']]],
  ['B · Вкладки',[['b','Итоги','B'],['bchart','Графики','B&view=chart'],['bevents','События','B&view=events']]],
  ['C · Рядом',[['c','Итоги и график на телефоне','C'],['cteams','Численность команд','C',[{click:'[data-act="group"]'}]],['cwide','Итоги на планшете','C',[],1280,800]]]
]
const screens=rows.flatMap(([,list])=>list.map(([id,name,v,steps=[],width=844,height=390])=>({
  id,name,width,height,steps,address:'/?v='+v,file:root+'screens/'+id+'.webp',wait:'#panel'
})))
const links=[['a','achart','Ход партии'],['a','aplayer','ИИ 1'],['b','bchart','Графики'],['b','bevents','События'],['c','cteams','Команды']].map(([from,to,label])=>({from,to,label}))
const layout=rows.map(([name,items])=>({name,places:items.map(([id],index)=>[id,index,0])}))
const library={schemeAddress:'/',file:root+'design-system.json',out:root+'library',components:[
  ['winner','Команда-победитель','.team.won','A'],['again','Ещё партия','.primary','A'],['line','Численность','.chart','A&view=chart'],
  ['tabs','Разделы статистики','.tabs','B'],['details','Колония','#dialog','A&player=0'],['events','Событие','.events button','B&view=events']
].map(([id,name,selector,v])=>({id,name,selector,address:'/?v='+v,layer:'Итоги партии'}))}
writeFileSync(manifest,JSON.stringify({project:'Krinik-O-Virus',title:'Итоги партии',lang:'ru',description:'Три варианта одного экрана. Доминирование, две команды, четыре колонии.',screen:{width:844,height:390},shoot:{base,locale:'ru-RU',format:'webp',scale:1.5,pause:200},screens,links,layout,library},null,2))
try{
  for(const args of [['shoot','--base',base],['library','--base',base],['layout'],['build','--out',out,'--library',root+'design-system.json','--no-home'],['check','--out',out]]){
    const r=await promisify(execFile)(process.execPath,['../KUIPS/bin/kuips.mjs',...args,'--manifest',manifest],{windowsHide:true})
    console.log(r.stdout)
  }
}finally{server.close()}

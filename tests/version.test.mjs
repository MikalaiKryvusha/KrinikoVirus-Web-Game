import test from 'node:test'
import assert from 'node:assert/strict'
import {copyFileSync,mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {gameBuild} from '../web/version.js'
import {sourceId,syncVersion} from '../tools/version.mjs'
import {languageNames,strings} from '../web/text.js'

test('checked-in game stamp matches the source and release version',()=>{
  assert.equal(gameBuild.source,sourceId(process.cwd()),'Run npm run build and commit web/version.js')
  const metadata=JSON.parse(readFileSync('package.json','utf8'))
  assert.equal(gameBuild.version,metadata.version)
  assert.equal(gameBuild.releaseDate,metadata.releaseDate)
  assert.ok(Number.isSafeInteger(gameBuild.number)&&gameBuild.number>0)
})

test('each changed game snapshot increments once, including archive builds without Git',t=>{
  const root=mkdtempSync(join(tmpdir(),'krinik-build-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  for(const name of ['web','rooms','tests'])mkdirSync(join(root,name))
  const write=(file,content)=>writeFileSync(join(root,file),content)
  copyFileSync('web/version.js',join(root,'web/version.js'))
  const release=(version,date='2026-12-28')=>write('package.json',JSON.stringify({version,releaseDate:date}))
  release('0.1.0')
  write('web/main.js','// first\n')
  const n=syncVersion(root).number
  assert.equal(n,gameBuild.number+1)
  write('web/main.js','// first\r\n')
  write('tests/smoke.mjs','// tests')
  write('README.md','documentation')
  release('0.2.0','2026-12-29')
  const next=syncVersion(root)
  assert.equal(next.version,'0.2.0')
  assert.equal(next.releaseDate,'2026-12-29')
  assert.equal(next.number,n)
  write('web/main.js','// second\n')
  write('web/style.css','body{}')
  assert.equal(syncVersion(root).number,n+1)
  assert.equal(syncVersion(root).number,n+1)
  write('rooms/worker.mjs','// relay')
  assert.equal(syncVersion(root).number,n+2)
  release('0.02.0')
  assert.throws(()=>syncVersion(root),/x.y.z/)
  release('1.0.0','2026-02-31')
  assert.throws(()=>syncVersion(root),/releaseDate/)
  release('1.0.0')
  assert.equal(syncVersion(root).number,n+2)
})

test('all fifteen catalogues cover every key and preserve game values',()=>{
  assert.equal(Object.keys(languageNames).length,15)
  assert.equal(strings.ru.self,'Точка сбора')
  // Classifiers in Japanese and Korean can introduce explicit counts such
  // as "one virus" where English has an article. Check the actual rules.
  assert.equal(strings.ru.rushInfo,'На 20 секунд скорость движения колонии выше на 25%.')
  // The Russian guide describes the purpose of boosts. Other locales
  // still state the pickup lifetime, independently checked in boosts.test.mjs.
  assert.equal(strings.ru.boostHelp,'Бусты усиливают вашу колонию и создают неприятности вашим соперникам. Вовремя и умело поднимайте бусты, направив к ним ваших вирусов, чтобы переломить ход партии в самый критический момент.')
  assert.match(strings.ru.biobombInfo,/75\s*%.*25\s*%\.$/)
  assert.match(strings.ru.survivalInfo,/времени.*без перерыва\.$/)
  assert.deepEqual([strings.ru.rush,strings.ru.wave,strings.en.rush,strings.en.wave],['Кофеин','Толчок','Caffeine','Push'])
  assert.deepEqual([strings.ru.reserve,strings.en.reserve],['Аутофагия','Autophagy'])
  const expected={boostHelp:[18],rushInfo:[20,25],reserveInfo:[20],immunityInfo:[20],berserkInfo:[20],fertilityInfo:[20,50],
    buddingInfo:[20],phobiaInfo:[20],survivalInfo:[1,20],survivalHint:[1,20],limit:[10],
    // The owner wants the idea of a mode here and no rates or delays, plan 24.
    // Only the score that wins stays, a count of one or two may be written in digits.
    dominationInfo:[100],ctfInfo:[100]}
  for(const [code,t] of Object.entries(strings)){
    assert.notEqual(t.losses,t.kills,code+' distinguishes own losses and enemies killed')
    assert.match(t.berserkInfo,/20\s*[%٪]/,code+' survival chance')
    assert.equal(t.berserkInfo.match(/20/g).length,2,code+' duration and chance')
    assert.deepEqual(Object.keys(t).sort(),Object.keys(strings.en).sort(),code)
    for(const [key,value] of Object.entries(t)){
      if(Array.isArray(value))assert.equal(value.length,strings.en[key].length,code+'.'+key)
      else if(expected[key]){
        // Arabic uses the singular and dual forms of "point" for these rates.
        const numeric=code==='ar' && ['dominationInfo','ctfInfo'].includes(key)
          ?value.replace('نقطة كل ثانية','1').replace('ونقطتين مقابل الموقعين',' 2 '):value
        const values=[...new Set(numeric.match(/\d+/g)?.map(Number).filter(v=>v>2||!['dominationInfo','ctfInfo'].includes(key)))].sort((a,b)=>a-b)
        if(key==='limit'&&values[0]===1)values.shift()
        const numbers=code==='ru'?({boostHelp:[],buddingInfo:[20,50]}[key]??expected[key]):expected[key]
        assert.deepEqual(values,numbers,code+'.'+key)
      }
    }
  }
})

test('the offline build refuses two modules that declare one name, functions included',()=>{
  const source=readFileSync(new URL('../tools/portable.mjs',import.meta.url),'utf8')
  // Run the guard itself on a small pair of modules.
  const guard=/new AsyncFunction\((.*)\)\r?\n/.exec(source)[1]
  const check=script=>new Function('AsyncFunction','catalogue','script','return new AsyncFunction('+guard+')')((async()=>{}).constructor,'',script)
  check('const a=1\nfunction b(){}\nawait b()')
  for(const twin of ['const a=1\nconst a=2','function b(){}\nfunction b(){}','let c\nfunction c(){}'])
    assert.throws(()=>check(twin),SyntaxError,twin)
})

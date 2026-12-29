// The scenario of the trailers as a private page for the owner, one card per
// shot with frames of real matches. Run it after render.mjs --stills.
//   node design/trailer/storyboard.mjs      writes dist/instagram/3.0.0/scenario/
import {mkdirSync,readdirSync,rmSync,writeFileSync,statSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {FPS,HITS,shots} from './cut.mjs'
const work='.work/film/',out='dist/instagram/3.0.0/scenario/'
// What the viewer sees, the captions in both languages, the sound of the game.
const story={
  intro:['Заставка','Бирюзовый вирус со спиралью ДНК поворачивается к зрителю.','Возглавь войну вирусов','Lead the Virus War'],
  bomb:['БиоБомба','Рой идёт к бусту. Вступают ударные, и в этот же миг бомба взрывается. Видно, кто уцелел.','Захватывающие визуальные эффекты','Spectacular visual effects','взрыв БиоБомбы'],
  push:['Толчок','Маленькая колония берёт буст рядом с большим роем. Чужой рой летит через поле.','Используй бусты, чтобы переломить ход битвы','Use boosts to turn the tide of battle','удар Толчка'],
  ctf:['Захват флага','Вирус уносит белый флаг. Держим его в кадре до третьего очка.','Легендарные режимы «Захват флага» и «Доминирование»','Legendary modes Capture the Flag and Domination'],
  hunt:['Охота','Гибнет чужая Королева, золотой ореол загорается у новой.','Беспощадные битвы в режиме «Охота»','Merciless battles in Hunt mode'],
  modes:['Ещё четыре режима','Коллаж из четырёх живых партий.','Классические режимы на любой вкус','Classic modes for every playstyle'],
  zone:['Доминирование','Музыка затихает, вокруг точки заполняется кольцо. Точка переходит к команде под возвращение ударных.','Легендарные режимы «Захват флага» и «Доминирование»','Legendary modes Capture the Flag and Domination'],
  mind:['Умный соперник','Та же партия без склейки. Гроссмейстер делит рой, тонкие линии показывают его флаги.','Испытай свои силы против продвинутого ИИ','Test your skills against advanced AI'],
  boosts:['Бусты вблизи','Семь живых окон загораются по очереди, в каждом колония со своим бустом.','9 бустов, меняющих правила игры','9 game-changing boosts','семь звуков подбора по очереди'],
  music:['Музыка','Вращается пластинка, полосы идут в такт.','11 БОМБИЧЕСКИХ ТРЕКОВ','11 KILLER TRACKS'],
  online:['Игра по сети','Один и тот же бой у двух игроков на их экранах.','Бой в интернете · 2–4 игрока','Online battles · 2–4 players'],
  devices:['Любое устройство','Тот же бой продолжается, меняется только подпись.','Телефон, планшет или компьютер','Phone, tablet or computer'],
  fields:['Фоны','Шесть звёздных фонов за одним роем.','6 фонов','6 starfields'],
  end:['Финал','Название, слоган, адрес и QR-код. Они неподвижны.','Возглавь войну вирусов · Играй в браузере','Lead the Virus War · Play in your browser']
}
const time=frame=>{const s=frame/FPS;return Math.floor(s/60)+':'+(s%60).toFixed(1).padStart(4,'0').replace('.',',')}
rmSync(out,{recursive:true,force:true});mkdirSync(out,{recursive:true})
const cards=shots.map((s,n)=>{
  const [title,what,ru,en,sound]=story[s.name]
  const frames=readdirSync(work).filter(f=>f.startsWith(s.name+'-ru-')&&f.endsWith('.jpg')).map(f=>Number(f.slice(-8,-4))).filter(f=>f>=s.from&&f<s.to).sort((a,b)=>a-b)
  if(!frames.length)throw Error('No stills of '+s.name+', run render.mjs --stills first')
  // Four moments, around the event if the shot has one.
  const hit=HITS[s.name],marks=hit&&hit>s.from&&hit<s.to?[s.from+.6*(hit-s.from),hit+6,hit+45,s.to-20]:[.08,.36,.64,.95].map(v=>s.from+v*(s.to-s.from))
  const pick=[...new Set(marks.map(m=>frames.reduce((a,b)=>Math.abs(b-m)<Math.abs(a-m)?b:a)))]
  const images=pick.map(f=>{const name=s.name+'-'+f+'.webp';execFileSync('magick',[work+s.name+'-ru-'+String(f).padStart(4,'0')+'.jpg','-resize','450x','-quality','80',out+name],{windowsHide:true});return `<img src="${name}" width="450" height="800" loading="lazy" alt="${title}, ${time(f)}">`}).join('')
  return `<section><h2><b>${n+1}</b>${title}<time>${time(s.from)}–${time(s.to)}</time></h2><p>${what}</p><div class="strip">${images}</div><p class="cap"><span>RU</span>${ru}<br><span>EN</span>${en}${sound?`<br><span>ЗВУК</span>${sound}`:''}</p></section>`
})
writeFileSync(out+'index.html',`<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="#041120"><title>Krinik-O-Virus 3.0.0 · Сценарий роликов</title>
<style>*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at 10% 12%,#093847,transparent 58%),radial-gradient(ellipse at 100% 88%,#351430,transparent 57%),#040c1a fixed;color:#effcff;font:17px/1.45 "Segoe UI",system-ui,sans-serif}
main{width:min(1100px,94%);margin:0 auto;padding:22px 0 60px}h1{font-size:clamp(24px,4.4vw,36px);margin:0 0 6px;line-height:1.15}h1 span{color:#65ffe2}main>p{margin:0 0 18px;color:#c3d6e0}
section{margin:0 0 18px;padding:16px 18px;border:1px solid #bdddee21;border-radius:20px;background:#061626d9}h2{display:flex;align-items:baseline;gap:10px;margin:0 0 4px;font-size:20px}h2 b{color:#65ffe2}time{margin-left:auto;font-size:15px;font-weight:500;color:#9fc0cc}section p{margin:0 0 10px}
.strip{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:0 0 10px}img{display:block;width:100%;height:auto;border-radius:10px;background:#041222}.cap{margin:0;color:#dff3f7}.cap span{display:inline-block;min-width:56px;color:#ffd77c;font-size:13px;letter-spacing:.06em}
@media(max-width:560px){.strip{grid-template-columns:repeat(2,1fr)}}</style></head><body><main><h1>Krinik-<span>O-Virus</span> 3.0.0 · Сценарий роликов</h1><p>Минута, 14 сцен, два ролика: русский и английский. Музыка Pathogen Protocol. Бой идёт в настоящей скорости, все кадры из живых партий.</p>${cards.join('')}</main></body></html>`)
console.log(out,cards.length,'cards',readdirSync(out).reduce((n,f)=>n+statSync(out+f).size,0)>>10,'KB')

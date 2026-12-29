// The private page of the trailers, for watching and downloading. The pages of
// earlier versions stay where they are.
import {readFileSync,writeFileSync,statSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const version='3.0.0',root='dist/instagram/'+version,pack='Krinik-O-Virus-'+version+'-RU-EN.zip'
const repo='https://github.com/MikalaiKryvusha/KrinikoVirus-Web-Game'
const captions={
  ru:`Возглавь войну вирусов 🧬

Krinik-O-Virus ${version}

БиоБомба выжигает дыру в чужом рое. Толчок сносит врагов через всё поле. Теперь у каждого из девяти бустов свой вид и свой звук.

Семь режимов, семь уровней ИИ и 11 бомбических треков. В ролике звучит Pathogen Protocol.

Сыграй против Гроссмейстера или пригласи друзей по ссылке. Игра открывается в браузере на телефоне, планшете и компьютере.

${repo}

#KrinikOVirus #Стратегия #БраузернаяИгра #ИндиИгры #RTS`,
  en:`Lead the Virus War 🧬

Krinik-O-Virus ${version}

The BioBomb burns a hole in a rival swarm. The Push hurls enemies across the field. All nine boosts now have a look and a sound of their own.

Seven modes, seven AI levels and 11 killer tracks. Music in this trailer: Pathogen Protocol.

Challenge Grandmaster or send your friends a link to play online. Open the game in a browser on your phone, tablet or computer.

${repo}

#KrinikOVirus #RealTimeStrategy #BrowserGame #IndieGame #RTS`
}
for(const [lang,copy] of Object.entries(captions))writeFileSync(root+'/krinik-o-virus-'+lang+'.txt',copy+'\n')
const page=`<!doctype html>
<html lang="ru"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="#041120">
<title>Krinik-O-Virus ${version} · RU / EN</title>
<style>
*{box-sizing:border-box}body{margin:0;background:radial-gradient(ellipse at 10% 12%,#093847,transparent 58%),radial-gradient(ellipse at 100% 88%,#351430,transparent 57%),#040c1a fixed;color:#effcff;font:16px/1.48 "Segoe UI",system-ui,sans-serif}
main{width:min(1010px,94%);margin:0 auto;padding:24px 0 42px}header,.row,.actions{display:flex;align-items:center;justify-content:space-between;gap:12px}
h1{font-size:clamp(23px,5vw,36px);line-height:1.13;letter-spacing:-.04em;margin:0;font-weight:900}span,small{color:#65ffe2}small{font-size:14px;letter-spacing:1.4px;font-weight:700}h2{font-size:18px;margin:0}p{margin:0}
a,button{display:inline-flex;align-items:center;justify-content:center;text-decoration:none;min-height:44px;color:#edfffc;background:#10293d;border:1px solid #87dad939;border-radius:13px;font:inherit;font-weight:650;cursor:pointer;padding:9px 14px;touch-action:manipulation}
button:hover,a:hover{filter:brightness(1.13)}:focus-visible{outline:2px solid #ffdb7c;outline-offset:3px}
nav{display:flex;border:1px solid #b2ffff33;padding:3px;border-radius:14px;background:#041224}nav button{min-height:38px;border:none;background:none;border-radius:10px;padding:5px 13px}button[aria-pressed=true],a.primary{background:#70f9dc;color:#042129}
article{margin-top:20px;display:grid;grid-template-columns: minmax(0,42fr) minmax(0,58fr);gap:30px}
video{display:block;width:100%;aspect-ratio:9/16;background:#041222;border-radius:18px;outline:1px solid #a7fff032}
section{display:flex;flex-direction:column;gap:12px;min-width:0}.actions>*{flex:1}
.card{padding:17px;border:1px solid #bdddee21;border-radius:20px;background:#061626d9}
#caption{white-space:pre-line;line-height:1.5;color:#daebf2;margin:13px 0;user-select:text;overflow-wrap:anywhere}
#link,#txt{color:#8cead8;font-size:15px;display:block;margin:10px 0;background:none;min-height:0;padding:0;border:none;overflow-wrap:anywhere}
#txt{margin-bottom:0}button.copy{font-size:14px;padding:6px 12px;min-height:40px}
.muted{color:#c3d6e0;font-size:14px;text-align:center;margin:8px 0}
#toast{position:fixed;bottom:22px;left:50%;transform:translateX(-50%);background:#d6fff5;color:#042129;border-radius:16px;font-weight:700;padding:10px 18px;white-space:nowrap}#toast:empty{display:none}
@media(max-width:720px){main{padding-top:16px}article{display:block;margin-top:12px}video{max-width:min(100%,36svh);margin:auto}section{margin-top:12px}.actions{gap:9px}.actions>a{padding:9px 4px;font-size:15px}.card{padding:14px}h2{font-size:17px}small{letter-spacing:.7px}nav button{padding:4px 10px}.row{gap:5px}}
</style></head>
<body><main><header><div><h1>Krinik-<span>O-Virus</span></h1><small>${version}</small></div>
<nav aria-label="Язык"><button id="ru">RU</button><button id="en">EN</button></nav></header>
<article><div><video controls playsinline preload="metadata"></video>
<p class="muted">60 с · 1080 × 1920 · 60 кадров/с · 7 Мбит/с<br>Pathogen Protocol</p></div>
<section><div class="actions"><a class="primary" id="mp4" download>Скачать MP4</a><a id="jpg" download>Обложка JPG</a></div>
<a id="pack" href="${pack}" download>Оба ролика, обложки и тексты · ZIP</a>
<div class="card"><div class="row"><h2>Подпись к публикации</h2><button class="copy" data-copy="caption">Скопировать</button></div><p id="caption"></p><a download id="txt">Скачать текст · TXT</a></div>
<div class="card"><div class="row"><h2>Репозиторий игры</h2><button class="copy" data-copy="link">Скопировать</button></div><a id="link" href="${repo}">${repo}</a></div>
</section></article><div id="toast" role="status"></div>
</main><script>
const by=id=>document.getElementById(id),copy=${JSON.stringify(captions)},video=document.querySelector('video')
let timer
function select(lang){
  for(const key of ['ru','en'])by(key).setAttribute('aria-pressed',String(key===lang))
  const name='krinik-o-virus-'+lang
  video.pause()
  video.poster=name+'.jpg'
  video.src=name+'.mp4'
  video.load()
  for(const ext of ['mp4','jpg','txt'])by(ext).href=name+'.'+ext
  by('caption').lang=lang
  by('caption').textContent=copy[lang]
  history.replaceState(null,'','#'+lang)
}
for(const key of ['ru','en'])by(key).onclick=()=>select(key)
for(const b of document.querySelectorAll('[data-copy]'))b.onclick=async()=>{
  const text=by(b.dataset.copy)
  try{await navigator.clipboard.writeText(text.textContent);by('toast').textContent='Скопировано'}
  catch{const s=window.getSelection();s.removeAllRanges();s.selectAllChildren(text);by('toast').textContent='Текст выделен для копирования'}
  clearTimeout(timer);timer=setTimeout(()=>by('toast').textContent='',2400)
}
select(location.hash==='#en'?'en':'ru')
</script></body></html>`
const files=['ru','en'].flatMap(lang=>['mp4','jpg','txt'].map(ext=>'krinik-o-virus-'+lang+'.'+ext))
for(const file of files)if(!statSync(root+'/'+file).size)throw Error('Missing media '+file)
execFileSync('python',['-m','zipfile','-c',pack,...files],{cwd:root,windowsHide:true})
writeFileSync(root+'/index.html',page)
console.log('Packaged',files,readFileSync(root+'/index.html','utf8').length)

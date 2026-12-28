import { palette, validRoster } from './match.js'

export function devices(pads) {
  const sources=[]
  if(matchMedia('(any-pointer:fine)').matches || !navigator.maxTouchPoints)sources.push('mouse')
  if(navigator.maxTouchPoints)sources.push('touch')
  for(const pad of pads)sources.push('pad'+pad.index)
  return sources
}

export function deviceName(id,t){
  if(id==='mouse')return t.mouse
  if(id==='touch')return t.touch
  if(id?.startsWith('pad'))return t.padName+' #'+(Number(id.slice(3))+1)
  return t.noDevice
}

export function createLobby({get,read,save,words,mode,invite,joined,revoke}) {
  const root=get('roster')
  const rows=[]
  let sources=[],saved=false
  // Existing levels keep their names. The new endpoints sit outside
  // the old five, so an old Tactician at 3 maps to the new midpoint 4.
  const legacy=Number(read('level'))
  const oldLevel=Number.isInteger(legacy)&&legacy>=1&&legacy<=5?legacy+1:4
  const slots=Array.from({length:4},(_,i)=>({
    seat:i,role:['human','ai','empty','empty'][i],color:i+1,team:i+1,
    level:i===1?oldLevel:4,temper:i===1?Number(read('temper'))||3:3,control:''
  }))
  try{
    const current=read('roster7')
    const old=JSON.parse(current??read('roster'))
    if(Array.isArray(old)&&old.length===4 && old.every(p=>p&&['human','ai','empty','guest'].includes(p.role)&&
      Number.isInteger(p.color)&&palette[p.color-1]&&[p.team,p.temper].every(n=>Number.isInteger(n)&&n>=1&&n<=5)&&p.team<=4&&
      Number.isInteger(p.level)&&p.level>=1&&p.level<=(current?7:5))) {
      old.forEach((p,i)=>Object.assign(slots[i],p,{seat:i,level:current?p.level:p.level+1}))
      saved=true
    }
  }catch{ /* Ignore corrupted optional preferences. */ }

  function roster(){return slots.filter(p=>p.role!=='empty')}
  function taken(p,key){return slots.some(q=>q!==p && q.role==='human' && q.control===key)}
  function ensureControllers(){
    for(const p of slots)if(p.role==='human' && (!sources.includes(p.control)||taken(p,p.control))){
      p.control=sources.find(id=>!taken(p,id))??''
    }
  }
  function changed(){
    saved=true
    save('roster7',JSON.stringify(slots))
    render()
  }
  function setRole(p,role){
    if(p.role==='guest')revoke(p.seat)
    p.role=role
    if(role!=='empty' && slots.some(q=>q!==p && q.role!=='empty' && q.color===p.color)){
      p.color=palette.findIndex((_,i)=>!slots.some(q=>q.role!=='empty'&&q.color===i+1))+1
    }
    ensureControllers()
    changed()
  }
  function slider(id,p,key,values){
    const box=document.createElement('div')
    box.className='level botOption'
    const label=document.createElement('output')
    const input=document.createElement('input')
    input.type='range'
    input.id=id
    input.min=1;input.max=words()[values].length
    label.setAttribute('for',id)
    const update=()=>{
      const text=words()[values][p[key]-1]
      label.value=text
      input.value=p[key]
      input.setAttribute('aria-valuetext',text)
      input.setAttribute('aria-label',(words().cpu+' '+(p.seat+1)+' · '+words()[key==='level'?'difficulty':'personality']))
      input.style.setProperty('--progress',100*(p[key]-1)/(Number(input.max)-1)+'%')
    }
    input.oninput=()=>{
      p[key]=Number(input.value)
      update()
      saved=true
      save('roster7',JSON.stringify(slots))
    }
    box.append(label,input)
    return {box,update}
  }
  for(const p of slots){
    const i=p.seat
    const row=document.createElement('div')
    row.id='seat'+i
    row.className='slotRow'
    row.innerHTML=`<label class="roleCell"><span>${i+1}</span><select id="slot${i}"></select></label>
      <label class="colorCell"><span></span><select id="color${i}"></select></label>
      <select class="teamCell" id="team${i}"></select>
      <select class="controlCell" id="control${i}"></select>
      <button class="invite" id="invite${i}"></button>`
    root.append(row)
    const role=get('slot'+i),color=get('color'+i),team=get('team'+i),control=get('control'+i)
    const a=slider(i===1?'level':'level'+i,p,'level','levels')
    const b=slider(i===1?'temper':'temper'+i,p,'temper','tempers')
    row.append(a.box,b.box)
    const offer=get('invite'+i)
    offer.onclick=()=>invite(i)
    role.onchange=()=>setRole(p,role.value)
    for(let n=1;n<=4;n++)team.add(new Option(String(n),String(n)))
    team.onchange=()=>{p.team=Number(team.value);changed()}
    color.onchange=()=>{p.color=Number(color.value);changed()}
    control.onchange=()=>{p.control=control.value;changed()}
    rows.push(()=>{
      const t=words(),empty=p.role==='empty'
      row.style.setProperty('--unit',palette[p.color-1])
      row.classList.toggle('inactive',empty)
      role.setAttribute('aria-label',t.player+' '+(i+1))
      role.replaceChildren(...['human','ai','empty','guest'].map((value,k)=>new Option([t.human,t.cpu,t.vacant,t.guest][k],value)))
      role.value=p.role
      color.parentElement.hidden=empty
      color.replaceChildren(...t.palette.map((name,j)=>{
        const opt=new Option(name,j+1)
        opt.disabled=slots.some(q=>q!==p&&q.role!=='empty'&&q.color===j+1)
        return opt
      }))
      color.value=p.color
      color.setAttribute('aria-label',t.color+' '+(i+1))
      color.title=t.palette[p.color-1]
      team.hidden=empty
      team.value=p.team
      team.title=t.team+' '+p.team
      team.setAttribute('aria-label',t.player+' '+(i+1)+' · '+t.team)
      offer.hidden=p.role!=='guest'
      offer.textContent=joined(i)?t.joined:t.invite
      control.hidden=p.role!=='human'
      control.setAttribute('aria-label',t.controlsTitle+' '+(i+1))
      const available=sources.filter(key=>!taken(p,key))
      control.replaceChildren(...(available.length?available:['']).map(key=>new Option(deviceName(key,t),key)))
      control.value=p.control
      control.disabled=!p.control
      a.box.hidden=b.box.hidden=p.role!=='ai'
      a.update();b.update()
    })
  }
  function render(){
    for(const update of rows)update()
    const active=roster(),t=words()
    const missing=active.some(p=>p.role==='human'&&!p.control)
    const problem=missing?t.noDevice:active.length<2?t.noColonies:!validRoster(active)?t.allianceError:active.some(p=>p.role==='guest'&&!joined(p.seat))?t.waiting:''
    get('begin').disabled=!!problem
    get('description').textContent=problem||t[mode()+'Hint']
    get('description').classList.toggle('issue',!!problem)
  }
  function sync(pads,preferred){
    const live=devices(pads)
    if(!saved && live.includes(preferred))slots[0].control=preferred
    else if(live.join(',')===sources.join(','))return
    sources=live
    ensureControllers()
    render()
  }
  return {render,sync,roster,controls:()=>Array.from(root.querySelectorAll('input,button,select')).filter(el=>el.offsetWidth&&!el.disabled).map(el=>el.id)}
}

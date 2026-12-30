import { createMatch, step, flag, moveFlag, nearest, DEFAULT_MINUTES, POLE_SHIFT } from './match.js'
import { gameBuild } from './version.js'
import { OBJECTIVE_TARGET } from './objectives.js'

const roomURL='https://krinik-o-virus-rooms.alivebatch128.chatgpt.site/room'
const publicGame='https://mikalaikryvusha.github.io/KrinikoVirus-Web-Game/'
const same=(a,b)=>a.x===b.x&&a.y===b.y

// Remote clients replay only commands accepted by the room, in the same order.
export function applyOrder(m,o){
  const player=m.players.find(p=>p.seat===o.seat)
  if(!player?.count || player.role==='ai')return
  // The pole may stand beside the requested point if another was there. A
  // late order of the other side can free that place again, so accept both.
  const close=nearest(o.point,player.flags)
  const old=close && Math.max(Math.abs(close.x-o.point.x),Math.abs(close.y-o.point.y))<=POLE_SHIFT?close:null
  if(o.kind==='move'){if(old)moveFlag(m,player.id,old,o.end)}
  else if(o.kind==='remove'&&old)flag(m,player.id,old,0)
  else if(o.kind==='add'&&!old)flag(m,player.id,o.point,0)
}

export function linkRoom({ready,begin,paused,notice,closed,gate}){
  let session=null
  const waiting=new Map()
  function reset(){
    if(session)clearTimeout(session.timer)
    session=null
    waiting.clear()
  }
  function newSession(){
    reset()
    return session={auth:crypto.randomUUID(),room:null,ready:[],orders:[],index:0,tick:0,stamp:0,guest:null,
      paused:false,started:false,revision:0,requests:Promise.resolve(),outbox:[],failures:0}
  }
  function receive(s,res){
    if(session!==s)return
    if(res.closed){reset();closed();return}
    if(!s.room)s.room=res.room
    s.supportsMinutes=res.supportsMinutes===true
    s.supportsObjectives=res.supportsObjectives===true
    s.supportsHunt=res.supportsHunt===true
    s.supportsTargets=res.supportsTargets===true
    s.supportsBoosts=res.supportsBoosts===true
    if(s.ready.join()!==res.ready.join()){
      // Leaving only releases the guest device. The host can keep sharing
      // this invitation until the seat is revoked or the room closes.
      s.ready=res.ready
      ready()
    }
    if(!res.match)return
    if(!s.started){
      s.started=true
      s.config=res.match
      const entries=res.match.players.map(p=>({...p,control:s.bindings[p.seat]||''}))
      s.entries=entries
      begin(entries,res.match.seed,res.match.w,res.match.h,res.match.mode,res.match.boosts??false,res.match.minutes,res.match.target)
    }
    for(const o of res.orders){
      s.orders.push(o)
      if(o.tick<=s.simulated)s.rewind=true
    }
    if(res.paused && res.tick<s.simulated)s.rewind=true
    s.tick=res.tick
    s.stamp=performance.now()
    if(res.awaiting?.length){
      s.waiting=true
      gate(res.awaiting.includes(s.guest??-1),res.awaiting.length)
      return
    }
    if(s.waiting || s.paused!==res.paused || s.entered!==true){
      s.entered=true
      s.waiting=false
      s.paused=res.paused
      paused(res.paused)
    }
  }
  function request(s,op,data={}){
    const run=async(op,data)=>{
      if(s!==session && op!=='leave')return
      const res=await fetch(roomURL,{method:'POST',headers:{'Content-Type':'text/plain'},
        body:JSON.stringify({op,room:s.room,auth:s.auth,visit:s.visit,cursor:s.orders.length,...data,
          build:op==='create'||op==='join'?gameBuild.source:undefined}),
        credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(['create','invite','join'].includes(op)?18000:7000)})
      if(!res.ok){
        const status=res.status
        // A proxy can throttle us temporarily. The room's own history
        // limit is permanent and must not keep the retry queue alive.
        const full=status===429 && (await res.json().catch(()=>null))?.historyFull===true
        const retryable=status>=500 || status===408 || status===425 || (status===429 && !full)
        const after=res.headers.get('Retry-After')
        const delay=after===null?(status===429?1000:0):
          /^\d+$/.test(after)?Number(after)*1000:Math.max(0,Date.parse(after)-Date.now())
        throw Object.assign(Error('Room unavailable'),{status,retryable,delay})
      }
      const reply=await res.json()
      if(s!==session)return
      receive(s,reply)
      if(s.failures)notice('')
      s.failures=0
      return reply
    }
    // Every move starts at its predecessor's destination. Keep the same key
    // through a lost request OR reply. After a second failure, the next poll
    // or command drains the pending moves in order before sending anything new.
    const result=s.requests.then(async()=>{
      if(op==='order')s.outbox.push(data)
      if(op==='order'||op==='poll'||op==='pause'){
        while(s.outbox.length && s===session){
          const item=s.outbox[0]
          for(let attempt=0;attempt<2;attempt++){
            try{await run('order',item);break}
            catch(error){
              // A paused or closed room will not accept this chain.
              if(error.status && !error.retryable){s.outbox.length=0;throw error}
              if(error.delay>0)await new Promise(resolve=>setTimeout(resolve,error.delay))
              if(attempt===1)throw error
            }
          }
          s.outbox.shift()
        }
      }
      if(op!=='order')return run(op,data)
    })
    s.requests=result.catch(()=>{})
    return result
  }
  function failure(s,error){
    if(s!==session)return
    if(error.status===410||error.status===403){reset();closed();return}
    s.failures++
    notice('networkError')
  }
  function poll(s){
    if(s!==session)return
    clearTimeout(s.timer)
    s.timer=setTimeout(async()=>{
      if(s!==session)return
      try{await request(s,'poll')}catch(e){failure(s,e)}
      poll(s)
    },s.failures?1500:!s.started||s.paused?900:180)
  }
  async function invite(seat){
    if(waiting.has(seat))return waiting.get(seat)
    const s=session??newSession()
    const promise=(async()=>{
      if(!s.room){
        s.creating??=request(s,'create').finally(()=>{s.creating=null})
        await s.creating
        // The host may have replaced this seat while the room was created.
        if(s!==session || waiting.get(seat)!==promise)return
      }
      const res=await request(s,'invite',{seat})
      if(!res || s!==session || waiting.get(seat)!==promise)return
      poll(s)
      const base=location.hostname==='127.0.0.1'||location.hostname==='localhost'?location.origin+'/':publicGame
      return base+'#join='+s.room+'.'+seat+'.'+res.ticket
    })()
    waiting.set(seat,promise)
    try{return await promise}catch(e){
      if(waiting.get(seat)!==promise)return
      waiting.delete(seat)
      throw e
    }
  }
  async function join(code,control){
    const [room,seat,ticket]=code.split('.')
    const s=newSession()
    s.guest=Number(seat)
    // The device identity survives a reload, the visit identity does not.
    s.visit=crypto.randomUUID()
    s.room=room
    s.bindings={[seat]:control}
    let sequence=1
    try{
      const key='kv.invite.'+room+'.'+seat
      const saved=sessionStorage.getItem(key)
      const last=Number(sessionStorage.getItem(key+'.sequence'))
      if(saved && Number.isSafeInteger(last) && last>=0 && last<Number.MAX_SAFE_INTEGER){
        sequence=last+1
        sessionStorage.setItem(key+'.sequence',String(sequence))
        s.auth=saved
      }else{
        sessionStorage.setItem(key,s.auth)
        sessionStorage.setItem(key+'.sequence','1')
      }
    }catch{ /* Reload recovery requires storage. */ }
    await request(s,'join',{seat:s.guest,ticket,supportsBoosts:true,sequence})
    poll(s)
  }
  function revoke(seat){
    waiting.delete(seat)
    const s=session
    if(!s||s.guest!==null)return
    s.ready=s.ready.filter(n=>n!==seat)
    if(s.room)request(s,'revoke',{seat}).catch(e=>failure(s,e))
  }
  async function start(roster,w,h,mode,boosts=false,minutes,target){
    const s=session
    if(!s||s.started)return
    // Older relays silently drop unknown settings. Never launch a different
    // match from the one selected by the host.
    if(boosts&&!s.supportsBoosts)throw Object.assign(Error('Boosts unavailable'),{code:'boostsUnavailable'})
    if(((mode==='domination'||mode==='ctf')&&!s.supportsObjectives)||(mode==='hunt'&&!s.supportsHunt))
      throw Object.assign(Error('Update the room service'),{code:'objectivesUnavailable'})
    if(target!==undefined && target!==OBJECTIVE_TARGET && !s.supportsTargets)
      throw Object.assign(Error('Missing score targets'),{code:'objectivesUnavailable'})
    if(minutes!==undefined && minutes!==DEFAULT_MINUTES && !s.supportsMinutes)
      throw Object.assign(Error('Room uses default time'),{code:'defaultTimeOnly'})
    s.bindings=Object.fromEntries(roster.filter(p=>p.role==='human').map(p=>[p.seat,p.control]))
    const players=roster.map(({role,seat,team,color,level,temper})=>({role,seat,team,color,level,temper}))
    await request(s,'start',{players,w,h,mode,boosts,minutes,target,confirm:true})
    poll(s)
  }
  function order(user,kind,point,end){
    const s=session
    const data={seat:user.seat,kind,point:{x:point.x,y:point.y},end,key:crypto.randomUUID()}
    return request(s,'order',data).catch(e=>failure(s,e))
  }
  function advance(m){
    const s=session
    if(!s?.started)return
    if(s.rewind){
      const c=s.config
      Object.assign(m,createMatch(c.w,c.h,c.seed,c.mode,true,3,3,s.entries,c.boosts??false,c.minutes,c.target))
      m.history?.reset(m)
      s.index=0;s.rewind=false
    }
    // Interpolate the confirmed clock up to a bounded horizon between polls.
    const extra=s.paused?0:Math.min(0,Math.floor((performance.now()-s.stamp)*.06)-18)
    const target=Math.min(s.tick+extra,m.ticks+180)
    s.behind=target<s.tick+extra
    while(m.ticks<target&&m.winner===null){
      while(s.orders[s.index]?.tick<=m.ticks+1)applyOrder(m,s.orders[s.index++])
      step(m)
    }
    s.simulated=m.ticks
    return s.simulated===s.tick || m.winner!==null
  }
  function pause(automatic=false){
    const s=session
    // A missing pad is checked every frame. Wait for the reply, or after a
    // lost request for the next successful poll, before trying again.
    // [TESTED: 2026-12-30 · dropped pause, testcases/reports/2026-12-30_301.md]
    if(s.pausePending || (automatic&&(s.failures||s.paused)))return
    s.pausePending=true
    request(s,s.paused?'resume':'pause').catch(e=>failure(s,e)).finally(()=>{s.pausePending=false})
  }
  function leave(){
    const s=session
    if(s?.room)request(s,'leave').catch(()=>{})
    reset()
  }
  return {invite,join,revoke,start,order,advance,pause,leave,confirm:()=>request(session,'confirm'),
    isPaused:()=>!!session?.paused,isBehind:()=>!!session?.behind,active:()=>!!session?.started,guest:()=>session?.guest!=null,
    hasInvite:seat=>waiting.has(seat),joined:seat=>session?.ready.includes(seat)??false}
}

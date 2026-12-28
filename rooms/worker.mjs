// Short-lived command relay. Each seat has its own invitation and device token.
// The simulation and all assets stay in the browsers.
const lifetime=2*60*60*1000
const token=()=>crypto.randomUUID()
const idOk=s=>typeof s==='string' && /^[a-f0-9-]{36}$/.test(s)
const buildOk=s=>s===undefined || (typeof s==='string' && /^[0-9a-f]{64}$/.test(s))
const at=(r,now)=>Math.floor(Math.max(0,(r.paused??now)-r.start)*.06)
const integer=(v,lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi
function check(value,status=400){if(!value)throw status}

function validateStart(r,b) {
  check(!r.start && ['last','time','domination','ctf','growth','survival','hunt'].includes(b.mode))
  const timed=['time','growth','survival','hunt'].includes(b.mode)
  check(b.minutes===undefined || (timed && integer(b.minutes,1,10)))
  check(b.boosts===undefined || typeof b.boosts==='boolean')
  if(b.boosts)check(Object.values(r.seats).every(p=>p.supportsBoosts),409)
  check(integer(b.w,300,4500)&&integer(b.h,220,1800))
  const list=b.players
  check(Array.isArray(list)&&integer(list.length,2,4))
  for(const p of list){
    check(integer(p.seat,0,3)&&integer(p.team,1,4)&&integer(p.color,1,8))
    check(integer(p.level,1,7)&&integer(p.temper,1,5))
    check(['human','guest','ai'].includes(p.role))
    if(p.role==='guest')check(r.seats[p.seat]?.ready,409)
  }
  check(new Set(list.map(p=>p.seat)).size===list.length)
  check(new Set(list.map(p=>p.color)).size===list.length)
  check(new Set(list.map(p=>p.team)).size>1)
  check(Object.keys(r.seats).every(key=>list.some(p=>p.seat===Number(key)&&p.role==='guest')),409)
  r.match={players:list.map(({role,seat,team,color,level,temper})=>({role,seat,team,color,level,temper})),
    mode:b.mode,minutes:timed?b.minutes??5:undefined,boosts:b.boosts??false,
    w:b.w,h:b.h,seed:crypto.getRandomValues(new Uint32Array(1))[0]}
}
function change(r,b,now) {
  const host=r.host===b.auth
  const guest=Object.keys(r.seats).find(key=>r.seats[key].device===b.auth)
  if(b.op==='join'){
    check(integer(b.seat,0,3)&&idOk(b.ticket))
    check(b.visit===undefined||idOk(b.visit))
    check(b.sequence===undefined||integer(b.sequence,1,Number.MAX_SAFE_INTEGER))
    const entry=r.seats[b.seat]
    check(entry && entry.ticket===b.ticket,403)
    // Both sides of a legacy room omit the build. Do not mix simulations
    // or let a reload change the rules for an already claimed seat.
    check(b.build===r.build,412)
    check(!entry.device || entry.device===b.auth,409)
    // Visit order belongs to the invitation. A released seat must not
    // forget a newer visit when an earlier join is still in flight.
    const released=entry.released?.[b.auth]
    if(released!==undefined)check(b.sequence>released,409)
    // A previous join can arrive after its replacement. Order requests
    // from one device by issue sequence, never by network arrival time.
    if(entry.device && entry.sequence!==undefined){
      const current=!entry.left && b.sequence===entry.sequence && entry.visit===b.visit
      check(b.sequence>entry.sequence || current,409)
    }
    if(r.match?.boosts)check(b.supportsBoosts===true,409)
    entry.supportsBoosts=b.supportsBoosts===true
    entry.device=b.auth
    entry.visit=b.visit
    entry.sequence=b.sequence
    entry.ready=true
    delete entry.left
    return
  }
  check(host||guest!==undefined,403)
  // Reloads reuse the device key. Never apply a delayed command from
  // an earlier visit after the same device has rejoined the seat.
  if(!host)check(r.seats[guest].visit===b.visit,403)
  switch(b.op){
    case 'poll': return
    case 'invite':
      check(host&&!r.start&&integer(b.seat,0,3),403)
      r.seats[b.seat]={ticket:token()}
      break
    case 'revoke':
      check(host&&!r.start&&integer(b.seat,0,3),403)
      delete r.seats[b.seat]
      break
    case 'start':
      check(host,403)
      validateStart(r,b)
      r.start=now+1200
      if(b.confirm){
        r.start=r.paused=now
        r.awaiting=[-1,...Object.keys(r.seats).map(Number)]
      }
      break
    case 'confirm':
      check(r.start,409)
      if(!r.awaiting?.length)return
      r.awaiting=r.awaiting.filter(id=>id!==(host?-1:Number(guest)))
      if(!r.awaiting.length){
        r.paused=null
        r.start=now+1200
      }
      break
    case 'order': {
      check(r.start&&!r.paused&&integer(b.seat,0,3),409)
      const player=r.match.players.find(p=>p.seat===b.seat)
      check(player&&(host?player.role==='human':guest===String(player.seat)),403)
      check(idOk(b.key)&&['add','remove','move'].includes(b.kind))
      if(r.orders.some(e=>e.key===b.key))return
      check(r.orders.length<2500,429)
      const pos=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=r.match.w&&p.y>=0&&p.y<=r.match.h
      check(pos(b.point)&&(b.kind!=='move'||pos(b.end)))
      const point=p=>({x:p.x,y:p.y})
      r.orders.push({tick:at(r,now)+1,seat:player.seat,kind:b.kind,point:point(b.point),end:b.end?point(b.end):null,key:b.key})
      break
    }
    case 'pause':
      check(r.start,409)
      if(!r.paused)r.paused=now
      break
    case 'resume':
      check(r.start&&!r.awaiting?.length,409)
      if(r.paused){r.start+=now-r.paused;r.paused=null}
      break
    case 'leave':
      if(host)r.closed=true
      // Leaving before kickoff releases the device, not the invitation.
      // Only a host can revoke or replace the ticket.
      else if(!r.start){
        const {ticket,sequence,released={}}=r.seats[guest]
        if(sequence!==undefined)released[b.auth]=sequence
        r.seats[guest]={ticket,released}
      }
      else r.seats[guest].left=true
      break
    default:throw 400
  }
}
function view(r,b,now){
  const host=r.host===b.auth
  const cursor=integer(b.cursor,0,r.orders.length)?b.cursor:0
  return {room:r.id,closed:!!r.closed,ready:Object.keys(r.seats).filter(k=>r.seats[k].ready).map(Number),
    supportsMinutes:true,
    supportsObjectives:true,
    supportsHunt:true,
    supportsBoosts:Object.values(r.seats).every(p=>!p.ready||p.supportsBoosts===true),
    left:Object.keys(r.seats).filter(k=>r.seats[k].left).map(Number),
    ticket:host&&b.op==='invite'?r.seats[b.seat].ticket:undefined,
    awaiting:r.awaiting??[],match:r.match??null,tick:r.start?at(r,now):0,paused:!!r.paused,
    cursor,orders:r.orders.slice(cursor)}
}
export async function exchange(db,b) {
  check(b&&idOk(b.auth))
  if(b.op==='create'){
    const now=Date.now()
    check(buildOk(b.build))
    const r={id:token(),host:b.auth,seats:{},orders:[],build:b.build}
    await db.prepare('DELETE FROM rooms WHERE expires < ?').bind(now).run()
    await db.prepare('INSERT INTO rooms(id,revision,expires,body) VALUES(?,0,?,?)').bind(r.id,now+lifetime,JSON.stringify(r)).run()
    return view(r,b,now)
  }
  check(idOk(b.room))
  for(let n=0;n<6;n++){
    const row=await db.prepare('SELECT revision,expires,body FROM rooms WHERE id=?').bind(b.room).first()
    const now=Date.now()
    check(row&&row.expires>now,410)
    const r=JSON.parse(row.body)
    check(!r.closed||b.op==='poll',410)
    change(r,b,now)
    if(b.op!=='poll'){
      const res=await db.prepare('UPDATE rooms SET revision=revision+1,body=? WHERE id=? AND revision=?')
        .bind(JSON.stringify(r),r.id,row.revision).run()
      if(!res.meta.changes)continue
    }
    return view(r,b,now)
  }
  throw 409
}

export default {
  async fetch(req,env){
    const headers={'Access-Control-Allow-Origin':'*','Cache-Control':'no-store','Content-Type':'application/json'}
    const reply=(value,status=200)=>new Response(JSON.stringify(value),{status,headers})
    if(req.method==='OPTIONS')return new Response(null,{status:204,headers:{...headers,'Access-Control-Allow-Methods':'POST, GET, OPTIONS','Access-Control-Allow-Headers':'Content-Type'}})
    if(req.method==='GET')return reply({name:'Krinik-O-Virus',protocol:1})
    if(req.method!=='POST'||!req.headers.get('content-type')?.startsWith('text/plain'))return reply({},405)
    try{
      check(Number(req.headers.get('content-length'))<=4096,413)
      const body=await req.text()
      check(body.length<=4096,413)
      return reply(await exchange(env.DB,JSON.parse(body)))
    }catch(error){return reply({error:'Room request failed'},typeof error==='number'?error:400)}
  }
}

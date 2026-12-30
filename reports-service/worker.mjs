// Separate from room state. The public route accepts only the fields in the
// player's preview. An authenticated daily job imports and acknowledges them.
const game='https://mikalaikryvusha.github.io'
const day=86400000,limit=4096
const receipt=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
const number=(n,max)=>Number.isFinite(n)&&n>=0&&n<=max
const whole=(n,max)=>Number.isInteger(n)&&number(n,max)
function exact(v,keys){
  if(!v||typeof v!=='object'||Array.isArray(v))return false
  const allowed=keys.split(' ')
  return Object.keys(v).length===allowed.length&&allowed.every(k=>Object.hasOwn(v,k))
}
const identifier=v=>typeof v==='string'&&receipt.test(v)

function validStats(s){
  return exact(s,'frames fps p50 p95 p99 max over33 over50 over100 sim draw units')&&
    whole(s.frames,100000)&&number(s.fps,2000)&&whole(s.units,100000)&&
    [s.p50,s.p95,s.p99,s.max,s.sim,s.draw].every(v=>number(v,120000))&&
    s.p50<=s.p95&&s.p95<=s.p99&&s.p99<=s.max&&
    [s.over33,s.over50,s.over100].every(v=>whole(v,s.frames))&&s.over100<=s.over50&&s.over50<=s.over33
}

export function validReport(r){
  return exact(r,'schema id version build screen threads browser os gpu renderer target error stats')&&
    r.schema===1&&identifier(r.id)&&typeof r.version==='string'&&/^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(r.version)&&whole(r.build,99999999)&&
    Array.isArray(r.screen)&&r.screen.length===2&&r.screen.every(v=>whole(v,16384)&&v>0)&&whole(r.threads,1024)&&
    typeof r.browser==='string'&&/^(?:Chrome|Edge|Firefox|Safari|Opera|Samsung|Other)(?: \d{1,4})?$/.test(r.browser)&&
    ['Android','iOS','Windows','macOS','Linux','ChromeOS','Other'].includes(r.os)&&
    typeof r.gpu==='string'&&/^[a-zA-Z0-9 ().,_+:-]{1,120}$/.test(r.gpu)&&
    ['WebGL 2','Canvas 2D','Reduced'].includes(r.renderer)&&[30,60,120].includes(r.target)&&
    ['none','context-lost','render','timeout','incomplete'].includes(r.error)&&
    Array.isArray(r.stats)&&r.stats.length===4&&r.stats.every(validStats)&&
    r.stats[0].frames===r.stats.slice(1).reduce((n,s)=>n+s.frames,0)&&
    (r.error!=='none'||r.stats.every(s=>s.frames>0))
}

async function body(req){
  if(Number(req.headers.get('Content-Length'))>limit)throw 413
  const reader=req.body?.getReader()
  if(!reader)throw 400
  const bytes=new Uint8Array(limit)
  let length=0
  for(;;){
    const {value,done}=await reader.read()
    if(done)break
    if(length+value.length>limit){await reader.cancel();throw 413}
    bytes.set(value,length);length+=value.length
  }
  try{return JSON.parse(new TextDecoder().decode(bytes.subarray(0,length)))}catch{throw 400}
}

export default {
  async fetch(req,env){
    const path=new URL(req.url).pathname,origin=req.headers.get('Origin')
    const headers={'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',
      'Referrer-Policy':'no-referrer','Vary':'Origin'}
    const reply=(status,data={})=>new Response(status===204?null:JSON.stringify(data),{status,headers})
    try{
      if(path==='/submit'){
        if(!origin||(origin!==game&&origin!==env.PREVIEW_ORIGIN))return reply(403)
        headers['Access-Control-Allow-Origin']=origin
        if(req.method==='OPTIONS'){
          headers['Access-Control-Allow-Methods']='POST'
          headers['Access-Control-Allow-Headers']='Content-Type'
          return reply(204)
        }
        if(req.method!=='POST')return reply(405)
        if(req.headers.get('Content-Type')!=='application/json')return reply(415)
        const report=await body(req)
        if(!validReport(report))return reply(400)
        const now=Date.now()
        // A receipt cannot replace an existing payload. Bound storage and
        // importer work even when automated submissions ignore browser CORS.
        const write=await env.DB.prepare(`INSERT OR IGNORE INTO inbox(receipt,received,payload)
          SELECT ?,?,? WHERE (SELECT COUNT(*) FROM inbox WHERE received>?)<600
          AND (SELECT COUNT(*) FROM inbox WHERE received>?)<20`)
          .bind(report.id,now,JSON.stringify(report),now-day,now-60000).run()
        if(!write.meta.changes&&!await env.DB.prepare('SELECT 1 FROM inbox WHERE receipt=?').bind(report.id).first())
          return reply(429)
        return reply(202,{receipt:report.id})
      }
      if(path==='/')return reply(200,{service:'Krinik-O-Virus',schema:1})
      if(!['/pending','/ack'].includes(path)||req.method!=='POST'||!env.REPORT_QUEUE_KEY||
        req.headers.get('Authorization')!=='Bearer '+env.REPORT_QUEUE_KEY)return reply(404)
      if(path==='/pending'){
        await env.DB.prepare('DELETE FROM inbox WHERE received<?').bind(Date.now()-7*day).run()
        const {results}=await env.DB.prepare('SELECT receipt,received,payload FROM inbox WHERE payload IS NOT NULL ORDER BY sequence LIMIT 20').all()
        return reply(200,{reports:results.map(row=>({received:row.received,report:JSON.parse(row.payload)}))})
      }
      const {ids}=await body(req)
      if(!Array.isArray(ids)||!ids.length||ids.length>20||!ids.every(identifier))return reply(400)
      await env.DB.prepare('UPDATE inbox SET payload=NULL WHERE receipt IN ('+ids.map(()=>'?').join(',')+')').bind(...ids).run()
      return reply(204)
    }catch(error){return reply(Number.isInteger(error)?error:503)}
  }
}

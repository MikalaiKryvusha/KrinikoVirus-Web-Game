import { modeSeconds, metric, teamScores, createMatch, step, flag, moveFlag, score, STEP, dist2, RADIUS, MAX_FLAGS, MAX_MINUTES, queenView, dnaView } from '../web/match.js'
import { objectiveView, scoreTargets } from '../web/objectives.js'

const point = p => ({ x:Math.round(p.x), y:Math.round(p.y) })
const integer = (minimum,maximum) => ({type:'integer',minimum,maximum})
const coordinate = { x:integer(0,1280),y:integer(0,720) }
const rosterType={type:'array',minItems:2,maxItems:4,items:{type:'object',additionalProperties:false,
  properties:{role:{type:'string',enum:['human','ai']},team:integer(1,4),color:integer(1,8),level:integer(1,7),temper:integer(1,5)},
  required:['role','team','color']}}
export const actions = {
  start: ['Start a new 1280 by 720 match. You are turquoise. Time advances only on advance.',
    {seed:integer(0,4294967295),mode:{enum:Object.keys(modeSeconds),type:'string'},minutes:integer(1,MAX_MINUTES),target:{type:'integer',enum:scoreTargets},boosts:{type:'boolean'},level:integer(1,7),temper:integer(1,5),roster:rosterType}],
  look: ['Read both colonies, flags, visible growth sites, score and outcome.',{}],
  place: ['Plant one attraction flag at x,y. Origin is the top left.',coordinate,['x','y']],
  move: ['Move your flag from x,y to toX,toY in one action.',
    {...coordinate,toX:coordinate.x,toY:coordinate.y},['x','y','toX','toY']],
  remove: ['Remove one of your flags at the reported x,y.',coordinate,['x','y']],
  advance: ['Play forward in simulated seconds. Stops at the result.',{seconds:integer(1,90)},['seconds']]
}
const tools=Object.entries(actions).map(([name,[description,properties,required=[]]])=>({
  name,description,inputSchema:{type:'object',properties,required,additionalProperties:false}
}))
export {tools}

function validate(name,args){
  if(!Object.hasOwn(actions,name)) throw Error('Unknown action')
  const [,fields,required=[]]=actions[name]
  if(!args || typeof args!=='object' || Array.isArray(args)) throw Error('Expected named arguments')
  for(const key of required) if(!Object.hasOwn(args,key)) throw Error('Missing '+key)
  for(const [key,val] of Object.entries(args)) {
    if(!Object.hasOwn(fields,key)) throw Error('Unexpected '+key)
    const type=fields[key]
    if(type.type==='boolean'){
      if(typeof val!=='boolean')throw Error('Invalid '+key)
      continue
    }
    if(key==='roster'){
      if(!Array.isArray(val)||val.length<2||val.length>4 || val.some(p=>!p||!['ai','human'].includes(p.role)||
        Object.keys(p).some(k=>!Object.hasOwn(rosterType.items.properties,k)))||val.filter(p=>p.role==='human').length>1)
          throw Error('Use two to four colonies with at most one command seat')
      continue
    }
    if(type.enum ? !type.enum.includes(val) : !Number.isInteger(val)||val<type.minimum||val>type.maximum)
      throw Error('Invalid '+key)
  }
}

export function observe(m) {
  function colony(player,team) {
    const units=m.units.filter(u=>u.team===team)
    const sum=units.reduce((s,u)=>({x:s.x+u.x,y:s.y+u.y}),{x:0,y:0})
    return {role:player.role,team:player.team,color:player.color,level:player.level,temper:player.temper,count:player.count, born:player.born, kills:player.kills, score:m.hunt?player.huntScore:score(player),metric:metric(m,player),
      centre:units.length?point({x:sum.x/units.length,y:sum.y/units.length}):null,
      flags:player.flags.map(point)}
  }
  const colonies=m.players.map(colony)
  const me=m.players[m.human]
  const boostView=b=>b && {...point(b),kind:b.kind,owner:b.owner??null,secondsLeft:+((b.until-m.ticks)*STEP).toFixed(2)}
  const objective=objectiveView(m)
  if(objective?.flag)Object.assign(objective.flag,point(objective.flag))
  for(const p of objective?.points??[])Object.assign(p,point(p))
  const queen=queenView(m)
  if(queen)Object.assign(queen,point(queen))
  return { colonies,teamScores:Object.fromEntries(teamScores(m)),objective,queen,dna:dnaView(m),winnerTeam:m.winner,metricUnit:m.mode==='survival'?'ticks':m.objective||m.hunt?'points':'count',seconds:+(m.ticks*STEP).toFixed(2), mode:m.mode,limitSeconds:m.limitSeconds,
    boosts:m.boosts?{item:boostView(m.boosts.item),active:boostView(m.boosts.active),
      effects:m.boosts.effects.flatMap(Object.values).map(boostView)}:null,
    result:m.winner===null?'playing':m.winner===-1?'draw':!me?'finished':m.winner===me.team?'win':'loss',
    you:colonies[m.human]??null, rival:colonies.find(p=>p.team!==me?.team),
    sites:m.sites.map(p=>({...point(p),counts:m.players.map((_,team)=>
      m.units.filter(u=>u.team===team&&dist2(u,p)<=RADIUS**2).length)})) }
}

export function createSession() {
  let m, seed
  return (name,args={})=>{
    validate(name,args)
    if(name==='start'){
      const proposed=args.seed??(Date.now()>>>0)
      const entries=args.roster?.map(p=>({level:4,temper:3,...p}))
      m=createMatch(1280,720,proposed,args.mode??'last',true,args.level??4,args.temper??3,entries,args.boosts,args.minutes,args.target)
      seed=proposed
    }
    if(!m) throw Error('Start a match first')
    if(['place','remove','move'].includes(name)&&!m.players[m.human]?.count)throw Error('No active command seat')
    if(name==='place'||name==='remove'){
      if(m.winner!==null) throw Error('Match over')
      const flags=m.players[m.human].flags
      const occupied=flags.some(p=>dist2(p,args)<=25**2)
      if(name==='remove'&&!occupied) throw Error('No flag here')
      if(name==='place'&&occupied) throw Error('Flag already here')
      if(name==='place'&&flags.length>=MAX_FLAGS) throw Error('Flag limit reached')
      flag(m,m.human,args)
    }
    if(name==='move') {
      const source=m.players[m.human].flags.find(p=>p.x===args.x&&p.y===args.y)
      if(!moveFlag(m,m.human,source,{x:args.toX,y:args.toY}))throw Error('Invalid flag move')
    }
    if(name==='advance') for(let i=0;i<args.seconds/STEP&&m.winner===null;i++) step(m)
    return {seed,...observe(m)}
  }
}

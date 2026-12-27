import { createMatch, step, flag, moveFlag, score, STEP, dist2, RADIUS, MAX_FLAGS } from '../web/match.js'

const point = p => ({ x:Math.round(p.x), y:Math.round(p.y) })
const integer = (minimum,maximum) => ({type:'integer',minimum,maximum})
const coordinate = { x:integer(0,1280),y:integer(0,720) }
export const actions = {
  start: ['Start a new 1280 by 720 match. You are turquoise. Time advances only on advance.',
    {seed:integer(0,4294967295),mode:{enum:['last','time'],type:'string'},level:integer(1,5),temper:integer(1,5)}],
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
    if(type.enum ? !type.enum.includes(val) : !Number.isInteger(val)||val<type.minimum||val>type.maximum)
      throw Error('Invalid '+key)
  }
}

export function observe(m) {
  function colony(player,team) {
    const units=m.units.filter(u=>u.team===team)
    const sum=units.reduce((s,u)=>({x:s.x+u.x,y:s.y+u.y}),{x:0,y:0})
    return {count:player.count, born:player.born, kills:player.kills, score:score(player),
      centre:units.length?point({x:sum.x/units.length,y:sum.y/units.length}):null,
      flags:player.flags.map(point)}
  }
  return { seconds:+(m.ticks*STEP).toFixed(2), mode:m.mode,
    result:m.winner===null?'playing':m.winner===-1?'draw':m.winner===0?'win':'loss',
    you:colony(m.players[0],0), rival:colony(m.players[1],1),
    sites:m.sites.map(p=>({...point(p),counts:m.players.map((_,team)=>
      m.units.filter(u=>u.team===team&&dist2(u,p)<=RADIUS**2).length)})) }
}

export function createSession() {
  let m, seed
  return (name,args={})=>{
    validate(name,args)
    if(name==='start'){
      seed=args.seed??(Date.now()>>>0)
      m=createMatch(1280,720,seed,args.mode??'last',true,args.level??3,args.temper??3)
    }
    if(!m) throw Error('Start a match first')
    if(name==='place'||name==='remove'){
      if(m.winner!==null) throw Error('Match over')
      const flags=m.players[0].flags
      const occupied=flags.some(p=>dist2(p,args)<=25**2)
      if(name==='remove'&&!occupied) throw Error('No flag here')
      if(name==='place'&&occupied) throw Error('Flag already here')
      if(name==='place'&&flags.length>=MAX_FLAGS) throw Error('Flag limit reached')
      flag(m,0,args)
    }
    if(name==='move') {
      const source=m.players[0].flags.find(p=>p.x===args.x&&p.y===args.y)
      if(!moveFlag(m,0,source,{x:args.toX,y:args.toY}))throw Error('Invalid flag move')
    }
    if(name==='advance') for(let i=0;i<args.seconds/STEP&&m.winner===null;i++) step(m)
    return {seed,...observe(m)}
  }
}

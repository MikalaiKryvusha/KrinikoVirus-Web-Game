import { createInterface } from 'node:readline'
import { createSession } from './play.mjs'

const play=createSession()
const lines=process.argv.slice(2)
if(!lines.length && process.stdin.isTTY) console.error('start [seed] [last|time|domination|ctf|growth|survival|hunt] [level] [temper] [minutes] · look · place x y · move x y toX toY · remove x y · advance seconds · quit')
for await (const line of lines.length?lines:createInterface({input:process.stdin})) {
  const [name,...args]=line.trim().split(/\s+/)
  if(!name)continue
  if(name==='quit') break
  try {
    if(name==='start'&&args[0]?.startsWith('{')){
      console.log(JSON.stringify(play(name,JSON.parse(args.join(' ')))))
      continue
    }
    const keys=name==='start'?['seed','mode','level','temper','minutes']:name==='advance'?['seconds']:name==='look'?[]:name==='move'?['x','y','toX','toY']:['x','y']
    if(args.length>keys.length) throw Error('Too many arguments')
    const params=Object.fromEntries(args.map((val,i)=>[keys[i],keys[i]==='mode'?val:Number(val)]))
    console.log(JSON.stringify(play(name,params)))
  }catch(error){
    console.log(JSON.stringify({error:error.message}))
    if(lines.length)process.exitCode=1
  }
}

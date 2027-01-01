// Browser-only observer. The engine never reads a sample to decide a move.
// [TESTED: 2026-12-29 · testcases/reports/2026-12-29_220.md]
import {teamScores} from './match.js'
import {TICKS_PER_SECOND} from './objectives.js'

// Deathmatch ranks teams by survivors.
export function standings(m){
  if(m.mode!=='last')return teamScores(m)
  const alive=new Map()
  for(const p of m.players)alive.set(p.team,(alive.get(p.team)??0)+p.count)
  return alive
}

export class MatchHistory {
  constructor(m){this.reset(m)}

  // A rewind replaces the players on the same match object. Start at tick
  // zero again, before applying the first command from the relay.
  reset(m){
    this.teams=[...standings(m).keys()]
    this.initial=m.players.map(p=>p.count)
    this.samples=new Map()
    this.events=[]
    this.leader=null
    this.owners={}
    this.flag=null
    this.hunter=m.hunt?.queen?.team
    const start=this.snapshot(m,standings(m))
    this.samples.set(0,start)
    this.peaks=m.players.map(()=>start)
  }

  // The final report includes the starting swarm. Harvest points still
  // count only births during play, so never change the engine counter.
  totalBorn(player){
    return this.initial[player.id]+player.born
  }

  // The graph, colony details and summary include every cause of death.
  totalLost(player){
    return this.totalBorn(player)-player.count
  }

  snapshot(m,scores){
    return {tick:m.ticks,count:m.players.map(p=>p.count),
      lost:m.players.map(p=>this.totalLost(p)),
      score:this.teams.map(team=>scores.get(team))}
  }

  record(m){
    const tick=m.ticks,scores=standings(m)
    let frame
    const sample=()=>frame??=this.snapshot(m,scores)
    const event=(kind,team,what='')=>{
      this.events.push({kind,team,what,tick})
      this.samples.set(tick,sample())
    }
    if(tick%TICKS_PER_SECOND===0)this.samples.set(tick,sample())
    // Keep only the first frame of the current maximum per colony.
    for(const p of m.players)if(p.count>this.peaks[p.id].count[p.id])this.peaks[p.id]=sample()
    for(const point of m.objective?.points??[]){
      const before=this.owners[point.name]??null
      if(before!==point.team){
        event(point.team?'capture':'neutral',point.team??before,point.name)
        this.owners[point.name]=point.team
      }
    }
    const carrier=m.objective?.flag?.team??null
    if(carrier!==this.flag){
      event(carrier?'picked':'dropped',carrier??this.flag)
      this.flag=carrier
    }
    const hunter=m.hunt?.queen?.team
    if(hunter!==this.hunter){
      if(hunter!=null)event('newHunter',m.players[hunter].team,hunter)
      this.hunter=hunter
    }
    // A tie followed by the same sole leader is not a change of lead.
    let best=-1,leader=null
    for(const [team,value] of scores){
      if(value>best){best=value;leader=team}
      else if(value===best)leader=null
    }
    if(leader!==null&&leader!==this.leader){
      event('lead',leader)
      this.leader=leader
    }
    if(m.winner!==null){
      for(const peak of this.peaks)this.samples.set(peak.tick,peak)
      event(m.winner===-1?'tied':'won',m.winner)
    }
  }
}

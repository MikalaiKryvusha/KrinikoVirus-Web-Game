// The browser supplies display opportunities. Only throttle the canvas, never
// input, simulation or room replay. See researches/17_render_rate.md.
// [TESTED: 2026-12-29 · testcases/reports/2026-12-29_fps.md]
export const frameRates=[30,60,120]
const SAMPLE_COUNT=25
const STARTUP_WINDOWS=4
// Two timestamps rounded to 2 ms can differ from the true interval by
// almost 2 ms. Preserve the deadline instead of skipping an entire frame.
const CLOCK_TOLERANCE_MS=2

export class FrameRate {
  constructor(saved){
    this.detected=null
    this.choose(saved)
  }
  choose(value){
    this.choice=frameRates.find(rate=>String(rate)===value)??null
    this.restart()
  }
  restart(){
    this.samples=[]
    this.windows=0
    this.previous=null
    this.next=null
  }
  get target(){return this.choice??this.detected??60}

  // Use the lower quartile. Missed refreshes lengthen startup intervals,
  // while a single unusually short interval is poor evidence of a fast screen.
  // Never save the estimate. A new launch may be on another display.
  measure(now){
    if(this.choice || this.windows===STARTUP_WINDOWS)return false
    const elapsed=now-this.previous
    if(this.previous!==null && elapsed>0)this.samples.push(elapsed)
    this.previous=now
    if(this.samples.length!==SAMPLE_COUNT)return false
    this.samples.sort((a,b)=>a-b)
    // Average the cluster near that quartile. For example, an 89 Hz
    // display can report a mixture of 10 and 12 ms intervals.
    const typical=this.samples[Math.floor(SAMPLE_COUNT/4)]
    const cluster=this.samples.filter(ms=>Math.abs(ms-typical)<=CLOCK_TOLERANCE_MS)
    const hz=Math.round(1000*cluster.length/cluster.reduce((sum,ms)=>sum+ms,0))
    const nearest=frameRates.reduce((best,n)=>Math.abs(n-hz)<=Math.abs(best-hz)?n:best)
    this.samples.length=0
    // Let subsequent windows correct a slow startup. Heavy scenes later in
    // the match must not lower a display estimate we have already observed.
    this.windows++
    if(this.windows>1 && nearest<=this.detected)return false
    this.detected=nearest
    this.next=null
    return true
  }

  // Keep the fractional remainder across refreshes (e.g. 144 Hz to 120).
  // After missing an entire period, resume from now without catching up.
  due(now){
    if(this.next!==null && now+CLOCK_TOLERANCE_MS<this.next)return false
    const period=1000/this.target
    const missed=this.next===null||now-this.next>=period
    this.next=(missed?now:this.next)+period
    return true
  }
}

// [TESTED: 2026-12-29 · testcases/reports/2026-12-29_fps.md] Browser timestamps are milliseconds.
import test from 'node:test'
import assert from 'node:assert/strict'
import {FrameRate} from '../web/frames.js'

function sample(rate,hz){
  let now=0
  for(let i=0;i<50;i++){
    rate.measure(Math.round(now*10)/10)
    now+=1000/hz*(i%7===0?2:1)
  }
}
test('visible cadence selects the nearest render rate despite missed callbacks',()=>{
  for(const [hz,target] of [[24,30],[30,30],[44,30],[45,60],[50,60],[59.94,60],
    [60,60],[75,60],[89,60],[90,120],[100,120],[120,120],[144,120],[240,120]]){
    const rate=new FrameRate(null)
    sample(rate,hz)
    assert.equal(rate.target,target,hz+' Hz')
    assert.equal(rate.choice,null)
  }
})
test('slow startup and isolated short intervals do not mask the display cadence',()=>{
  const rate=new FrameRate('auto')
  let now=0
  for(const ms of [31,31,31,31,280,31,15,16,15,16,15,6,24,16,15,16,15,16,15,30,16,15,30,15,15,16]){
    rate.measure(now)
    now+=ms
  }
  assert.equal(rate.target,60)
  rate.restart()
  now=0
  for(let i=0;i<30;i++){
    rate.measure(now)
    now+=i<15?1000/30:1000/60
  }
  assert.equal(rate.target,60)
})
test('a busy first window can recover when loading finishes',()=>{
  const rate=new FrameRate('auto')
  let t=0
  for(let i=0;i<30;i++)rate.measure(t+=1000/30)
  assert.equal(rate.target,30)
  for(let i=0;i<30;i++)rate.measure(t+=1000/60)
  assert.equal(rate.target,60)
  for(let i=0;i<30;i++)rate.measure(t+=1000/120)
  assert.equal(rate.target,120)
  for(let i=0;i<50;i++)rate.measure(t+=1000/30)
  assert.equal(rate.target,120)
  rate.restart()
  sample(rate,30)
  assert.equal(rate.target,30)
})
test('manual settings take priority even during detection, auto can remeasure',()=>{
  for(const saved of [null,'','0','59','90','60.0','Infinity','corrupt','auto']){
    const rate=new FrameRate(saved)
    assert.equal(rate.choice,null)
    sample(rate,120)
    assert.equal(rate.target,120)
    rate.restart()
    sample(rate,30)
    assert.equal(rate.target,30)
  }
  for(const saved of ['30','60','120']){
    const rate=new FrameRate(saved)
    sample(rate,75)
    assert.equal(rate.target,+saved)
    rate.choose('auto')
    rate.measure(1)
    rate.choose('30')
    sample(rate,120)
    assert.equal(rate.target,30)
    rate.choose('auto')
    sample(rate,120)
    assert.equal(rate.target,120)
  }
})
test('coarse clocks preserve the target and the phase of a steady display',()=>{
  for(const resolution of [1,2])for(const offset of [0,.25,.5,.75,1,1.25,1.5,1.75]){
    for(const hz of [30,45,60,75,89,90,120,144]){
      const time=i=>Math.round((offset+i*1000/hz)/resolution)*resolution
      const automatic=new FrameRate('auto')
      for(let i=0;i<110;i++)automatic.measure(time(i))
      const trace=JSON.stringify({hz,resolution,offset})
      assert.equal(automatic.target,hz<45?30:hz<90?60:120,trace)
      for(const target of [30,60,120]){
        const rate=new FrameRate(String(target))
        let draws=0
        for(let i=0;i<hz;i++)if(rate.due(time(i)))draws++
        assert.ok(Math.abs(draws-Math.min(hz,target))<=1,trace+' '+target+' target, '+draws+' draws')
      }
    }
  }
})
test('a second of draws is bounded by both rates without drift or a burst after stalls',()=>{
  for(const hz of [24,30,50,60,75,90,120,144,165,240]){
    for(const target of [30,60,120]){
      const rate=new FrameRate(String(target))
      let draws=0
      for(let i=0;i<hz*10;i++)if(rate.due(Math.round(i*10000/hz)/10))draws++
      assert.ok(Math.abs(draws-10*Math.min(hz,target))<=1,JSON.stringify({hz,target,draws}))
      assert.ok(rate.due(40000))
      assert.equal(rate.due(40001),false)
    }
  }
})

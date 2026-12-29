// The hook that keeps the computer players up with the rules of the game.
import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,mkdirSync,writeFileSync,rmSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
const hook=resolve('tools/hooks/ai-follows-rules.mjs')

test('a commit that changes a rule needs the players and a test, or a reason',()=>{
  const cwd=mkdtempSync(join(tmpdir(),'kv-hook-'))
  const git=(...args)=>execFileSync('git',['-c','user.name=t','-c','user.email=t@example.com','-c','core.autocrlf=false',...args],{cwd,encoding:'utf8',stdio:['ignore','pipe','ignore']})
  const put=(file,text)=>writeFileSync(join(cwd,file),text)
  const denied=(command='git commit -q -m "feat: rule"',tool='Bash')=>{
    const out=execFileSync(process.execPath,[hook],{input:JSON.stringify({tool_name:tool,tool_input:{command},cwd}),encoding:'utf8'})
    return out&&JSON.parse(out).hookSpecificOutput.permissionDecision==='deny'?JSON.parse(out).hookSpecificOutput.permissionDecisionReason:null
  }
  const staged=(...files)=>{git('reset','-q');if(files.length)git('add',...files)}
  try{
    git('init','-q');mkdirSync(join(cwd,'web'));mkdirSync(join(cwd,'tests'))
    for(const f of ['match','boostrules','objectives','ai','mind','skills','strategy','paint'])put('web/'+f+'.js','export const a=1\n')
    put('tests/a.test.mjs','1\n')
    git('add','.');git('commit','-q','-m','start')
    put('web/match.js','export const a=2\n');put('web/mind.js','export const a=2\n');put('web/paint.js','export const a=2\n');put('tests/a.test.mjs','2\n')
    staged('web/paint.js')
    assert.equal(denied(),null,'no rule file in the commit')
    staged('web/match.js')
    assert.match(denied(),/computer players.*and a test/)
    assert.match(denied('git -c core.x=y commit -F none.txt','PowerShell'),/match\.js/)
    assert.equal(denied('git status'),null)
    assert.equal(denied('git log --grep commit'),null)
    staged('web/match.js','web/mind.js')
    assert.match(denied(),/lacks a test/)
    staged('web/match.js','tests/a.test.mjs')
    assert.match(denied(),/lacks the computer players/)
    staged('web/match.js','web/mind.js','tests/a.test.mjs')
    assert.equal(denied(),null,'rule, players and test together')
    // The reason stands in the message or in its file, and it is not empty.
    staged('web/match.js')
    put('message.txt','perf: grid\n\nAI: a faster grid, no rule of the game changed\n')
    assert.equal(denied('git commit -F message.txt'),null)
    assert.ok(denied('git commit -m "perf: grid\n\nAI: no"'))
    // Everything still waits in the working tree.
    staged()
    git('checkout','-q','--','web/mind.js')
    assert.ok(denied('git add web/match.js && git commit -m x'))
    assert.ok(denied('git commit -am x'))
    // A comment is no rule.
    put('web/match.js','// what a means\nexport const a=1\n')
    staged('web/match.js')
    assert.equal(denied(),null)
  }finally{rmSync(cwd,{recursive:true,force:true})}
})

test('the hook is wired for both agents',()=>{
  for(const file of ['.claude/settings.json','.codex/hooks.json']){
    const groups=JSON.parse(readFileSync(file,'utf8')).hooks.PreToolUse
    assert.ok(groups.some(g=>JSON.stringify(g.hooks).includes('ai-follows-rules.mjs')&&/Bash/.test(g.matcher)),file)
  }
})

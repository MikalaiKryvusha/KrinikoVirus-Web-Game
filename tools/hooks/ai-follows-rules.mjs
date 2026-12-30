// The owner's rule of 30 December 2026, 00:37: whoever changes a rule of the
// game teaches it to the computer players in the same change. This hook runs
// before every shell command of an agent and stops a git commit that changes a
// rule file while the computer players or the tests stay as they were.
//
// A change that touches no rule, for example a faster grid, says so in the
// commit message with one line:   AI: <why the players need nothing new>
//
// The hook works out which files the command would commit: what lies in the
// index, what a "git add" in the same command brings, "-a", and paths behind
// "git commit". Files that only wait in the working tree do not count.
//
// Wired in .claude/settings.json and .codex/hooks.json. tests/hooks.test.mjs
// proves it. The steps stand in HOUSE_RULES.md.
import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
const RULES=['web/match.js','web/objectives.js','web/boostrules.js']
const PLAYERS=['web/ai.js','web/mind.js','web/skills.js','web/strategy.js']
const input=JSON.parse(readFileSync(0,'utf8')||'{}')
const command=String(input.tool_input?.command??'')
if(!/\bgit\b[^]*\bcommit\b/.test(command))process.exit(0)

// Split a command line into commands and words. Quotes hold a word together,
// texts of several lines (<<EOF, @'…'@) are messages and hold no commands.
function commands(text){
  const plain=text.replace(/<<-?\s*(['"]?)(\w+)\1[^\n]*\n[^]*?\n\s*\2\b/g,'').replace(/@(['"])\r?\n[^]*?\n\1@/g,"''")
  const list=[[]]
  let word='',open=false,quote=''
  const end=()=>{if(open)list.at(-1).push(word);word='';open=false}
  for(let i=0;i<plain.length;i++){
    const c=plain[i]
    if(quote){
      if(c===quote)quote=''
      else if(c==='\\'&&quote==='"'&&/["\\$`]/.test(plain[i+1]??''))word+=plain[++i]
      else word+=c
    }else if(c==='"'||c==="'"){quote=c;open=true}
    else if(/[;&|\n(){}]/.test(c)){end();if(list.at(-1).length)list.push([])}
    else if(/\s/.test(c))end()
    else{word+=c;open=true}
  }
  end()
  return list
}
// Options of git and of commit that take the next word with them.
const WITH_WORD=new Set(['-c','-C','--git-dir','--work-tree','--namespace','--exec-path'])
const COMMIT_WORD=new Set(['-m','--message','-F','--file','-C','--reuse-message','-c','--reedit-message','-t','--template','--author','--date','--fixup','--squash','--cleanup','--trailer','--pathspec-from-file'])

let cwd=input.cwd||process.cwd()
const git=(...args)=>{try{return execFileSync('git',args,{cwd,encoding:'utf8',maxBuffer:64e6,stdio:['ignore','pipe','ignore']})}catch{return ''}}
const names=(...args)=>git(...args).split('\n').map(f=>f.trim()).filter(Boolean)
const changed=(...paths)=>names('diff','HEAD','--name-only','--',...paths)
const fresh=(...paths)=>names('ls-files','--full-name','-o','--exclude-standard','--',...paths)

let message=command,commits=null
// Which files go in, and whether their text comes from the index or the tree.
const files=new Map()
for(const words of commands(command)){
  if((words[0]==='cd'||/^Set-Location$/i.test(words[0]??''))&&words[1])cwd=resolve(cwd,words[1])
  const start=words.findIndex(w=>/(?:^|[\\/])git(?:\.exe)?$/.test(w))
  if(start<0)continue
  let i=start+1
  for(;words[i]?.startsWith('-');i++)if(WITH_WORD.has(words[i])){if(words[i]==='-C'&&words[i+1])cwd=resolve(cwd,words[i+1]);i++}
  const verb=words[i],rest=words.slice(i+1)
  if(verb==='add'||verb==='stage'){
    const paths=rest.filter(w=>!w.startsWith('-')),all=rest.some(w=>/^(?:-A|--all)$/.test(w)),known=rest.some(w=>/^(?:-u|--update)$/.test(w))
    if(paths.length||all||known){
      const where=paths.length?paths:['.']
      for(const f of [...changed(...where),...known?[]:fresh(...where)])files.set(f,'tree')
    }
  }else if(verb==='commit'){
    commits=true
    const paths=[]
    let all=false,also=false
    for(let k=0;k<rest.length;k++){
      const w=rest[k]
      if(w==='--'){paths.push(...rest.slice(k+1));break}
      if(!w.startsWith('-')){paths.push(w);continue}
      if(w==='--all')all=true
      if(w==='--include')also=true
      const file=w.match(/^--file=(.+)$/)?.[1]??(/^(?:--file|-\w*F)$/.test(w)?rest[k+1]:null)
      if(file)try{message+='\n'+readFileSync(resolve(cwd,file),'utf8')}catch{}
      // A cluster such as -am: letters up to the first one that takes a word.
      if(/^-[a-zA-Z]/.test(w)&&!w.startsWith('--')){
        const flags=w.slice(1).split(/(?<=^[^mFCct]*[mFCct])/)[0]
        if(flags.includes('a'))all=true
        if(flags.includes('i'))also=true
        if(/[mFCct]$/.test(flags)&&flags.length===w.length-1)k++
      }else if(COMMIT_WORD.has(w))k++
    }
    // Paths behind the commit replace the index, -i adds them to it.
    const index=names('diff','--cached','--name-only')
    if(paths.length&&!also){files.clear();for(const f of changed(...paths))files.set(f,'tree')}
    else{
      for(const f of index)if(!files.has(f))files.set(f,'index')
      for(const f of all?changed():paths.length?changed(...paths):[])files.set(f,'tree')
    }
    break
  }
}
if(!commits)process.exit(0)

// Comments and empty lines change no rule.
const bare=text=>text.replaceAll('\r\n','\n').replace(/^[ \t]*\/\*[^]*?\*\/[ \t]*$/gm,'').split('\n').map(l=>l.trimEnd()).filter(l=>l&&!/^\s*\/\//.test(l)).join('\n')
const root=git('rev-parse','--show-toplevel').trim()||cwd
const now=file=>{if(files.get(file)==='index')return git('show',':'+file);try{return readFileSync(resolve(root,file),'utf8')}catch{return ''}}
const code=file=>files.has(file)&&bare(now(file))!==bare(git('show','HEAD:'+file))
const rules=RULES.filter(code)
if(!rules.length)process.exit(0)
if(/(?:^\s*|-m\s*["']|--message[=\s]["'])AI: \S.{14,}/m.test(message))process.exit(0)
const missing=[]
if(!PLAYERS.some(code))missing.push('the computer players ('+PLAYERS.join(', ')+')')
if(![...files.keys()].some(f=>/^tests\/.*\.mjs$/.test(f)))missing.push('a test that fails while they do not know the rule')
if(!missing.length)process.exit(0)
console.log(JSON.stringify({hookSpecificOutput:{hookEventName:'PreToolUse',permissionDecision:'deny',
  permissionDecisionReason:'The rules changed in '+rules.join(', ')+', but this commit lacks '+missing.join(' and ')+
    '. The owner, 30 December 2026: every change of the rules is taught to the computer players at once. Follow the steps in HOUSE_RULES.md, then commit both together. If no rule of the game changed, add one line to the commit message, "AI: " and the reason.'}}))

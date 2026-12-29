// The owner's rule of 30 December 2026, 00:37: whoever changes a rule of the
// game teaches it to the computer players in the same change. This hook runs
// before every shell command of an agent and stops a git commit that changes a
// rule file while the computer players or the tests stay as they were.
//
// A change that touches no rule, for example a faster grid, says so in the
// commit message with one line:   AI: <why the players need nothing new>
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
// "git commit", also with options such as -c or -C in between.
if(!/\bgit\b(?:\s+-{1,2}\S+(?:\s+(?!commit\b)\S+)?)*\s+commit\b/.test(command))process.exit(0)
const cwd=input.cwd||process.cwd()
const git=(...args)=>{try{return execFileSync('git',args,{cwd,encoding:'utf8',maxBuffer:64e6,stdio:['ignore','pipe','ignore']})}catch{return ''}}
// With "git add" or "-a" in the same command the index is not final yet.
const pending=/\bgit\b[^\n;&|]*\sadd\b/.test(command)||/\scommit\b[^\n;&|]*\s(?:-[a-z]*a[a-z]*|--all)\b/.test(command)
const against=pending?['HEAD']:['--cached']
const files=git('diff',...against,'--name-only').split('\n').map(f=>f.trim()).filter(Boolean)
// Comments and empty lines change no rule.
const code=file=>files.includes(file)&&git('diff',...against,'-U0','--ignore-space-at-eol','--',file).split('\n')
  .some(line=>/^[+-](?![+-]{2} )/.test(line)&&!/^[+-]\s*(?:\/\/.*)?$/.test(line))
const rules=RULES.filter(code)
if(!rules.length)process.exit(0)
let message=command
const from=command.match(/(?:-F|--file)[=\s]+(?:"([^"]+)"|'([^']+)'|(\S+))/)
if(from)try{message+='\n'+readFileSync(resolve(cwd,from[1]??from[2]??from[3]),'utf8')}catch{}
if(/^\s*AI: \S.{14,}/m.test(message))process.exit(0)
const missing=[]
if(!PLAYERS.some(code))missing.push('the computer players ('+PLAYERS.join(', ')+')')
if(!files.some(f=>/^tests\/.*\.mjs$/.test(f)))missing.push('a test that fails while they do not know the rule')
if(!missing.length)process.exit(0)
console.log(JSON.stringify({hookSpecificOutput:{hookEventName:'PreToolUse',permissionDecision:'deny',
  permissionDecisionReason:'The rules changed in '+rules.join(', ')+', but this commit lacks '+missing.join(' and ')+
    '. The owner, 30 December 2026: every change of the rules is taught to the computer players at once. Follow the steps in HOUSE_RULES.md, then commit both together. If no rule of the game changed, add one line to the commit message, "AI: " and the reason.'}}))

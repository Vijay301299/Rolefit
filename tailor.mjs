import {skills,softSkills,sharedPhrases} from './synonyms.js'
import {ignoredWords,ignoredPhrases,jobTitles} from './ignored-terms.js'
export const heading=/^(?:(?:professional|technical|key|core|work|career|relevant|employment|personal|educational|academic|additional|functional|project|software) )?(?:summary|profile|objective|skills(?: & tools)?|competencies|expertise|experience|history|education|qualifications|projects|certificates|certifications|achievements|languages|interests|details|training|awards|highlights|tools|responsibilities|strengths|declaration)[: ]*$/i

// Keep the original spelling and offsets so explanations and line references
// use exactly the same matches as the score. Punctuation ends a phrase.
const words=/[\p{L}\p{N}]+(?:\+\+|#)?|[&/]/gu
const key=token=>token==='&'?'and':token.toLowerCase()
const title=new Set(jobTitles.flatMap(name=>[name,name+'s']))
const ignored=new Set([...ignoredWords,...title])
const dictionary=new Map()
// Only vary known noun endings. Never stem acronyms (MIS, GST) or split phrases.
const nounForms=new Map([
 ['analysis','analyses'],['reconciliation','reconciliations'],['transaction','transactions'],
 ['variance','variances'],['accrual','accruals'],['audit','audits'],['valuation','valuations'],
 ['allocation','allocations'],['report','reports'],['statement','statements'],['schedule','schedules'],
 ['note','notes'],['entry','entries'],['invoice','invoices'],['calculation','calculations'],
 ['payment','payments'],['return','returns'],['settlement','settlements'],['trail','trails'],
 ['formula','formulas'],['function','functions'],['asset','assets'],['table','tables'],
])
const soft=new Set(softSkills.map(row=>row[0]))
export const isSoft=term=>soft.has(term)
function add(spelling,labels){
 const parts=spelling.match(words).map(key)
 if(parts.length===1&&ignored.has(parts[0]))return
 let branch=dictionary
 for(const word of parts){
  if(!branch.has(word))branch.set(word,new Map())
  branch=branch.get(word)
 }
 branch.labels=labels
}
for(const [label,...aliases] of [...skills,...softSkills]){
 for(const spelling of [label,...aliases]){
  add(spelling,[label])
  const last=spelling.split(' ').pop().toLowerCase()
  for(const [one,many] of nounForms){
   if(last===one||last===many)add(spelling.slice(0,-last.length)+(last===one?many:one),[label])
  }
 }
}
for(const [phrase,...labels] of sharedPhrases)add(phrase,labels)
for(const phrase of ignoredPhrases)add(phrase,[])
function scan(text,requested){
 const tokens=[]
 // Email and URL fragments are not skill evidence. Mask them without moving offsets.
 const clean=text.replace(/(?:https?:\/\/|www\.)\S+|\S+@\S+/gi,s=>' '.repeat(s.length))
 let line=0,last=0
 for(const m of clean.matchAll(words)){
  const gap=text.slice(last,m.index)
  const breaks=(gap.match(/\n/g)||[]).length
  line+=breaks
  last=m.index+m[0].length
  tokens.push({value:key(m[0]),start:m.index,end:last,line,
   joined:breaks<2&&(/^[\s‐‑–—-]*$/.test(gap)||/^\.\s*$/.test(gap)&&tokens.at(-1)?.value==='vs'||gap==='.'&&
     /^(?:g|a|p|tally|react|node)$/.test(tokens.at(-1)?.value))})
 }
 const hits=new Map(),spans=[]
 for(let i=0;i<tokens.length;){
  let node=dictionary,labels,finish,requestedName,requestedEnd
  // Longest phrase wins. Explicit slash phrases like debit/credit notes are atomic.
  for(let j=i;j<tokens.length&&(j===i||tokens[j].joined);j++){
   node=node.get(tokens[j].value)
   if(!node)break
   if(node.labels){
    labels=node.labels;finish=j
    if(labels.length===1&&requested?.has(labels[0])){requestedName=labels[0];requestedEnd=j}
   }
  }
  if(!labels){i++;continue}
  const start=i,end=tokens[finish],next=tokens[finish+1]
  i=finish+1
  if(!labels.length||next?.joined&&next.line===end.line&&title.has(next.value))continue
  // Allow narrower evidence for a broader request, never the reverse.
  let proofEnd=finish
  if(labels.length===1&&!requested?.has(labels[0])){
   if(requestedName){labels=[requestedName];proofEnd=requestedEnd}
   else if(requested?.has('Reconciliation')&&/ reconciliation$/i.test(labels[0]))labels=['Reconciliation']
   else if(requested?.has('Variance analysis')&&/ variance analysis$/i.test(labels[0]))labels=['Variance analysis']
  }
  spans.push({start,finish,proofEnd,labels})
 }
 // A slash outside a known phrase separates skills only when both sides are recognised.
 for(const [i,{start,finish,proofEnd,labels}] of spans.entries()){
  if(tokens[start-1]?.value==='/'&&spans[i-1]?.finish!==start-2)continue
  if(tokens[finish+1]?.value==='/'&&spans[i+1]?.start!==finish+2)continue
  const first=tokens[start],last=tokens[proofEnd]
  for(const name of labels){
   const hit=hits.get(name)
   if(hit){hit.count++;continue}
   hits.set(name,{wording:text.slice(first.start,last.end).replace(/\s+/g,' '),
    line:first.line,last:last.line,count:1})
  }
 }
 return hits
}
function sourceLines(job,missing,hits){
 const lines=job.split('\n'),quotes=new Map()
 for(const name of missing){
  const hit=hits.get(name)
  if(hit)quotes.set(name,{number:hit.line+1,end:hit.last+1,line:lines.slice(hit.line,hit.last+1).join('\n')})
 }
 return quotes
}
export function evidence(job,missing){return sourceLines(job,missing,scan(job))}
export function tailor(res,job,role=""){
const wanted=scan(job),known=scan(res,wanted)
const matches=[],missing=[],reasons=new Map(),sources=sourceLines(res,known.keys(),known)
for(const [name,hit] of wanted){
 const proof=known.get(name)
 if(proof){
  matches.push(name)
  reasons.set(name,{resume:proof.wording,job:hit.wording,source:sources.get(name)})
 }else missing.push(name)
}
const quotes=sourceLines(job,missing,wanted)
const scores=new Map()
function score(s){
 if(!scores.has(s)){
  let total=0
  for(const name of scan(s,wanted).keys()){
   const entry=wanted.get(name)
   if(entry)total+=entry.count+(/\s/.test(name)?5:0)+(/^[A-Z]{2}/.test(entry.wording)?1:0)
  }
  scores.set(s,total)
 }
 return scores.get(s)
}
let sort=arr=>arr.sort((a,b)=>score(b)-score(a))
let lines=res.trim().split(/\r?\n/).map(s=>s.trim()),out=[],section='',bullet=/^[•●▪◦‣➢✓\uf0b7]|^[-*–] +/
for(let i=0;i<lines.length;){
let s=lines[i++]
if(heading.test(s)){section=s;out.push(s);continue}
if(bullet.test(s)){
let group=[s]
while(i<lines.length&&bullet.test(lines[i]))group.push(lines[i++])
out.push(...sort(group));continue
}
if(/skills|competencies|expertise|tools/i.test(section)||/^.{0,25}(skills|tools):/i.test(s)){
// Preserve category labels, separators, parenthesised lists and all original skills.
const prefix=s.match(/^(?:[^:|,;]{1,42}:\s*|[^:|,;]{1,42}\s*\|\s*(?=.*[,;]))/)?.[0]||''
const list=s.slice(prefix.length)
const fields=[]
let depth=0,at=0
for(const token of list.matchAll(/[()]|\s*[,;|]\s*/g)){
 if(token[0]==='(')depth++
 else if(token[0]===')')depth--
 else if(depth===0){
  fields.push(list.slice(at,token.index),token[0])
  at=token.index+token[0].length
 }
}
fields.push(list.slice(at))
const values=fields.filter((_,idx)=>idx%2===0)
if(depth===0&&values.length>1&&values.every(x=>x.length<80)){
 const ranked=values.filter(Boolean).sort((a,b)=>Number(score(b)>0)-Number(score(a)>0))
 if(ranked.some(item=>score(item))){
  let n=0
  s=prefix+fields.map((item,k)=>k%2||!item?item:ranked[n++]).join('')
 }
}
}
if(/summary|profile/i.test(section)&&s.length>90)s=sort(s.split(/(?<=[.!?])\s+(?=[A-Z])/)).join(' ')
out.push(s)
}
let first=job.trim().split('\n')[0].replace(/^(job title|role|position)\s*:\s*/i,'').trim()
if(role)out.splice(1,0,'Target role: '+role)
else if(first.length<70&&/\b(consultant|analyst|engineer|designer|manager|developer|specialist|lead|associate|architect|accountant|administrator|intern|executive|coordinator|director|scientist|officer|technician|writer)\b/i.test(first)&&!/[.!?]/.test(first)&&matches.length&&[...scan(first).keys()].every(name=>known.has(name)))out.splice(1,0,'Target role: '+first)
return {text:out.join('\n'),matches,missing,reasons,quotes}
}
export function summary(text,paragraph){
let lines=text.split('\n'),i=lines.findIndex(x=>/^(professional |career |personal )?(summary|profile):?$/i.test(x.trim()))
if(i>=0){
let next=lines[i+1]||''
lines.splice(i+1,next.length>35&&!heading.test(next)&&!/@|\d{4}|[|]/.test(next)?1:0,paragraph)
}else{
let pos=lines.findIndex(x=>heading.test(x.trim()))
lines.splice(pos>0?pos:Math.min(lines.length,lines[1]?.startsWith('Target role:')?2:1),0,'Professional Summary',paragraph,'')
}
return lines.join('\n')
}


// Prepare reads the same recognised terms without running or changing tailoring.
export {scan as resumeTerms}

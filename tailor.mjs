import {skills,softSkills,ignoredPhrases} from './synonyms.js'
export const heading=/^(?:(?:professional|technical|key|core|work|career|relevant|employment|personal|educational|academic|additional|functional|project|software) )?(?:summary|profile|objective|skills(?: & tools)?|competencies|expertise|experience|history|education|qualifications|projects|certificates|certifications|achievements|languages|interests|details|training|awards|highlights|tools|responsibilities|strengths|declaration)[: ]*$/i

// Keep the original spelling and offsets so explanations and line references
// use exactly the same matches as the score. Punctuation ends a phrase.
const words=/[\p{L}\p{N}]+(?:\+\+|#)?|[&/]/gu
const key=token=>token==='&'?'and':token.toLowerCase()
const title=/^(?:accountants?|analysts?|managers?|executives?|specialists?|consultants?|associates?|officers?|engineers?|developers?|administrators?|directors?|leads?|interns?|assistants?|trainees?|coordinators?|supervisors?|controllers?|architects?|professionals?|designers?|clerks?|auditors?|technicians?|experts?|operators?|heads?|advisors?)$/i
const dictionary=new Map()
const soft=new Set(softSkills.map(row=>row[0]))
export const isSoft=term=>soft.has(term)
for(const row of [...skills,...softSkills,[null,...ignoredPhrases]]){
 for(const spelling of row){
  if(!spelling)continue
  let branch=dictionary
  for(const part of spelling.match(words)){
   const word=key(part)
   if(!branch.has(word))branch.set(word,new Map())
   branch=branch.get(word)
  }
  branch.label=row[0]
 }
}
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
   joined:breaks<2&&(/^[\s‐‑–—-]*$/.test(gap)||gap==='.'&&
     /^(?:g|a|p|tally|react|node)$/.test(tokens.at(-1)?.value))})
 }
 const hits=new Map()
 for(let i=0;i<tokens.length;){
  let node=dictionary,name,finish,requestedName,requestedEnd
  // Walk to the longest complete name at this position, then consume it once.
  for(let j=i;j<tokens.length&&(j===i||tokens[j].joined);j++){
   node=node.get(tokens[j].value)
   if(!node)break
   if(node.label!==undefined){
    name=node.label;finish=j
    if(requested?.has(name)){requestedName=name;requestedEnd=j}
   }
  }
  if(name===null){i=finish+1;continue}
  if(!name){i++;continue}
  const first=tokens[i],end=tokens[finish],next=tokens[finish+1]
  i=finish+1
  // A title such as "Accounting Manager" is not evidence of a skill.
  if(next?.joined&&next.line===end.line&&title.test(next.value))continue
  // Consume the entire phrase even if the job only asks for its prefix.
  // "GL reconciliation" can prove GL. GL alone cannot prove reconciliation.
  if(requestedName){name=requestedName;finish=requestedEnd}
  const proofEnd=tokens[finish]
  const hit=hits.get(name)
  if(hit){hit.count++;continue}
  hits.set(name,{wording:text.slice(first.start,proofEnd.end).replace(/\s+/g,' '),
   line:first.line,last:proofEnd.line,count:1})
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
const matches=[],missing=[],reasons=new Map()
for(const [name,hit] of wanted){
 const proof=known.get(name)
 if(proof){
  matches.push(name)
  reasons.set(name,{resume:proof.wording,job:hit.wording})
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
let lines=res.trim().split(/\r?\n/).map(s=>s.trim()),out=[],high=[],skills=[],section='',bullet=/^[•●▪◦‣➢✓\uf0b7]|^[-*–] +/
for(let i=0;i<lines.length;){
let s=lines[i++]
if(heading.test(s)){section=s;out.push(s);continue}
if(bullet.test(s)){
let group=[s]
while(i<lines.length&&bullet.test(lines[i]))group.push(lines[i++])
out.push(...sort(group));continue
}
if(/skills|competencies|expertise|tools/i.test(section)||/^.{0,25}(skills|tools):/i.test(s)){
let ix=s.indexOf(':')+1,parts=s.slice(ix).split(/[,;|]/).map(x=>x.trim()).filter(Boolean)
if(parts.length>1&&parts.every(x=>x.length<55)){
sort(parts);skills.push(...parts.filter(x=>score(x)&&x.length<35));s=(ix?s.slice(0,ix)+' ':'')+parts.join(', ')
}}
if(/summary|profile/i.test(section)&&s.length>90)s=sort(s.split(/(?<=[.!?])\s+(?=[A-Z])/)).join(' ')
out.push(s)
}
let idx=out.findIndex(x=>heading.test(x))
let focus=[...new Set(sort(skills))].slice(0,5)
if(focus.length>=3&&idx>=1&&!/skills|competencies|expertise|tools/i.test(out[idx]))out.splice(idx,0,'Core skills',focus.join(' • '),'')
let first=job.trim().split('\n')[0].replace(/^(job title|role|position)\s*:\s*/i,'').trim()
if(role)out.splice(1,0,'Target role: '+role)
else if(first.length<70&&/\b(consultant|analyst|engineer|designer|manager|developer|specialist|lead|associate|architect|accountant|administrator|intern|executive|coordinator|director|scientist|officer|technician|writer)\b/i.test(first)&&!/[.!?]/.test(first)&&matches.length)out.splice(1,0,'Target role: '+first)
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

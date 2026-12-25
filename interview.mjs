import {questions,sessionPrompts} from './questions.js'
import {skillQuestions} from './question-bank.js'
import {resumeTerms} from './tailor.mjs'
import {fillers,systemPattern,hasFigure} from './specificity.mjs'

// No generated technical prompts. Also use the existing, tagged Prepare bank.
const tagged=Object.entries(skillQuestions).map(([tag,question])=>({
  id:'prep-'+tag, group:/^SAP|^Excel$/.test(tag)?'SAP and Excel':
    /^(Costing|Variance analysis)$/.test(tag)?'Costing':tag==='GST'?'GST':'Basics',
  question,skillTags:[tag],expectedPoints:[],
  hint:'Explain the idea in your own words, then describe how you would apply or check it.'
}))
const pool=[...questions,...tagged]
const technical=pool.filter(q=>!['About you','Behavioural','Resume-based'].includes(q.group))
const tags=new Set(pool.flatMap(q=>q.skillTags))
const unknownTags=[...tags].filter(name=>!resumeTerms(name).has(name))
const norm=text=>text.toLowerCase().replace(/[‐‑–—-]/g,' ').trim().replace(/\s+/g,' ')
function contains(text,phrase){
  const token=norm(phrase).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')
  return !!token&&new RegExp('(?<![\\p{L}\\p{N}])'+token+'(?![\\p{L}\\p{N}])','u').test(norm(text))
}
// Include unfamiliar, explicitly listed skills as gaps. Do not guess skills from prose.
function includeListed(text,found){
  const labels=/^\s*(?:(?:required|technical|key|preferred|core|essential|soft|must[- ]have)\s+)*(?:skills?(?: and tools)?|tools|technologies|required)\s*:\s*(.+)$/i
  for(const line of text.split('\n')){
    const list=line.match(labels)?.[1]
    if(!list)continue
    for(const part of list.split(/[,;|•]/)){
      const name=part.trim().replace(/\.$/,'')
      if(!name||name.length>55||name.split(/\s+/).length>5||resumeTerms(name).size)continue
      if(/^(?:analysis|management|cost)$|\b(?:accountant|analyst|manager|associate|executive|engineer|developer|officer|consultant)\b/i.test(name))continue
      if(![...found.keys()].some(k=>norm(k)===norm(name)))found.set(name,{wording:name})
    }
  }
}
function terms(text,wanted){
  const found=resumeTerms(text,wanted)
  for(const term of unknownTags)if(contains(text,term))found.set(term,{wording:term})
  return found
}
const matches=(q,set)=>q.skillTags.filter(tag=>set.has(tag))
const target=q=>{
  if(q.id===sessionPrompts.closing.id)return [10,45]
  if(q.group==='Behavioural')return [70,150]
  if(q.group==='Resume-based')return [50,120]
  return [40,100]
}
export function sessionFor(draft,job,lines){
  const hasJob=!!job.trim()
  const jobTerms=terms(job),own=terms(draft,jobTerms)
  const focus=hasJob?jobTerms:own
  includeListed(hasJob?job:draft,focus)
  if(!hasJob)for(const line of lines)for(const item of line.items){
    if(item.kind==='Skill'&&!focus.has(item.canonical))focus.set(item.canonical,{wording:item.title})
  }
  const byFit=(a,b)=>matches(b,focus).length-matches(a,focus).length||
    matches(b,own).length-matches(a,own).length
  const candidates=technical.filter(q=>matches(q,focus).length).sort(byFit)
  // Give different relevant skills a turn before a second question on a topic.
  const covered=new Set(),selected=[],extra=[]
  for(const q of candidates){
    const names=matches(q,focus)
    if(names.every(t=>covered.has(t)))extra.push(q)
    else{
      selected.push(q)
      names.forEach(t=>covered.add(t))
    }
  }
  const topics=[...selected,...extra].slice(0,4)
  const about=questions.filter(q=>q.group==='About you')
  const {role,approach,resume,behaviour,closing}=sessionPrompts
  const fit=line=>{
    const found=terms(line.text,jobTerms)
    const shared=[...found.keys()].filter(t=>jobTerms.has(t)).length
    return (shared?10:0)+(line.project||line.bullet?4:0)+Math.min(3,shared)
  }
  let best=null,weight=-1
  for(const line of lines){
    const n=fit(line)
    if(n>weight){best=line;weight=n}
  }
  const quote=best?.text||''
  // A name or contact line alone is not a resume example.
  if(!quote)return null
  const main=[about[0],role,...topics,about[1]]
  if(topics.length<2)main.push(approach)
  if(!topics.length)main.push(about[2])
  const items=[...main,{...resume,quote,line:best.num},behaviour,closing].map(q=>({
    ...q,range:target(q),relevant:matches(q,focus)
  }))
  const missing=[...focus.keys()].filter(t=>!tags.has(t))
  return {items,jobTerms:focus,hasJob,missing,topics:topics.length}
}

function pointCheck(points,answer){
  const reviewed=value=>typeof value==='string'&&value.trim()&&!/^to\s+review$/i.test(value.trim())
  const covered=[],missed=[]
  let pending=0
  for(const {point,synonyms=[]} of points){
    if(!reviewed(point)){pending++;continue}
    const phrase=[point,...synonyms].find(s=>reviewed(s)&&contains(answer,s))
    if(phrase)covered.push({point,phrase})
    else missed.push(point)
  }
  return {covered,missed,pending}
}

// These are wording cues only. A marker without an answer is not evidence.
const starMarkers=[
  ['Situation',/\b(?:during|while working|when I|at my|in my|in our|at work|in college|last (?:year|month)|we faced|the problem was)\b/i],
  ['Task',/\b(?:I (?:had to|needed to|was asked to|was responsible for|was tasked with)|my (?:job|role|goal|responsibility|task) was|we needed to|the goal was)\b/i],
  ['Action',/\b(?:I (?:then |first |personally )?(?:used|took|analysed|analyzed|found|helped|worked|led|built|organised|organized|reviewed|checked|compared|tested|created|spoke|asked|contacted|reconciled|prepared|verified|reported|changed|implemented|updated|started|decided|corrected|identified|explained|wrote|fixed|made|called|looked|discussed|developed|set up|designed|ran|resolved|worked out|calculated|documented|automated))\b/i],
  ['Result',/\b(?:as a result|the (?:outcome|result) was|I (?:learnt|learned)|this (?:led to|helped|meant|allowed)|we (?:achieved|saved|finished|completed|resolved)|reduced|improved|saved|increased|prevented|decreased)\b/i],
]
function starCheck(answer){
  return starMarkers.map(([name,pattern])=>{
    const label=new RegExp('(?:^|[.\\n])\\s*('+name+')\\s*[:–—-]\\s*(?!situation\\s*:|task\\s*:|action\\s*:|result\\s*:)(?=\\w)','i')
    return {name,cue:answer.match(label)?.[1]||answer.match(pattern)?.[0]||''}
  })
}
export function wordCount(text){
  return text.match(/[\p{L}\p{N}]+(?:[.’'\/-][\p{L}\p{N}]+)*/gu)?.length||0
}
export function checkAnswer(q,answer,jobTerms){
  const words=wordCount(answer)
  const [low,high]=q.range
  const found=terms(answer,jobTerms)
  for(const term of jobTerms.keys()){
    if(!found.has(term)&&!resumeTerms(term).size&&contains(answer,term))found.set(term,{wording:term})
  }
  const filler=fillers(answer)
  const vague=answer.match(/\b(?:various (?:tasks|things|responsibilities)|a lot of things|stuff|helped out|worked on things|did my best|and so on|etc)\b/gi)||[]
  const example=answer.match(/\b(?:for (?:example|instance)|such as|when I|in (?:my|our) (?:project|internship|course|role|team)|during (?:my|an?|the)|one time|at my|in college)\b/i)
  return {
    points:pointCheck(q.expectedPoints,answer),
    star:q.group==='Behavioural'?starCheck(answer):null,
    details:{system:answer.match(systemPattern)?.[0]||'',number:hasFigure(answer),example:example?.[0]||''},
    words,length:words<low?'Below':words>high?'Above':'Within',
    filler,vague:[...new Set(vague)],
    mentioned:[...jobTerms.keys()].filter(t=>found.has(t)).map(term=>({term,evidence:found.get(term).wording}))
  }
}

// Completed attempts only. A snapshot keeps retries tied to the original questions.
import {checkAnswer} from './interview.mjs'
export const historyKey='rolefit-mock-history-v1'

export function attempt(plan,responses,parent=null){
  return {
    id:Date.now()+'-'+Math.random().toString(36).slice(2),
    date:new Date().toISOString(),parent,hasJob:plan.hasJob,
    skills:[...plan.jobTerms.keys()],missing:plan.missing,
    rows:responses.map(({answer,confidence},i)=>{
      const q=plan.items[i]
      return {q,answer,confidence,checks:checkAnswer(q,answer,plan.jobTerms)}
    })
  }
}

export function retryPlan(record,rows){
  return {
    items:rows.map(r=>r.q),jobTerms:new Map(record.skills.map(s=>[s,{wording:s}])),
    hasJob:record.hasJob,missing:record.missing
  }
}

const join=list=>list.join(', ')
function review(row,i){
  const {q,confidence,checks:c}=row
  const label='Q'+(i+1)
  const wins=[],gaps=[]
  const gap=(kind,priority,text)=>gaps.push({kind,priority,text,label})
  if(c.points.missed.length)gap('points',1,'Review the points the wording check missed — '+join(c.points.missed)+'.')
  if(c.points.covered.length)wins.push('Matched reviewed points — '+join(c.points.covered.map(x=>x.point))+'.')
  if(c.star){
    const missing=c.star.filter(x=>!x.cue).map(x=>x.name)
    if(missing.length)gap('story',2,'Make these parts of your story clearer — '+join(missing)+'.')
    else wins.push('Your story included wording for all four STAR steps.')
  }
  const mentioned=c.mentioned.map(x=>x.term)
  const absent=q.relevant.filter(t=>!mentioned.includes(t))
  if(absent.length)gap('topic',3,'Explain how '+join(absent)+' relates to your answer, if relevant. The wording check missed the term'+(absent.length>1?'s':'')+'.')
  if(mentioned.length)wins.push('You named '+join(mentioned)+'.')
  if(confidence==='Unsure')gap('confidence',4,'You marked this answer “Unsure”. Rehearse the part you found hardest.')
  const phrases=[...c.filler.map(f=>f.reason),...c.vague.map(t=>'“'+t+'” is broad.')]
  if(phrases.length)gap('filler',5,phrases.join(' ')+' Describe what you actually did.')
  const {system,example,number}=c.details
  if(example)wins.push('You introduced an example with “'+example+'”.')
  else if(system)wins.push('You named a tool or system — '+system+'.')
  const detail=!!(example||number||(system&&!q.relevant.length))
  if(!detail&&(q.group==='Resume-based'||q.group==='Behavioural'||(q.relevant.length&&!c.points.covered.length))){
    gap('detail',6,'Give one real example from work or study. Describe your part in it. A number is optional.')
  }
  if(c.length!=='Within')gap('length',7,(c.length==='Below'?'Expand your explanation':'Trim repeated details')+' if useful. You wrote '+c.words+' words. The guide is '+q.range.join('–')+'.')
  return {...row,label,wins,gaps}
}

export function analyse(record){
  const rows=record.rows.map(review)
  const weak=rows.filter(r=>r.gaps.length)
  const fixes=[],seen=new Set()
  const gaps=rows.flatMap(r=>r.gaps).sort((a,b)=>a.priority-b.priority)
  for(const gap of gaps){
    if(seen.has(gap.kind))continue
    seen.add(gap.kind)
    fixes.push(gap)
    if(fixes.length===3)break
  }
  const map=record.skills.map(term=>{
    const asked=rows.filter(r=>r.q.relevant.includes(term))
    if(!asked.length)return {term,status:'Not practised',why:record.missing.includes(term)?
      'No practice questions for this skill yet':'No question on this skill in this attempt.'}
    const flagged=asked.filter(r=>r.gaps.length)
    return {term,status:flagged.length?'Needs work':'Strong',why:flagged.length?
      flagged.map(r=>r.label+' · '+r.gaps[0].text).join(' '):
      join(asked.map(r=>r.label))+' · The term appeared with supporting detail and no flagged gaps.'}
  })
  const study=[...new Set([...map.filter(s=>s.status==='Needs work').map(s=>s.term),
    ...rows.flatMap(r=>r.checks.points.missed),...map.filter(s=>s.status==='Not practised').map(s=>s.term)])]
  return {rows,weak,fixes,map,study}
}

export function pairRows(current,other){
  // The same template with a different resume excerpt is a different prompt.
  return current.rows.flatMap(r=>{
    const previous=other.rows.find(p=>p.q.id===r.q.id&&p.q.question===r.q.question&&p.q.quote===r.q.quote)
    return previous?[{current:r,previous}]:[]
  })
}

export function readHistory(){
  const raw=localStorage.getItem(historyKey)
  if(raw===null)return []
  const records=JSON.parse(raw)
  if(!Array.isArray(records))throw Error('Unreadable history')
  for(const record of records){
    if(typeof record.id!=='string'||!Number.isFinite(Date.parse(record.date))||
       !Array.isArray(record.skills)||!Array.isArray(record.missing)||!record.rows?.length)throw Error('Incomplete session')
    for(const row of record.rows){
      if(typeof row.answer!=='string'||!Array.isArray(row.q.relevant)||!Array.isArray(row.q.range)||
         !Array.isArray(row.q.expectedPoints))throw Error('Incomplete answer')
    }
    analyse(record)
  }
  return records
}
export function saveAttempt(record){
  const all=readHistory()
  localStorage.setItem(historyKey,JSON.stringify([record,...all]))
}

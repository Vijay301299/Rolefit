import {analyse,attempt,historyKey,pairRows,readHistory,retryPlan,saveAttempt} from './practice.mjs'

function el(tag,text='',style=''){
  const n=document.createElement(tag)
  n.textContent=text
  if(style)n.className=style
  return n
}
function action(text,handler,style='outline'){
  const b=el('button',text,style)
  b.onclick=handler
  return b
}
function block(title,style=''){
  const s=el('section','',style)
  s.append(el('h3',title))
  return s
}
function bullets(values,empty,tag='ul'){
  if(!values.length)return el('p',empty)
  const list=el(tag)
  for(const text of values)list.append(el('li',text))
  return list
}
const date=r=>new Date(r.date).toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'medium'})
const label=r=>(r.parent?'Retry':'Interview')+' · '+date(r)+' · '+(r.skills.slice(0,2).join(', ')||'General')
const fill=(select,list)=>select.replaceChildren(...list.map(r=>new Option(label(r),r.id)))
function summary(row){
  const {checks:c}=row
  const parts=[c.words+' words',c.length.toLowerCase()+' suggested range',
    (c.vague.length+c.filler.length)+' filler or vague phrases']
  if(c.star)parts.push(c.star.filter(x=>x.cue).length+' of 4 STAR cues')
  return parts.join(' · ')
}
function evidence(parent,row){
  parent.append(el('p',summary(row)),el('p','Self-rating · '+(row.confidence||'Not rated')))
  const {covered,missed}=row.checks.points
  if(covered.length||missed.length){
    parent.append(el('p','Reviewed points found · '+(covered.map(p=>p.point).join(', ')||'None')),
      el('p','Missed · '+(missed.join(', ')||'None')))
  }
  const text=el('p',row.answer,'reportAnswer')
  parent.append(text)
}
function compare(current,other){
  const box=block('Session comparison','comparison')
  const matches=pairRows(current,other)
  box.append(el('p',matches.length?'Only identical questions and resume excerpts are paired.':'No identical questions or resume excerpts to compare.'))
  const cols=el('div','','reportColumns')
  for(const [name,data] of [['Viewing',current],['Comparing with',other]]){
    const side=el('div')
    side.append(el('strong',name+' · '+date(data)),el('p',data.rows.length+' answered · '+data.weak.length+' flagged for practice'))
    for(const status of ['Strong','Needs work','Not practised']){
      const terms=data.map.filter(s=>s.status===status).map(s=>s.term)
      if(terms.length)side.append(el('p',status+' · '+terms.join(', ')))
    }
    cols.append(side)
  }
  box.append(cols)
  for(const pair of matches){
    const fold=el('details','','prepFold'),answers=el('div','','reportColumns')
    fold.append(el('summary',pair.current.q.question))
    if(pair.current.q.quote)fold.append(el('p',pair.current.q.quote))
    for(const [name,row] of [['Viewing',pair.current],['Comparing with',pair.previous]]){
      const side=el('div')
      side.append(el('strong',name))
      evidence(side,row)
      side.append(bullets(row.gaps.map(g=>g.text),'No wording or self-rating flags.'))
      answers.append(side)
    }
    fold.append(answers)
    box.append(fold)
  }
  return box
}

function content(box,record,other,retry,save){
  box.replaceChildren()
  const result=analyse(record)
  const {rows,weak,fixes,map,study}=result
  if(other)box.append(compare({...record,...result},{...other,...analyse(other)}))
  const next=block('Top fixes','reportNext')
  next.append(bullets(fixes.map(g=>g.label+' · '+g.text),'No priority fixes came up. Review the accuracy of your answers yourself.','ol'))
  const controls=el('div','','row')
  if(weak.length)controls.append(action('Retry weak questions ('+weak.length+')',()=>retry(weak),'primary'))
  const choice=el('label','','saveAttempt')
  choice.append(save,' Save completed interviews in this browser')
  controls.append(choice)
  next.append(controls,el('p','Retries use the original prompts. They leave earlier answers unchanged.'))
  box.append(next)
  const skills=block('Skills map')
  skills.append(el('p',(record.hasJob?'Job':'Resume')+' skills reflect only this attempt. Strong means the term appeared with supporting detail and no flagged gaps on its questions. Needs work means a practice check flagged at least one answer.'))
  if(!map.length)skills.append(el('p','No skills were recognised for this session.'))
  else{
    const groups=el('div','','skillGroups')
    for(const status of ['Strong','Needs work','Not practised']){
      const col=el('section')
      col.append(el('h4',status))
      const entries=map.filter(s=>s.status===status)
      if(!entries.length)col.append(el('p','None this time'))
      for(const {term,why} of entries){
        const fold=el('details','','prepFold')
        fold.append(el('summary',term),el('p',why))
        col.append(fold)
      }
      groups.append(col)
    }
    skills.append(groups)
  }
  box.append(skills)
  const overview=el('div','','reportColumns')
  const strengths=block('Strengths'),gaps=block('Gaps')
  // Group repeated signals by the questions where they were seen.
  function grouped(get){
    const signals=new Map()
    for(const r of rows)for(const text of get(r)){
      if(!signals.has(text))signals.set(text,[])
      signals.get(text).push(r.label)
    }
    return [...signals].map(([text,labels])=>labels.join(', ')+' · '+text)
  }
  strengths.append(bullets(grouped(r=>r.wins),'No specific strengths detected by these wording checks.'))
  gaps.append(bullets(grouped(r=>r.gaps.map(g=>g.text)),'No practice flags in these answers.'))
  overview.append(strengths,gaps)
  box.append(overview)
  const list=block('Study list')
  if(study.length){
    list.append(el('p','Try explaining each term in one sentence, then give a real example.'))
    const chips=el('div','','chips')
    for(const term of study)chips.append(el('span',term,'chip'))
    list.append(chips)
  }else list.append(el('p','No terms to revisit from these checks.'))
  box.append(list)
  const review=block('Your answers')
  review.append(el('p','Open a question to see the answer, feedback and retry option.'))
  for(const row of rows){
    const fold=el('details','','prepFold')
    fold.append(el('summary',row.label+' · '+row.q.question))
    if(row.q.quote)fold.append(el('p',row.q.quote))
    evidence(fold,row)
    for(const text of row.wins)fold.append(el('p',text))
    fold.append(bullets(row.gaps.map(g=>g.text),'No practice flags.'),action('Retry this question',()=>retry([row])))
    review.append(fold)
  }
  box.append(review)
}

export function reports($,start,leave,focusAt){
  const panel=$('mockReport'),body=$('reportBody'),entry=$('mockSaved')
  const viewing=$('reportSelect'),compareTo=$('reportCompare')
  const save=$('mockSave'),retrySave=save.cloneNode()
  retrySave.id='mockRetrySave'
  retrySave.onchange=()=>{save.checked=retrySave.checked}
  let records=[],temporary=[],active=null,warning=''
  function refresh(){
    let saved=[]
    warning=''
    try{saved=readHistory()}catch{warning='Saved interviews could not be read. You can still practise without saving.'}
    records=[...temporary,...saved]
    fill(entry,records)
    for(const option of entry.options)if(temporary.some(r=>r.id===option.value))option.textContent='Unsaved · '+option.textContent
    $('mockHistory').hidden=!records.length
    $('mockStorage').textContent=warning
  }
  function hide(){
    panel.hidden=true
    $('prepare').classList.remove('reportActive')
    $('prepare').setAttribute('aria-labelledby','prepTitle')
    body.replaceChildren()
    viewing.replaceChildren()
    compareTo.replaceChildren()
    $('reportSaved').textContent=$('reportDate').textContent=''
    active=null
  }
  function reset(){
    hide()
    entry.replaceChildren()
    $('mockHistory').hidden=true
    $('mockStorage').textContent=''
    temporary=[]
    records=[]
  }
  function render(){
    const other=records.find(r=>r.id===compareTo.value)
    retrySave.checked=save.checked
    content(body,active,other,rows=>{
      const plan=retryPlan(active,rows),parent=active.id
      hide()
      start(plan,parent)
    },retrySave)
  }
  function open(id){
    const record=records.find(r=>r.id===id)
    if(!record){leave();return}
    active=record
    panel.hidden=false
    $('prepare').classList.add('reportActive')
    $('prepare').setAttribute('aria-labelledby','reportTitle')
    $('reportDate').textContent=(record.parent?'Retry':'Interview')+' · '+date(record)
    const hasKey=record.rows.some(r=>r.checks.points.pending||!r.q.expectedPoints.length)
    $('reportSaved').textContent=(temporary.includes(record)?
      'Unsaved. This report is only available until you leave Prepare.':'Saved in this browser.')+
      (warning?' '+warning:'')+(hasKey?' Questions without reviewed points are not checked for correctness.':'')
    fill(viewing,records)
    viewing.value=id
    const others=records.filter(r=>r!==record)
    fill(compareTo,others)
    compareTo.prepend(new Option(others.length?'Choose another session':'No other sessions yet',''))
    compareTo.disabled=!others.length
    compareTo.value=others.some(r=>r.id===record.parent)?record.parent:''
    render()
    focusAt('reportTitle')
  }
  function complete(plan,responses,parent){
    const record=attempt(plan,responses,parent)
    let failed=false
    if(save.checked){
      try{saveAttempt(record)}catch{failed=true}
    }
    if(!save.checked||failed)temporary.unshift(record)
    refresh()
    if(failed)warning='Could not save this attempt. Check available browser storage and permissions.'
    open(record.id)
  }
  $('mockView').onclick=()=>{const id=entry.value;refresh();open(id)}
  viewing.onchange=()=>open(viewing.value)
  compareTo.onchange=render
  $('reportBack').onclick=()=>{hide();leave()}
  function sync(){
    if($('prepare').hidden)return
    const previous=active?.id
    refresh()
    if(previous&&!records.some(r=>r.id===previous)){hide();leave()}
    else if(previous)open(previous)
  }
  window.addEventListener('storage',e=>{if(!e.key||e.key===historyKey)sync()})
  window.addEventListener('pageshow',e=>{if(e.persisted)sync()})
  return {reset,refresh,complete,open}
}

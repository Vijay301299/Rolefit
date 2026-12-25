import {sessionPrompts} from './questions.js'
import {reports} from './mock-report.mjs'
import {sessionFor,checkAnswer,wordCount} from './interview.mjs'

function node(tag,text){
  const el=document.createElement(tag)
  el.textContent=text
  return el
}

function showChecks(box,q,answer,plan){
  const result=checkAnswer(q,answer,plan.jobTerms)
  box.replaceChildren()
  function card(title,paragraphs){
    const block=document.createElement('section')
    block.append(node('h4',title))
    for(const text of paragraphs)block.append(node('p',text))
    box.append(block)
  }
  const {covered,missed,pending}=result.points
  const points=[]
  if(covered.length||missed.length){
    points.push('Covered · '+(covered.map(x=>x.point+' (“'+x.phrase+'”)').join(' · ')||'None detected'))
    points.push('Missed in the wording check · '+(missed.join(' · ')||'None'))
    if(pending)points.push('Unreviewed points were left out.')
  }else{
    points.push(pending?'The expected points are awaiting review. Coverage and missed points are unavailable.':
      'This question has no reviewed answer checklist. Coverage and missed points are unavailable.')
  }
  card('Key points',points)
  if(result.star){
    card('STAR structure',result.star.map(({name,cue})=>name+' · '+(cue?'Found “'+cue+'”':'No clear wording cue')))
  }
  const {system,number,example}=result.details
  card('Specific details',[
    system?'System or tool · “'+system+'”':'System or tool · None recognised',
    number?'Number · Found a figure':'Number · No figure detected',
    example?'Example cue · “'+example+'”':'Example cue · None recognised',
    'Only include details you can verify. A number is optional.'
  ])
  card('Answer length',[result.words+(result.words===1?' word. ':' words. ')+result.length+' the suggested range of '+q.range.join('–')+' words.'])
  const phrases=[...result.filler.flatMap(f=>[f.reason+' '+f.question]),...result.vague.map(s=>'“'+s+'” is broad. What did you do?')]
  card('Vague or filler phrases',phrases.length?phrases:['No listed phrases found.'])
  const mentions=result.mentioned.map(({term,evidence})=>term.toLowerCase()===evidence.toLowerCase()?term:term+' (“'+evidence+'”)')
  card('Job skills',[
    !plan.hasJob?'No job description was added. This check is unavailable.':
    !plan.jobTerms.size?'No recognised job skills to compare.':
    mentions.length?'Mentioned · '+mentions.join(' · '):'No job skills recognised in this answer.',
    ...(q.relevant.length&&plan.hasJob?['This question relates to '+q.relevant.join(', ')+'.']:[])
  ])
}

export function setupInterview($){
  const container=$('prepare'),panel=$('mockSession'),answer=$('mockAnswer')
  const ratings=Array.from($('mockConfidence').querySelectorAll('input'))
  let plan=null,index=0,elapsed=0,started=0,timer=null
  let original=null,parent=null
  const history=reports($,start,()=>focusAt('mockStart'),focusAt)
  // Only completed sessions can enter history.
  const responses=[]
  function drawTime(){
    const seconds=Math.floor((elapsed+(timer===null?0:performance.now()-started))/1000)
    $('mockTime').textContent=[Math.floor(seconds/60),seconds%60].map(n=>String(n).padStart(2,'0')).join(':')
  }
  function pause(){
    if(timer!==null){
      elapsed+=performance.now()-started
      clearInterval(timer)
      timer=null
    }
    drawTime()
    $('mockPause').textContent='Resume'
  }
  function run(){
    if(timer!==null)return
    started=performance.now()
    timer=setInterval(drawTime,250)
    $('mockPause').textContent='Pause'
  }
  function clearAnswer(){
    pause()
    elapsed=0
    drawTime()
    answer.value=''
    answer.readOnly=false
    $('mockFeedback').hidden=$('mockEdit').hidden=true
    $('mockCards').replaceChildren()
    $('mockHelp').open=false
    for(const radio of ratings)radio.checked=false
  }
  function close(){
    clearAnswer()
    container.classList.remove('mockActive')
    container.setAttribute('aria-labelledby','prepTitle')
    panel.hidden=true
    index=0
    responses.length=0
    for(const id of ['mockQuote','mockGroup','mockHint','mockQuestion','mockPosition','mockChecks','mockWords'])$(id).textContent=''
  }
  function reset(){
    close()
    history.reset()
    plan=original=parent=null
    $('mockStart').textContent='Start mock interview'
    $('mockTimed').checked=false
    for(const id of ['mockBasis','mockMissing','mockSize'])$(id).textContent=''
  }
  function configure(model,job){
    reset()
    history.refresh()
    original=plan=sessionFor(model.text,job,model.lines)
    $('mockStart').disabled=!plan
    $('mockGap').hidden=!plan?.missing.length
    $('mockTimerOption').hidden=$('mockInfo').hidden=!plan
    if(!plan){
      $('mockBasis').textContent='Add a skill, project or experience line to your resume before starting.'
      return
    }
    $('mockSize').textContent=plan.items.length+' questions'
    $('mockBasis').textContent=plan.topics?
      'Practise with a line from your resume and questions matched to '+(plan.hasJob?'your job description.':'skills in your draft. Add a job description for job-specific practice.'):
      'No technical questions matched '+(plan.hasJob?'this job description.':'the skills in this draft.')+' This session uses general questions and a line from your resume.'
    $('mockMissing').textContent=plan.missing.join(' · ')
  }
  function update(){
    const n=wordCount(answer.value)
    $('mockWords').textContent=n+(n===1?' word':' words')+' · Aim for '+plan.items[index].range.join('–')
    $('mockCheck').disabled=!n
  }
  function focusAt(id){
    $(id).focus({preventScroll:true})
    $(id).scrollIntoView({block:'start'})
  }
  function ask(){
    clearAnswer()
    const q=plan.items[index]
    $('mockPosition').textContent='Question '+(index+1)+' of '+plan.items.length
    $('mockBar').max=plan.items.length
    $('mockBar').value=index+1
    $('mockGroup').textContent=q.id===sessionPrompts.closing.id?'Closing':q.group+(q.relevant.length?' · '+q.relevant.join(' · '):'')
    $('mockQuote').hidden=!q.quote
    $('mockQuote').textContent=q.quote?'Line '+q.line+' · '+q.quote:''
    $('mockQuestion').textContent=q.question
    $('mockHint').textContent=q.hint
    $('mockChecks').textContent=q.whatThisChecks||''
    $('mockChecks').hidden=!q.whatThisChecks
    $('mockCheck').hidden=false
    $('mockClock').hidden=!$('mockTimed').checked
    $('mockPause').hidden=false
    if($('mockTimed').checked)run()
    update()
    $('mockNext').textContent=index===plan.items.length-1?'Finish interview':'Next question →'
    $('mockQuestion').focus({preventScroll:true})
    panel.scrollIntoView({block:'start'})
  }
  $('mockStart').onclick=()=>start(original,null)
  function start(next,source){
    plan=next
    parent=source
    if(!plan)return
    container.classList.add('mockActive')
    container.setAttribute('aria-labelledby','mockTitle')
    panel.hidden=false
    ask()
  }
  $('mockPause').onclick=()=>timer===null?run():pause()
  answer.oninput=update
  $('mockCheck').onclick=()=>{
    if(!wordCount(answer.value)||answer.readOnly)return
    pause()
    answer.readOnly=true
    $('mockCheck').hidden=$('mockPause').hidden=true
    $('mockEdit').hidden=$('mockFeedback').hidden=false
    showChecks($('mockCards'),plan.items[index],answer.value,plan)
    focusAt('mockFeedbackTitle')
  }
  $('mockEdit').onclick=()=>{
    answer.readOnly=false
    $('mockFeedback').hidden=$('mockEdit').hidden=true
    $('mockCheck').hidden=$('mockPause').hidden=false
    $('mockCards').replaceChildren()
    answer.focus()
  }
  function finish(done){
    const finished=plan,source=parent,answers=responses.slice()
    close()
    plan=original
    parent=null
    $('mockSize').textContent=done?'Practice complete':'Interview ended'
    $('mockStart').textContent='Start another interview'
    if(done)history.complete(finished,answers,source)
    else if(source)history.open(source)
    else focusAt('mockStart')
  }
  $('mockNext').onclick=()=>{
    if(!answer.readOnly)return
    responses.push({id:plan.items[index].id,answer:answer.value,confidence:ratings.find(r=>r.checked)?.value||null})
    if(++index===plan.items.length)finish(true)
    else ask()
  }
  $('mockLeave').onclick=()=>{
    if((index||answer.value.trim())&&!confirm('Leave the interview and discard your practice answers?'))return
    finish(false)
  }
  return {configure,reset}
}

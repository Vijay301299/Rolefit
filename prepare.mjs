import {setupInterview} from './mock-session.mjs'
import {extract,story,walkthrough,likely,status} from './prep-model.mjs'
import {bank,sample} from './question-bank.js'
import {downloadPrep} from './prep-sheet.mjs'

export const prepKey='rolefit-interview-prep-v1'
const el=(tag,text='',cls='')=>{
  const node=document.createElement(tag)
  node.textContent=text
  if(cls)node.className=cls
  return node
}
const normal=text=>text.trim().replace(/\s+/gu,' ').toLowerCase()
async function identifier(text){
  const bytes=new TextEncoder().encode(text)
  const result=await crypto.subtle.digest('SHA-256',bytes)
  return Array.from(new Uint8Array(result),b=>b.toString(16).padStart(2,'0')).join('')
}

// Use opaque identifiers in storage, without saving another copy of the resume.
// An unchanged item keeps its notes when tailoring changes the line order.
async function identify(model,source){
  const occurrences=new Map()
  const jobs=[]
  function key(obj,text){
    const count=occurrences.get(text)||0
    occurrences.set(text,count+1)
    jobs.push(identifier(JSON.stringify([text,count])).then(id=>obj.key=id))
  }
  key(model,'resume '+source.trim().replace(/\r\n/g,'\n'))
  for(const line of model.lines){
    key(line,'line '+normal(line.text))
    for(const item of line.items)key(item,item.kind+' '+normal(item.kind==='Skill'?item.canonical:item.title))
    key(line.extra,'extra '+normal(line.text))
  }
  for(const term of model.terms)key(term,'term '+term.id)
  await Promise.all(jobs)
}
function blank(item){
  item.answers=Array(item.kind==='Project'?7:4).fill('')
}
function toggleProject(line,on){
  if(on&&!line.items.includes(line.extra))line.items.unshift(line.extra)
  if(!on)line.items=line.items.filter(item=>item!==line.extra)
}
function restore(model,records){
  const load=item=>{
    blank(item)
    const values=records[item.key]
    if(Array.isArray(values))item.answers=item.answers.map((_,i)=>typeof values[i]==='string'?values[i]:'')
  }
  for(const line of model.lines){
    const flags=records[line.key]
    line.ready=flags?.ready===true
    toggleProject(line,flags?.project===true&&!line.project)
    line.items.forEach(load)
    if(!line.items.includes(line.extra))blank(line.extra)
  }
  for(const term of model.terms)term.rating=['Yes','Not yet'].includes(records[term.key])?records[term.key]:''
}

export function setupPrepare($){
  const interview=setupInterview($)
  const container=$('prepare'),notice=$('prepSave'),list=$('prepLines'),work=$('prepWork')
  let current=null,active=0,request=0
  const unavailable='Notes are only in this tab. Browser storage is unavailable or full. Download your prep sheet before leaving.'
  const read=()=>JSON.parse(localStorage.getItem(prepKey)||'{}')
  function save(target,value){
    if(target.key&&current?.key){
      try{
        const data=read()
        const saved=data[current.key]??={}
        if(value==null)delete saved[target.key]
        else saved[target.key]=value
        localStorage.setItem(prepKey,JSON.stringify(data))
        const savedMessage='Saved in this browser. Reopen the same resume to continue.'
        if(notice.textContent!==savedMessage)notice.textContent=savedMessage
        return
      }catch{}
    }
    notice.textContent=unavailable
  }
  function saveLine(line){
    const project=line.items.includes(line.extra)
    save(line,line.ready||project?{ready:line.ready,project}:null)
  }
  function progress(){
    const n=current.lines.filter(l=>l.ready).length,total=current.lines.length
    $('prepProgress').textContent=n+' of '+total+(total===1?' line':' lines')+' ready to explain'
    $('prepBar').max=total||1
    $('prepBar').value=n
    const line=current.lines[active]
    if(!line)return
    const state=status(line)
    const badge=list.children[active].querySelector('.prepBadge')
    if(badge.dataset.state===state&&$('prepState').textContent===state)return
    badge.textContent=state
    badge.dataset.state=state
    $('prepReady').textContent=line.ready?'Reopen line':'Mark line ready'
    $('prepReady').setAttribute('aria-pressed',String(line.ready))
    $('prepState').textContent=state
  }
  function fields(item,group,offset){
    const grid=el('div','','prepFields')
    group.forEach(([name,meaning,guide],i)=>{
      const label=el('label')
      const id=i+offset
      label.append(el('b',name))
      if(guide)label.append(el('span',meaning))
      label.append(el('span',guide||meaning,'prepGuide'))
      const field=el('textarea')
      field.autocomplete='off'
      field.rows=3
      field.value=item.answers[id]
      field.oninput=()=>{
        if(!field.isConnected||!current)return
        item.answers[id]=field.value
        const line=current.lines[active]
        if(line.ready){line.ready=false;saveLine(line)}
        save(item,item.answers.some(s=>s.trim())?item.answers:null)
        progress()
      }
      label.append(field)
      grid.append(label)
    })
    return grid
  }
  function storyCard(item,i){
    const box=el('details','','prepItem')
    box.open=i===0
    const label=el('summary')
    label.append(el('span',item.kind+' · '+item.title))
    const ol=el('ol')
    for(const q of likely(item))ol.append(el('li',q))
    box.append(label,el('h4','Likely questions'),ol,el('h4','Your story'),fields(item,story,0))
    if(item.kind==='Project')box.append(el('h4','60-second walkthrough'),fields(item,walkthrough,4))
    return box
  }
  function showLine(i,move=false){
    active=i
    const line=current.lines[i]
    if(!line)return
    for(const [index,b] of Array.from(list.children).entries())b.setAttribute('aria-current',String(index===i))
    $('prepLineTitle').textContent='Line '+line.num
    $('prepSource').textContent=line.text
    $('prepPrevious').disabled=i===0
    $('prepNext').disabled=i===current.lines.length-1
    $('asProjectLabel').hidden=line.project
    $('asProject').checked=line.items.includes(line.extra)
    $('asProject').onchange=()=>{
      const enabled=$('asProject').checked
      const filled=line.extra.answers.some(s=>s.trim())
      if(!enabled&&filled&&!confirm('Remove this extra project card and its notes?')){
        $('asProject').checked=true
        return
      }
      if(!enabled&&filled){blank(line.extra);save(line.extra,null)}
      toggleProject(line,enabled)
      line.ready=false
      saveLine(line)
      showLine(i)
    }
    $('prepCards').replaceChildren(...line.items.map(storyCard))
    progress()
    if(move){
      const selected=list.children[i]
      if(selected.offsetTop-list.offsetTop<list.scrollTop||selected.offsetTop-list.offsetTop+selected.offsetHeight>list.scrollTop+list.clientHeight)
        list.scrollTop=selected.offsetTop-list.offsetTop
      $('prepLineTitle').focus({preventScroll:true})
      work.scrollIntoView({block:'start'})
    }
  }
  function terms(){
    const root=$('prepTerms')
    root.replaceChildren()
    const refresh=()=>{
      const flagged=current.terms.filter(t=>t.rating==='Not yet').length
      $('prepTermCount').textContent=current.terms.length+' found · '+flagged+' to revisit'
    }
    if(!current.terms.length)root.append(el('p','No technical terms recognised. Try listing tools under Skills in your draft.'))
    for(const term of current.terms){
      const card=el('div','','prepTerm')
      const display=term.title.toLowerCase()===term.canonical.toLowerCase()?term.canonical:term.title+' ('+term.canonical+')'
      const label=el('strong',display),flag=el('b','⚑ Revisit','prepFlag')
      const options=el('div','','row')
      options.setAttribute('role','group')
      options.setAttribute('aria-label',display+' — I can explain this in one sentence')
      function paint(){
        flag.hidden=term.rating!=='Not yet'
        for(const b of options.children)b.setAttribute('aria-pressed',String(term.rating===b.textContent))
      }
      for(const rating of ['Yes','Not yet']){
        const button=el('button',rating,'outline')
        button.onclick=()=>{
          term.rating=term.rating===rating?'':rating
          save(term,term.rating||null)
          paint();refresh()
        }
        options.append(button)
      }
      card.append(label,flag,options)
      root.append(card)
      paint()
    }
    refresh()
  }
  function render(){
    list.replaceChildren()
    for(const [i,line] of current.lines.entries()){
      const b=el('button')
      const badge=el('span',status(line),'prepBadge')
      badge.dataset.state=status(line)
      b.append(el('b','Line '+line.num),badge,el('span',line.text,'prepExcerpt'))
      b.onclick=()=>showLine(i,true)
      list.append(b)
    }
    $('prepEmpty').hidden=!!current.lines.length
    $('prepLayout').hidden=!current.lines.length
    terms()
    if(current.lines.length)showLine(Math.min(active,current.lines.length-1))
    else progress()
  }
  function reset(){
    interview.reset()
    request++
    current=null
    active=0
    container.hidden=true
    for(const id of ['prepLines','prepCards','prepTerms','prepSource','prepSave','prepMessage','prepProgress','prepTermCount','prepState','prepLineTitle'])$(id).replaceChildren()
    $('asProject').checked=false
    $('prepBar').value=0
    $('prepReady').setAttribute('aria-pressed','false')
    $('prepReady').textContent='Mark line ready'
    $('prepOpen').disabled=!$('draft').value.trim()
  }
  async function open(){
    const text=$('draft').value,source=$('cv').value
    if(!text.trim())return
    const version=++request
    $('prepOpen').disabled=true
    const model=extract(text)
    for(const line of model.lines)line.extra={kind:'Project',title:line.text}
    let data={}
    let message='Your notes and ratings save automatically in this browser. Avoid shared devices.'
    try{
      await identify(model,source)
      data=read()[model.key]||{}
    }catch{message=unavailable}
    if(version!==request)return
    $('prepOpen').disabled=false
    if(text!==$('draft').value||source!==$('cv').value||$('result').hidden)return
    if(current?.text!==text||current?.key!==model.key){
      current=model
      current.text=text
      active=0
      restore(current,data)
      notice.textContent=message
    }
    $('prepMessage').textContent=''
    $('result').hidden=true
    container.hidden=false
    interview.configure(current,$('jd').value)
    render()
    $('prepTitle').focus({preventScroll:true})
    scrollTo(0,0)
  }
  $('prepOpen').onclick=open
  $('prepBack').onclick=()=>{
    interview.reset()
    container.hidden=true
    $('result').hidden=false
    $('prepOpen').focus()
    scrollTo(0,0)
  }
  $('prepPrevious').onclick=()=>showLine(active-1,true)
  $('prepNext').onclick=()=>showLine(active+1,true)
  $('prepReady').onclick=()=>{
    const line=current.lines[active]
    line.ready=!line.ready
    saveLine(line)
    progress()
  }
  for(const [id,format] of [['prepWord','docx'],['prepPDF','pdf']]){
    $(id).onclick=()=>{
      try{downloadPrep(current,format);$('prepMessage').textContent='Your prep sheet is ready. Check your downloads.'}
      catch{$('prepMessage').textContent='Could not create this file. Try the other format or download in another browser.'}
    }
  }
  for(const group of bank){
    const ol=el('ol')
    for(const q of group.questions)ol.append(el('li',q))
    $('prepBank').append(el('h4',group.topic),ol)
  }
  const example=el('div','','prepExample')
  example.append(el('strong','Sample answer · Example only'),el('p',sample.question),el('p',sample.answer))
  $('prepBank').append(example)
  function sync(){
    if(!current?.key)return
    try{
      const records=read()[current.key]||{}
      restore(current,records)
      render()
      notice.textContent=Object.keys(records).length?'Notes refreshed from this browser.':'Saved notes were cleared in this browser.'
    }catch{notice.textContent=unavailable}
  }
  return {reset,sync}
}

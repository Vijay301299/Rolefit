import {isSoft,heading} from './tailor.mjs'
import {skills,softSkills,tools,domains} from './synonyms.js'

// The dictionary supplies display names with the intended capitalisation.
const labels=new Map([...skills,...softSkills].map(([label])=>[label.toLowerCase(),label]))
export const pretty=term=>labels.get(term.toLowerCase())||term
const groups=['Hard skills','Tools and systems','Domain terms','Soft skills']
const group=term=>isSoft(term)?groups[3]:tools.includes(term)?groups[1]:domains.includes(term)?groups[2]:groups[0]
const location=quote=>(quote.end===quote.number?'Line '+quote.number:'Lines '+quote.number+'–'+quote.end)+' · '+quote.line
const node=(name,text,cls)=>{
 const el=document.createElement(name)
 el.textContent=text
 if(cls)el.className=cls
 return el
}
export function report($,job,{matches,missing,reasons,quotes}){
 const total=matches.length+missing.length
 $('skillReview').hidden=!job.trim()
 $('meter').textContent=total?'Matched '+matches.length+' of '+total+' key terms':'No recognised key terms found'
 $('bar').hidden=!total;$('bar').max=total||1;$('bar').value=matches.length
 $('coverageNote').textContent=total?'This compares distinct job terms with your original resume. A wording match does not verify your experience.':'Try adding the requirements from the job post. Only terms in Rolefit’s list count.'
 const wrap=$('groups');wrap.replaceChildren()
 for(const category of groups){
  const found=matches.filter(t=>group(t)===category),absent=missing.filter(t=>group(t)===category)
  if(!found.length&&!absent.length)continue
  const block=node('div','','skillBlock')
  block.append(node('h4',category))
  if(found.length){
   const row=node('div','','chips')
   row.append(node('strong','Matched'))
   for(const term of found)row.append(node('span',pretty(term),'chip'))
   block.append(row)
   const why=node('ul','','matchReasons')
   for(const term of found){
    const proof=reasons.get(term)
    const item=node('li','')
    const target=proof.job.toLowerCase()===term.toLowerCase()?term:proof.job+' ('+term+')'
    item.append(node('strong',proof.resume),' in your resume matched ',node('strong',target),'.')
    if(proof.source)item.append(node('div','Resume · '+location(proof.source)))
    why.append(item)
   }
   block.append(why)
  }
  if(absent.length){
   block.append(node('strong','Missing from the original'))
   const byLine=new Map()
   for(const term of absent){
    const quote=quotes.get(term)
    const key=quote?quote.number+'-'+quote.end:'job'
    if(!byLine.has(key))byLine.set(key,{quote,terms:[]})
    byLine.get(key).terms.push(term)
   }
   for(const {quote,terms} of byLine.values()){
    const item=node('div','','evidence gap')
    const chips=node('div','','chips')
    for(const term of terms)chips.append(node('span',pretty(term),'chip'))
    item.append(chips)
    const line=quote?location(quote):job
    item.append(node('blockquote',line))
    block.append(item)
   }
  }
  wrap.append(block)
 }
}
export function recommendations($,draft,missing,matches,hasJob){
 const lines=draft.split('\n'),problems=[]
 if(!draft.trim())problems.push('Add resume text before exporting.')
 if(!/[^\s@]+@[^\s@]+\.[^\s@]+/.test(draft))problems.push('Check your email address. No complete email was found.')
 if(!lines.some(l=>heading.test(l.trim())))problems.push('Add clear headings such as Education, Skills or Experience.')
 const long=lines.findIndex(l=>l.trim().split(/\s+/).length>40)
 if(long>=0)problems.push('Shorten line '+(long+1)+' or split it into points so it is easier to scan.')
 if(/\n\s*\n\s*\n/.test(draft))problems.push('Check for repeated blank lines between sections.')
 const numbers=new Set($('original').value.match(/\d+(?:[.,]\d+)*%?/g)||[])
 const added=[...new Set(draft.match(/\d+(?:[.,]\d+)*%?/g)||[])].filter(n=>!numbers.has(n))
 if(added.length)problems.unshift('Verify new numbers against your records — '+added.join(', ')+'.')
 const targets=missing.filter(t=>group(t)==='Hard skills')
 const t=targets[0]||missing[0]
 const actions=[
  t?'Read the job line for “'+pretty(t)+'”. Add a real example only if you have one.':hasJob&&matches.length?'Check that your experience supports “'+pretty(matches[0])+'”.':'Put your most relevant project or experience near the top.',
  problems[0]||'Make sure your strongest bullet explains what you did and how.',
  'Compare the draft with your original. Verify names, dates and qualifications before exporting.'
 ]
 $('actions').replaceChildren(...actions.map(a=>node('li',a)))
 $('readability').replaceChildren(...(problems.length?problems:['No issues found in these basic text checks.']).map(p=>node('li',p)))
}

// A moved bullet is compared as part of its run, never as a deletion and
// an unrelated insertion. All offsets refer to the current draft, not a cache.
const bullet=/^[•●▪◦‣➢✓\uf0b7]|^[-*–] +/
function bulletEnd(lines,i){
 while(i<lines.length&&bullet.test(lines[i].trim()))i++
 return i
}
export function changes(original,draft){
 if(original===draft)return []
 const a=original.split('\n'),b=draft.split('\n'),edits=[],spacing=[]
 const compact=line=>line.replace(/\s+/g,'')
 const same=(a,b)=>compact(a)===compact(b)
 let i=0,j=0
 function take(n,m,label){
  const edit={start:j,from:i,before:a.slice(i,i+n),after:b.slice(j,j+m),label}
  if(same(edit.before.join(''),edit.after.join('')))spacing.push(edit)
  else edits.push(edit)
  i+=n;j+=m
 }
 while(i<a.length||j<b.length){
  const x=a[i],y=b[j]
  if(x===y){i++;j++;continue}
  if(y?.startsWith('Target role: ')&&(!x?.startsWith('Target role: ')||b[j+1]===x)){take(0,1,'Target role added');continue}
  if(y==='Professional Summary'&&b[j+2]===''&&x?.trim()!==y&&b.length-j>a.length-i){
   take(0,3,y+' added');continue
  }
  if(x===undefined){take(0,1,'Line added');continue}
  if(y===undefined){take(1,0,'Line removed');continue}
  if(same(x,y)){take(1,1,'Spacing changed');continue}
  if(!x.trim()){take(1,0,'Blank line removed');continue}
  if(!y.trim()){take(0,1,'Blank line added');continue}
  // A line wrap is a spacing edit only if it preserves all non-space characters.
  if(compact(x).startsWith(compact(y))||compact(y).startsWith(compact(x))){
   let left=compact(x),right=compact(y),n=1,m=1
   while(n+m<66&&left!==right){
    if(left.startsWith(right)&&j+m<b.length)right+=compact(b[j+m++])
    else if(right.startsWith(left)&&i+n<a.length)left+=compact(a[i+n++])
    else break
   }
   if(left===right){take(n,m,'Line wrapping changed');continue}
  }
  if(bullet.test(x.trim())&&bullet.test(y.trim())){
   const n=bulletEnd(a,i)-i,m=bulletEnd(b,j)-j
   if(n===m&&n>1){
    const src=a.slice(i,i+n).map(l=>l.trim()),out=b.slice(j,j+m).map(l=>l.trim())
    if(src.indexOf(out[0])>0||out.indexOf(src[0])>0){
     let stop=n
     while(stop>1&&src[stop-1]===out[stop-1])stop--
     take(stop,stop,'Bullet order changed');continue
    }
   }
  }
  // Align text pasted into an existing draft without building a quadratic diff matrix.
  const balance=(b.length-j)-(a.length-i)
  if(balance){
   const p=balance>0?b.slice(j+1,j+65).findIndex(l=>same(l,x)):-1
   const q=balance<0?a.slice(i+1,i+65).findIndex(l=>same(l,y)):-1
   if(p>=0){take(0,1,'Line added');continue}
   if(q>=0){take(1,0,'Line removed');continue}
  }
  const parts=s=>s.toLowerCase().split(/[,;|]/).map(part=>part.trim()).sort().join('|')
  const label=/[,;|]/.test(x)&&parts(x)===parts(y)?'Skills reordered':bullet.test(x.trim())?'Bullet edited':'Line changed'
  take(1,1,label)
 }
 if(spacing.length)edits.push({spacing,label:'Cleaned up spacing ('+spacing.length+(spacing.length===1?' change)':' changes)')})
 return edits
}
export function undo(text,edit){
 const lines=text.split('\n')
 if(edit.spacing){
  // Original offsets still refer to this draft. Apply all replacements in one pass.
  let at=0
  const result=[]
  for(const part of edit.spacing){
   for(;at<part.start;at++)result.push(lines[at])
   for(const line of part.before)result.push(line)
   at=part.start+part.after.length
  }
  return result.concat(lines.slice(at)).join('\n')
 }
 return lines.slice(0,edit.start).concat(edit.before,lines.slice(edit.start+edit.after.length)).join('\n')
}
export function showEdits($){
 const draft=$('draft'),text=draft.value,edits=changes($('original').value,text)
 const out=$('changes')
 out.replaceChildren()
 $('diffCount').textContent=edits.length+(edits.length===1?' change':' changes')
 if(!edits.length)out.append(node('p','The draft matches your original.'))
 function buttonFor(change,index,label,aria){
  const button=node('button',label,'outline end')
  button.type='button'
  button.setAttribute('aria-label',aria)
  button.onclick=()=>{
   if(draft.value!==text){showEdits($);return}
   draft.value=undo(text,change);draft.oninput()
   $('undoNotice').textContent='Change undone. '+$('diffCount').textContent+' remaining.'
   const controls=out.querySelectorAll('.change > .row button, .change > summary')
   ;(controls[Math.min(index,controls.length-1)]||$('diffTitle')).focus({preventScroll:true})
  }
  return button
 }
 for(const [index,change] of edits.entries()){
  if(change.spacing){
   const fold=node('details','','change')
   fold.append(node('summary',change.label))
   fold.append(buttonFor(change,index,'Undo all spacing','Undo all spacing'))
   // The collapsed group stays compact, with individual undo controls on demand.
   fold.ontoggle=()=>{
    if(!fold.open||fold.children.length>2)return
    for(const part of change.spacing){
     const row=node('div','','row')
     const line=part.before.length?'Original line '+(part.from+1):'Draft line '+(part.start+1)
     row.append(node('span',line+' — '+part.label),buttonFor(part,index,'Undo','Undo spacing on '+line))
     fold.append(row)
    }
   }
   out.append(fold)
   continue
  }
  const item=node('div','','change')
  const row=node('div','','row')
  row.append(node('strong',(index+1)+'. '+change.label),buttonFor(change,index,'Undo','Undo change '+(index+1)+' — '+change.label))
  item.append(row)
  const pair=node('div','','diffPair')
  for(const [label,lines,cls] of [['Original',change.before,'before'],['Draft',change.after,'after']]){
   const box=node('div','',cls)
   const value=lines.length?lines.join('\n')||'(blank line)':'(none)'
   box.append(node('b',label),node('div',value))
   pair.append(box)
  }
  item.append(pair);out.append(item)
 }
}

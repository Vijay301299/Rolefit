import {fillerPhrases} from './filler-phrases.js'

// Treat list entries as literal words, never as regular expressions.
const words=text=>Array.from(text.matchAll(/[\p{L}\p{N}]+/gu))
const dictionary=new Map()
for(const entry of fillerPhrases){
  const [phrase,question]=typeof entry==='string'?[entry]:entry
  const parts=words(phrase.toLowerCase()).map(m=>m[0])
  if(!parts.length)continue
  if(!dictionary.has(parts[0]))dictionary.set(parts[0],[])
  dictionary.get(parts[0]).push({parts,question})
}

function fillers(text){
  const tokens=words(text),seen=new Set(),flags=[]
  tokens.forEach((word,i)=>{
    for(const item of dictionary.get(word[0].toLowerCase())||[]){
      if(seen.has(item))continue
      const {parts,question}=item
      const last=tokens[i+parts.length-1]
      if(!last||!parts.every((p,j)=>tokens[i+j][0].toLowerCase()===p))continue
      const quote=text.slice(word.index,last.index+last[0].length)
      if(/[^\p{L}\p{N}\s\p{Pd}]/u.test(quote))continue
      seen.add(item)
      flags.push({kind:'Filler phrase',reason:'“'+quote+'” is a common phrase that can hide your contribution.',
        question:question||'What did you personally do that shows this?'})
    }
  })
  return flags
}

const marker=/^\s*(?:[•●▪◦‣➢✓◆►▶▫\uf0b7]\s*|(?:[-*+–—]|\d{1,3}[.)]|\(\d{1,3}\))\s+)/
const tool=/\b(?:SAP|SAPFI|SAPCO|SAPFICO|S\/?4HANA|HANA|Oracle|ERP|CRM|NetSuite|Workday|Salesforce|QuickBooks|Xero|Zoho|Tally(?:Prime)?|Excel|Power\s*(?:BI|Query|Pivot)|Pivot\s*tables?|[VXH]LOOKUP|SUMIFS?|VBA|Google Sheets|SQL|Python|Tableau|PowerPoint|WordPress|JavaScript|Java|React|GitHub|Git|Jira|AWS|Azure|Linux|Figma|Canva|GST portal|TRACES|EPFO|HRMS|HRIS|Paybooks|Keka|greytHR)\b/i
const outcome=/\b(?:(?:reduc(?:ed|ing)|lowered|cut|increased|decreased|prevented|avoided|eliminated|removed|saved|recovered|resolved|fixed|caught|corrected|flagged|identified|detected|cleared|shortened|accelerated|automated|improved)\s+(?:[\w-]+\s+){0,4}(?:errors?|delays?|time|costs?|revenue|sales|accuracy|payments?|invoices?|overpayments?|duplicates?|discrepancies|mismatches|backlog|penalties|losses|rework|hours?|days?|spending|waste|fees|refunds?|reports?|reporting|reconciliation|turnaround|cash flow|complaints?|tickets?|retention|conversions?|latency|downtime)|on time|ahead of schedule|before the deadline|without errors?|resulting in\s+\w+|which (?:helped|enabled|allowed)\s+\w+)\b/i
const scale=/\b(?:two|three|four|five|six|seven|eight|nine|ten|dozen|hundreds?|thousands?|millions?|lakhs?|crores?)\s+(?:of\s+)?[a-z]+\b/i

// Ignore list indices and digits embedded in common system and form names.
function hasFigure(body){
  const cleaned=body.replace(/\b(?:S\/?4HANA|Form\s*16[A-B]?|GSTR[ -]?(?:1|3B|9)|Tally\.?ERP\s*9|Office\s*365|Microsoft\s*365)\b/gi,'')
  return /(?:^|[^\p{L}\p{N}])\p{Nd}/u.test(cleaned)
}
export function checkDraft(text){
  const rows=[],openers=new Map(),numbered=[]
  let total=0
  text.split('\n').forEach((raw,index)=>{
    const prefix=raw.match(marker)?.[0]||''
    const body=raw.slice(prefix.length)
    if(!body.trim())return
    const row={line:index+1,prefix,body,flags:fillers(body)}
    rows.push(row)
    if(!prefix)return
    total++
    if(hasFigure(body))numbered.push(row)
    else if(!tool.test(body)&&!outcome.test(body)&&!scale.test(body)){
      row.flags.push({kind:'Missing detail',reason:'I couldn’t spot a named tool or system, the scale of your work or a concrete outcome.',
        question:'Which system did you use, how much work was involved or what changed?'})
    }
    const first=body.match(/^[^\p{L}\p{N}]*([\p{L}]+)/u)?.[1]
    if(first){
      const key=first.toLowerCase()
      if(!openers.has(key))openers.set(key,[])
      openers.get(key).push({row,first})
    }
  })
  for(const group of openers.values()){
    if(group.length<2)continue
    for(const {row,first} of group){
      row.flags.unshift({kind:'Repeated opener',reason:group.length+' bullets start with “'+first+'”, including line '+(group[0].row===row?group[1]:group[0]).row.line+'.',
        question:'What action best describes your part in this task?'})
    }
  }
  const numbers=total>=3&&numbered.length/total>=0.8?{
    kind:'Frequent numbers',rows:numbered,
    reason:numbered.length+' of '+total+' bullets contain figures. This check appears at 80% or more across at least 3 bullets. Keep useful figures you can verify.',
    question:'Which figures help explain your work? Would a description of what changed be clearer on any line?'
  }:null
  return {total,numbers,lines:rows.filter(row=>row.flags.length)}
}

function element(tag,text='',className=''){
  const node=document.createElement(tag)
  node.textContent=text
  if(className)node.className=className
  return node
}

// The editor contains only the current line. The question is never inserted.
export function setupSpecificity($){
  const draft=$('draft'),list=$('genericItems'),notice=$('genericStatus')
  function render(){
    const {total,numbers,lines}=checkDraft(draft.value)
    const count=lines.reduce((sum,row)=>sum+row.flags.length,numbers?1:0)
    const groups=[]
    // Keep unfinished edits to other unchanged lines while applying one edit.
    const open=new Map()
    for(const box of list.querySelectorAll('details')){
      const field=box.querySelector('textarea')
      if(field.value!==field.defaultValue||box.open){
        open.set(box.dataset.key,{line:field.dataset.line,original:field.defaultValue,value:field.value,show:box.open})
      }
    }
    function group(key,title,flags,rows){
      const box=element('details')
      box.dataset.key=key
      const summary=element('summary')
      summary.append(element('span',title))
      box.append(summary)
      for(const flag of flags){
        const prompt=element('div','','genericPrompt')
        prompt.append(element('strong',flag.kind),element('p',flag.reason),element('b',flag.question))
        box.append(prompt)
      }
      const label=element('label'),field=element('textarea')
      const apply=element('button','Apply my wording','outline')
      apply.type='button'
      field.rows=3
      field.autocomplete='off'
      field.spellcheck=false
      const previous=open.get(key)
      const pending=new Map()
      let current
      function validate(){
        apply.disabled=!field.value.trim()||field.value===current.body||field.value.includes('\n')
      }
      function select(row){
        if(current)pending.set(current.line,field.value)
        current=row
        field.dataset.line=row.line
        field.defaultValue=row.body
        field.value=pending.get(row.line)??row.body
        if(previous?.line===String(row.line)&&previous.original===row.body&&!pending.has(row.line)){
          field.value=previous.value
          box.open=previous.show
        }
        label.replaceChildren('Your wording for line '+row.line,field)
        validate()
      }
      if(rows.length>1){
        const choose=element('label','Choose a bullet to review')
        const selectLine=element('select')
        rows.forEach((row,i)=>selectLine.add(new Option('Line '+row.line+' · '+row.body,i)))
        selectLine.selectedIndex=Math.max(0,rows.findIndex(row=>String(row.line)===previous?.line))
        selectLine.onchange=()=>select(rows[selectLine.selectedIndex])
        choose.append(selectLine)
        box.append(choose)
        select(rows[selectLine.selectedIndex])
      }else select(rows[0])
      field.oninput=validate
      apply.onclick=()=>{
        const content=draft.value.split('\n')
        if(!box.isConnected||content[current.line-1]!==current.prefix+current.body)return
        validate()
        if(apply.disabled)return
        content[current.line-1]=current.prefix+field.value
        draft.value=content.join('\n')
        draft.oninput()
        notice.textContent='Updated line '+current.line+'. You can undo this in What changed.'
        notice.focus({preventScroll:true})
        notice.scrollIntoView({block:'nearest'})
      }
      box.append(label,element('p','Edit one line in your own words. Only apply details you can confirm.'),apply)
      groups.push(box)
    }
    if(numbers)group('numbers','Numbers in '+numbers.rows.length+' of '+total+' bullets',[numbers],numbers.rows)
    for(const row of lines){
      group(String(row.line),'Line '+row.line+' · '+row.body,row.flags,[row])
    }
    list.replaceChildren(...groups)
    notice.textContent=''
    $('genericCount').textContent=count?count+(count===1?' flag':' flags')+' · Open a row to see why.':'No flags in this draft.'
    $('genericHint').hidden=total>0||!draft.value.trim()
  }
  function clear(){
    list.replaceChildren()
    notice.textContent=$('genericCount').textContent=''
    $('genericHint').hidden=true
  }
  return {render,clear}
}

// Share the same wording and detail checks with practice answers.
export {fillers, tool as systemPattern, hasFigure}

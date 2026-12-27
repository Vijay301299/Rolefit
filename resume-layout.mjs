// Print-only interpretation of the text. No editing, matching or persistence here.
import {heading,resumeTerms} from './tailor.mjs'
import {changes,pretty} from './review.mjs'
import {unzlibSync} from './zip.mjs'
import {regular,bold} from './resume-fonts.mjs'

const bullet=/^(?:[•●▪◦‣➢✓◆►▶▫\uf0b7]\s*|[-*+–—]\s+)/
const extra=/^(?:training(?: and credentials)?|credentials|certifications? and training|professional development|awards and achievements|achievements|accomplishments|employment history|work history|internships?|volunteering|volunteer experience|academic background|educational qualifications?|contact(?: information| details)?|references|courses|career objective|about me|additional information|technical expertise|areas of expertise|areas of interest|technical proficiencies|licenses and certifications|relevant coursework|positions of responsibility|languages known|personal projects|selected projects|academic projects|soft skills|hard skills|skills and tools|tools and technologies|declaration)$/i
const cleanLabel=s=>s.trim().replace(/[:\s]+$/,'').replace(/\s+/g,' ')
function section(s){
 const label=cleanLabel(s)
 if(!heading.test(label)&&!extra.test(label))return ''
 const key=label.toLowerCase()
 if(/^(?:(?:professional|technical|key|core|functional|relevant|software) )?(?:skills(?: & tools| and tools)?|competencies|expertise)$/.test(key))return 'skills'
 if(/^(?:(?:work|professional|relevant) )?(experience|employment history|work history)$/.test(key))return 'experience'
 if(/^(professional |career |personal )?(summary|profile)$/.test(key))return 'summary'
 return key
}

export function safeName(value){
 return value.normalize('NFC').replace(/\.(?:pdf|docx?|txt)$/i,'').replace(/[^\p{L}\p{M}\p{N} _-]/gu,'')
   .replace(/[ _-]+/g,'_').slice(0,100).replace(/^_+|_+$/g,'')
}
export function defaultName(original){
 const line=original.trimStart().split(/\r?\n/)[0].trim().replace(/^name\s*:\s*/i,'').split(/\s+[|–—-]\s+|\t/)[0]
 if(!line||section(line)||/@|\d|\b(?:resume|résumé|job description|curriculum vitae|cv|responsibilities|target role)\b/i.test(line))return 'Resume'
 const tokens=safeName(line.replace(/^(?:mr|mrs|ms|dr)\.?\s+/i,'')).split('_').filter(Boolean)
 if(!tokens.length||tokens.length>6)return 'Resume'
 return (tokens.length===1?tokens:[tokens[0],tokens.at(-1)]).map(word=>/^[A-Z]{3,}$/.test(word)?word[0]+word.slice(1).toLowerCase():word).join('_')+'_Resume'
}

function face(src){
 const bytes=str=>Uint8Array.from(atob(str),c=>c.charCodeAt(0))
 const map=new DataView(unzlibSync(bytes(src.map)).buffer),glyphs=new Map()
 for(let i=0;i<map.byteLength;i+=6){
  glyphs.set(String.fromCharCode(map.getUint16(i)),{gid:map.getUint16(i+2),width:map.getUint16(i+4)})
 }
 return {glyphs,compressed:bytes(src.font)}
}
export const fonts=[face(regular),face(bold)]
export const styles={
 name:{size:22,line:26,before:0,after:3,color:'143450',bold:true},
 tagline:{size:12,line:15,before:0,after:2,color:'006B70',bold:true},
 contact:{size:10,line:12,before:0,after:2,color:'202D39'},
 heading:{size:11.5,line:14,before:6,after:2,color:'006B70',bold:true},
 role:{size:11,line:13.5,before:3,after:2,color:'143450',bold:true},
 body:{size:11,line:13.5,before:0,after:2,color:'202D39'},
 bullet:{size:11,line:13.5,before:0,after:2,color:'202D39',indent:14}
}
const roleDate=/\b(?:19|20)\d\d\s*(?:[-–—]|to)\s*(?:[a-z]{3,9}\.?\s*)?(?:\d{2,4}|present|current|now)\b/i
const contact=/@|https?:|www\.|linkedin\.com|github\.com|github\.io|(?:\d[\s().+-]*){9}/i
export function paragraphs(input){
 const rows=[]
 let header=true,topic=''
 for(const raw of input.split(/\r?\n/)){
  const line=raw.trim().normalize('NFC')
  if(!line)continue
  const text=line.replace(/\s+/g,' ')
  const key=section(text)
  let kind='body'
  if(key){
   kind='heading';header=false;topic=key
  }else if(bullet.test(text)){kind='bullet';header=false}
  else if(!rows.length&&!contact.test(text))kind='name'
  else if(header&&contact.test(text))kind='contact'
  else if(header&&rows.length===1&&text.length<90&&(/\||^target role:/i.test(text)))kind='tagline'
  else if(topic==='experience'&&roleDate.test(text))kind='role'
  else if(/^(?:(?:academic|selected|personal) )?projects$/.test(topic)&&rows.at(-1)?.kind==='heading'&&text.length<75)kind='role'
  const value=kind==='bullet'?text.replace(bullet,''):text
  if(!value)continue
  const date=line.match(/\s{2,}((?:[A-Za-z]{3,9}\.?\s+)?(?:19|20)\d\d\s*(?:[-–—]|to)\s*(?:[a-z]{3,9}\.?\s*)?(?:\d{2,4}|present|current|now))$/i)
  if(date&&['role','body'].includes(kind)){
   rows.push({kind,text:value,key,date:date[1].replace(/\s+/g,' ')})
   continue
  }
  // Join a PDF line wrap to its paragraph, without changing the order of words.
  const prior=rows.at(-1)
  if(kind==='body'&&prior&&['body','bullet'].includes(prior.kind)&&
      (prior.text.length>=75||prior.text.endsWith(','))&&
      !/[.!?]$/.test(prior.text)&&/^(?:\p{Ll}|\d+[–-]\d+\s)/u.test(value)&&!/[|:]/.test(value)){
   prior.text+=' '+value
  }else rows.push({kind,text:value,key})
 }
 return rows
}

const datePattern=/\b(?:(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\.?[\s,-]+(?:19|20)\d{2}|(?:0?[1-9]|1[0-2])[./-](?:19|20)\d{2}|(?:19|20)\d{2}[./-](?:0?[1-9]|1[0-2]))\b/ig
export function finalChecks(text,original,layout,reviewed){
 const checks=[]
 function add(title,problem,ok){checks.push({title,warning:!!problem,message:problem||ok})}
 const email=/[^\s@]+@[^\s@]+\.[^\s@]+/.test(text)
 const phone=text.split(/\r?\n/).some(line=>(line.match(/\+?\d[\d ()-]{6,}\d/g)||[]).some(token=>{
  const digits=token.replace(/\D/g,'')
  return digits.length>=9&&digits.length<=15&&!/^\d{4}\s*-\s*\d{4}/.test(token)
 }))
 add('Contact details',!email&&!phone?'Add an email address and phone number near your name.':!email?'Add an email address near your name.':!phone?'Add a phone number near your name.':'','Email and phone number found.')
 const seen=new Set(),empty=[],duplicates=new Set()
 layout.rows.forEach(({key,text},i)=>{
  const inline=!key&&text.match(/^([^:]{2,42}):\s*\S/)
  const label=inline?inline[1]:text
  const id=key||(inline&&section(label))
  if(!id)return
  if(key&&(!layout.rows[i+1]||layout.rows[i+1].key))empty.push(label)
  if(seen.has(id))duplicates.add(label)
  seen.add(id)
 })
 add('Empty sections',empty.length?'Add details under '+empty.join(', ')+' or remove the empty heading.':'','No empty headings found.')
 add('Duplicate sections',duplicates.size?'Combine duplicate content under one heading for '+[...duplicates].join(', ')+'.':'','No repeated headings found.')
 const formats=new Map()
 for(const [date] of text.matchAll(datePattern)){
  const month=date.match(/^[a-z]+/i)?.[0]
  const format=month?(month.length>3&&!/^sept$/i.test(month)?'full month':/^may$/i.test(month)?'May':'short month'):
   /^\d{4}/.test(date)?'Y'+date[4]+'M':'M'+date.match(/[./-]/)[0]+'Y'
  if(!formats.has(format))formats.set(format,date)
 }
 if(formats.has('May')&&(formats.has('full month')||formats.has('short month')))formats.delete('May')
 add('Date formats',formats.size>1?'Use one date style throughout. Check '+[...formats.values()].join(' and ')+'.':'','No mixed month and year formats detected.')
 const n=layout.pages.length
 add('Length',n>2?n+' pages. Shorten less relevant points to fit two pages.':'',n+' page'+(n===1?'':'s')+' on '+layout.size+'.')
 const edits=changes(original,text)
 const old=resumeTerms(original),latest=resumeTerms(text)
 const added=[...latest.keys()].filter(t=>!old.has(t))
 const removed=[...old.keys()].filter(t=>!latest.has(t))
 const notes=[]
 if(added.length)notes.push('New terms include '+added.map(pretty).join(', ')+'.')
 if(removed.length)notes.push('Terms no longer found include '+removed.map(pretty).join(', ')+'.')
 if(edits.some(edit=>edit.label==='Skills reordered'))notes.push('Skills were reordered.')
 notes.push('Open Review changes to verify the edits or go back to correct them.')
 add('Skills and edits',edits.length&&!reviewed?notes.join(' '):'',edits.length?'Reviewed for this draft.':'No changes to review.')
 return {checks,edits,added}
}

function wrap(text,max,style,missing){
 const map=fonts[+!!style.bold].glyphs
 const width=s=>{
  let sum=0
  for(const c of s){
   const glyph=map.get(c)
   if(!glyph)missing.add(c)
   sum+=glyph?.width??1000
  }
  return sum*style.size/1000
 }
 const lines=[]
 let line='',used=0
 for(const word of text.split(' ')){
  const w=width(word),gap=line?width(' '):0
  if(line&&used+w+gap>max){lines.push(line);line='';used=0}
  if(w<=max){used+=w+(line?gap:0);line+=(line?' ':'')+word;continue}
  for(const c of word){
   const cw=width(c)
   if(used+cw>max){lines.push(line);line='';used=0}
   line+=c;used+=cw
  }
 }
 if(line)lines.push(line)
 return lines
}

export function paginate(text,size='A4'){
 const [width,height]=size==='Letter'?[612,792]:[595.3,841.9]
 const margin=42,side=45,missing=new Set(),rows=paragraphs(text)
 const pages=[[]],available=height-2*margin
 let y=margin
 const turn=()=>{pages.push([]);y=margin}
 for(const row of rows){
  const style=styles[row.kind]
  const max=width-side*2-(style.indent||0)-2
  row.lines=wrap(row.text,max,style,missing)
  if(row.date&&row.lines.length===1){
   const map=fonts[+!!style.bold].glyphs
   const span=s=>Array.from(s).reduce((sum,c)=>sum+(map.get(c)?.width??1000)*style.size/1000,0)
   if(span(row.text)+12<=max){
    row.dateX=width-side-span(row.date)
    row.lines=[row.text.slice(0,-row.date.length).trimEnd()]
   }
  }
 }
 for(const [i,row] of rows.entries()){
  const style=styles[row.kind],next=rows[i+1],nextStyle=next&&styles[next.kind]
  const block=style.before+row.lines.length*style.line+style.after
  let need=block
  if(['heading','role','name'].includes(row.kind)&&next)
   need+=nextStyle.before+Math.min(3,next.lines.length)*nextStyle.line+nextStyle.after
  if(y>margin&&y+Math.min(available,need)>height-margin)turn()
  row.page=pages.length-1
  y+=style.before
  for(const [j,line] of row.lines.entries()){
   if(y+style.line>height-margin)turn()
   const baseline=y+style.size
   if(!j&&row.kind==='bullet')pages.at(-1).push({x:side,baseline,text:'•',style})
   pages.at(-1).push({x:side+(style.indent||0),baseline,text:line,style})
   if(row.dateX)pages.at(-1).push({x:row.dateX,baseline,text:row.date,style})
   y+=style.line
  }
  y+=style.after
 }
 return {width,height,margin,side,size,rows,pages,missing}
}

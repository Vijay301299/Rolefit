import {heading,resumeTerms,isSoft} from './tailor.mjs'
import {skillQuestions} from './question-bank.js'

export const story=[
  ['Situation','The background','What was happening, and where?'],
  ['Task','Your responsibility','What were you expected to do?'],
  ['Action','The steps you took','What did you personally do, and how?'],
  ['Result','What happened afterwards','What changed or what did you learn?']
]
export const walkthrough=[
  ['Problem','What needed solving?'],
  ['My part','What did you contribute yourself?'],
  ['Result','What happened or what did you learn?']
]

const bullet=/^(?:[•●▪◦‣➢✓◆►▶▫\uf0b7]\s*|(?:[-*+–—]|\d{1,3}[.)]|\(\d{1,3}\))\s+)/
const section=/^(?:(?:professional|key|core|technical|soft|hard|computer|functional|relevant|personal|academic|college|major|selected|final[- ]year|independent|other|software|mini)\s+)*(skills?(?:\s*(?:&|and)\s*tools)?|competencies|technologies|tools|expertise|projects?(?: experience| work| undertaken| title| name| #?\d+)?)(?:\s*[:–—-]\s*(.*)|\s*)$/i
const extraHeading=/^(?:internships?|employment history|professional development|work history|qualifications?|awards and achievements|career objective|extracurricular activities|contact(?: details)?|references|certifications? and training)\s*:?$/i

// Keep common named combinations together when splitting a skills list.
function listedSkills(text){
  const output=[]
  for(const part of text.split(/[,;|•▪\t]|\s+\/\s+/)){
    const s=part.replace(/^[^:]{1,32}:\s*/,'').trim()
    if(!s)continue
    const whole=Array.from(resumeTerms(s).values()).some(x=>x.wording.toLowerCase()===s.toLowerCase())
    if(whole)output.push(s)
    else output.push(...s.split(/\s+and\s+/i).map(t=>t.trim()).filter(Boolean))
  }
  return output
}

export function extract(text){
  const lines=[],terms=new Map(),seen=new Map()
  let mode='',projectList=false,first=true
  for(const [index,raw] of text.split(/\r?\n/).entries()){
    const source=raw.trim()
    if(!source)continue
    const isBullet=bullet.test(source),body=source.replace(bullet,'').trim()
    if(!body)continue
    const label=body.match(section)
    if(label&&!isBullet&&!label[2]){
      mode=/^project/i.test(label[1])?'project':'skill'
      projectList=mode==='project'
      first=false
      continue
    }
    if(!isBullet&&!label&&(heading.test(body)||extraHeading.test(body))){
      mode=''
      first=false
      continue
    }
    const inline=label?.[2]?.trim()
    const type=inline?(/^project/i.test(label[1])?'project':'skill'):mode
    const value=inline||body
    const hits=resumeTerms(value)
    if(!isBullet&&!type){
      const contact=/(?:\S+@\S+|https?:\/\/|linkedin\.com|github\.com|^(?:phone|email|mobile|contact|address|location|target role)\s*:|^\+?[\d .()-]{8,}$)/i.test(body)
      const name=first&&!hits.size&&/^(?:name:\s*)?[\p{L}.'’-]+(?:\s+[\p{L}.'’-]+){0,3}$/iu.test(body)
      first=false
      if(contact||name)continue
    }
    first=false
    // A Projects section can contain a list of project names or titles with sub-bullets.
    if(type==='project'&&(!isBullet||inline))projectList=false
    const project=type==='project'&&(!isBullet||projectList||!!inline||/\s[|–—]\s|^project\b|^[^:]{2,55}:\s/i.test(body))
    const line={num:index+1,text:source,items:[],project,bullet:isBullet}
    const add=(kind,title,canonical=title)=>line.items.push({kind,title,canonical})
    if(project)add('Project',value)
    if(isBullet)add('Bullet',body)
    const skill=(word,canonical)=>{
      const id=canonical.toLowerCase()
      if(!isSoft(canonical)&&!terms.has(id))terms.set(id,{id,title:word,canonical})
      // Prefer the Skills section over an earlier mention in a summary.
      const previous=seen.get(id)
      if(previous){
        if(previous.explicit||type!=='skill')return
        const {owner}=previous
        owner.items=owner.items.filter(item=>item.kind!=='Skill'||item.canonical.toLowerCase()!==id)
        if(!owner.items.length)owner.items.push({kind:'Resume line',title:owner.text})
      }
      seen.set(id,{owner:line,explicit:type==='skill'})
      add('Skill',word,canonical)
    }
    if(type==='skill'||(project&&value.includes('|'))){
      const names=listedSkills(type==='skill'?value:value.slice(value.indexOf('|')+1))
      for(const name of names){
        const found=resumeTerms(name)
        if(!found.size&&name.length<=90)skill(name,name)
        for(const [canonical,hit] of found)skill(hit.wording,canonical)
      }
    }
    for(const [canonical,hit] of hits)skill(hit.wording,canonical)
    if(!line.items.length)add('Resume line',body)
    lines.push(line)
  }
  return {lines,terms:[...terms.values()]}
}

export function likely(item){
  const name='“'+item.title+'”'
  if(item.kind==='Skill')return [
    'You listed '+name+'. '+(Object.hasOwn(skillQuestions,item.canonical)?skillQuestions[item.canonical]:'How would you explain this to someone new to it?'),
    'Where have you used or practised this skill, including in coursework?',
    'How would you check your work or recognise a mistake?'
  ]
  if(item.kind==='Project')return [
    'What problem did you set out to solve in '+name+'?',
    'Which part was yours, and why did you choose that approach?',
    'How did you check the result, and what would you change next time?'
  ]
  if(item.kind==='Bullet')return [
    'You wrote '+name+'. What was your own contribution?',
    'Which steps or tools did you use, and why?',
    'How did you know whether your work helped?'
  ]
  return ['What would you like an interviewer to understand about '+name+'?',
    'What example from your own experience or studies illustrates this?']
}

export function status(line){
  if(line.ready)return 'Ready'
  return line.items.some(item=>item.answers.some(s=>s.trim()))?'Draft':'Not started'
}

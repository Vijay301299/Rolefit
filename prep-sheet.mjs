import {zipSync,strToU8} from './zip.mjs'
import {story,walkthrough,status,likely} from './prep-model.mjs'
import {bank} from './question-bank.js'

// Word and PDF share the same content. No example answers or generated notes.
export function sheet({lines,terms}){
  const rows=[]
  const add=(text,kind='body')=>rows.push({text,kind})
  add('My prep sheet','title')
  add(lines.filter(l=>l.ready).length+' of '+lines.length+' lines ready to explain')
  if(terms.length){
    add('Technical terms','section')
    add('I can explain this in one sentence')
    for(const term of terms)add(term.title+'  /  '+(term.rating||'Unrated'))
  }
  for(const line of lines){
    add('Line '+line.num+'  /  '+status(line),'section')
    add(line.text,'bold')
    for(const item of line.items){
      add(item.kind+'  /  '+item.title,'heading')
      add('Likely questions','bold')
      for(const q of likely(item))add('• '+q)
      for(const [i,[label]] of story.entries())add(label+'  —  '+item.answers[i])
      if(item.kind==='Project'){
        add('60-second walkthrough','bold')
        for(const [i,[label]] of walkthrough.entries())add(label+'  —  '+item.answers[i+4])
      }
    }
  }
  add('Fresher question bank','section')
  for(const {topic,questions} of bank){
    add(topic,'heading')
    for(const q of questions)add('• '+q)
  }
  return rows
}

const escape=t=>t.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
export function wordSheet(rows){
  const xml=rows.map(({text,kind})=>{
    const size={body:23,title:40,section:32,heading:27,bold:23}[kind]
    const value=escape(text).split('\n').join('</w:t><w:br/><w:t xml:space="preserve">')
    const emphasis=kind!=='body'
    return '<w:p><w:pPr>'+(emphasis?'<w:keepNext/>':'')+'<w:spacing w:before="'+(emphasis?140:0)+'" w:after="90"/></w:pPr><w:r><w:rPr>'+
      (emphasis?'<w:b/>':'')+'<w:color w:val="'+(size>23?'993916':'232A27')+'"/><w:sz w:val="'+size+'"/></w:rPr><w:t xml:space="preserve">'+value+'</w:t></w:r></w:p>'
  }).join('')
  const files={
    '[Content_Types].xml':strToU8('<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>'),
    '_rels/.rels':strToU8('<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>'),
    'word/document.xml':strToU8('<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+xml+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/></w:sectPr></w:body></w:document>')
  }
  return new Blob([zipSync(files)],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'})
}

// Self-contained A4 PDF. Standard Latin text stays searchable. Draw a line
// with local browser fonts if it needs characters outside WinAnsi.
const special='€\u0000‚ƒ„…†‡ˆ‰Š‹Œ\u0000Ž\u0000\u0000‘’“”•–—˜™š›œ\u0000žŸ'
function encode(line){
  let hex=''
  for(const char of line){
    let code=char.codePointAt(0)
    if(code>255||code<32||(code>126&&code<160)){
      const i=special.indexOf(char)
      if(i<0)return null
      code=128+i
    }
    hex+=code.toString(16).padStart(2,'0')
  }
  return hex
}
function wrap(ctx,text){
  const out=[]
  for(const paragraph of text.split('\n')){
    let line=''
    for(const part of paragraph.match(/\S+\s*|\s+/gu)||[]){
      if(ctx.measureText(line+part).width<=484){line+=part;continue}
      if(line){out.push(line.trimEnd());line=''}
      if(ctx.measureText(part).width<=484){line=part;continue}
      for(const char of part){
        if(ctx.measureText(line+char).width>484){out.push(line);line=''}
        line+=char
      }
    }
    out.push(line.trimEnd())
  }
  return out
}
export function pdfSheet(rows){
  const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
  const objects=[null,'<< /Type /Catalog /Pages 2 0 R >>',null]
  function put(value){objects.push(value);return objects.length-1}
  for(const name of ['Helvetica','Helvetica-Bold'])
    put('<< /Type /Font /Subtype /Type1 /BaseFont /'+name+' /Encoding /WinAnsiEncoding >>')
  let commands='',images='',y=792
  const pages=[]
  function page(){
    const stream=put('<< /Length '+commands.length+' >>\nstream\n'+commands+'endstream')
    const id=put('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /A 3 0 R /B 4 0 R >> /XObject << '+images+' >> >> /Contents '+stream+' 0 R >>')
    pages.push(id+' 0 R')
    commands='';images='';y=792
  }
  for(const {kind,text} of rows){
    const size={title:23,section:17,heading:14,body:11,bold:11}[kind]
    const font=(kind==='body'?'':'bold ')+size+'px Arial, sans-serif'
    ctx.font=font
    const parts=wrap(ctx,text.replace(/\t/g,'    '))
    if(kind!=='body'&&commands)y-=7
    if(y<52+(kind==='body'?0:Math.min(3,parts.length+1)*(size+5)))page()
    for(const line of parts){
      if(y<50)page()
      const hex=encode(line)
      if(hex!==null){
        commands+=(size>11?'0.60 0.22 0.09':'0.12 0.16 0.14')+' rg BT /'+(kind==='body'?'A':'B')+' '+size+' Tf 50 '+y+' Td <'+hex+'> Tj ET\n'
      }else{
        const h=size+6
        canvas.width=495*3;canvas.height=h*3
        ctx.scale(3,3);ctx.fillStyle='#ffffff';ctx.fillRect(0,0,495,h)
        ctx.font=font;ctx.fillStyle=size>11?'#993916':'#232A27';ctx.fillText(line,0,size+1,494)
        const jpg=atob(canvas.toDataURL('image/jpeg',0.96).split(',')[1])
        const id=put('<< /Type /XObject /Subtype /Image /Width '+canvas.width+' /Height '+canvas.height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+jpg.length+' >>\nstream\n'+jpg+'\nendstream')
        images+='/I'+id+' '+id+' 0 R '
        commands+='q 495 0 0 '+h+' 50 '+(y-5)+' cm /I'+id+' Do Q\n'
      }
      y-=size+5
    }
    y-=3
  }
  if(commands)page()
  objects[2]='<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.join(' ')+'] >>'
  let file='%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'
  let table='xref\n0 '+objects.length+'\n0000000000 65535 f \n'
  for(let i=1;i<objects.length;i++){
    table+=String(file.length).padStart(10,'0')+' 00000 n \n'
    file+=i+' 0 obj\n'+objects[i]+'\nendobj\n'
  }
  const offset=file.length
  file+=table+'trailer\n<< /Size '+objects.length+' /Root 1 0 R >>\nstartxref\n'+offset+'\n%%EOF\n'
  return new Blob([Uint8Array.from(file,c=>c.charCodeAt(0))],{type:'application/pdf'})
}

export function downloadPrep(model,format){
  const rows=sheet(model)
  const url=URL.createObjectURL(format==='docx'?wordSheet(rows):pdfSheet(rows))
  const a=document.createElement('a')
  a.href=url
  a.download='My prep sheet.'+format
  a.click()
  setTimeout(()=>URL.revokeObjectURL(url),30000)
}

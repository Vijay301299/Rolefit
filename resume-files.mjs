// Both exports use the same ordered paragraphs and print metrics.
import {zipSync,strToU8,unzlibSync} from './zip.mjs'
import {fonts,styles} from './resume-layout.mjs'

const xml=s=>s.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const ns='http://schemas.openxmlformats.org/wordprocessingml/2006/main'
const rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships/'
const mime='application/vnd.openxmlformats-officedocument.wordprocessingml.'
const twips=v=>Math.round(v*20)
const families='<w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:eastAsia="Calibri" w:cs="Calibri"/>'
const styleIDs={name:'Title',tagline:'Subtitle',contact:'Contact',heading:'Heading1',body:'Normal',role:'Position',bullet:'ListBullet'}
function paraStyle(kind){
 const id=styleIDs[kind],s=styles[kind]
 const label=({heading:'heading 1',bullet:'List Bullet'})[kind]||id
 const base=kind==='body'?'':'<w:basedOn w:val="Normal"/>'
 const keep=['name','heading','role'].includes(kind)?'<w:keepNext/>':''
 const props=families+(s.bold?'<w:b/>':'')+'<w:color w:val="'+s.color+'"/><w:sz w:val="'+s.size*2+'"/><w:szCs w:val="'+s.size*2+'"/>'
 return '<w:style w:type="paragraph" w:styleId="'+id+'"'+(kind==='body'?' w:default="1"':'')+'><w:name w:val="'+label+'"/>'+base+
  '<w:next w:val="Normal"/><w:qFormat/><w:pPr>'+keep+'<w:keepLines/><w:spacing w:before="'+twips(s.before)+'" w:after="'+twips(s.after)+'" w:line="'+twips(s.line)+'" w:lineRule="exact"/>'+
  (kind==='heading'?'<w:outlineLvl w:val="0"/>':'')+'</w:pPr><w:rPr>'+props+'</w:rPr></w:style>'
}
export function wordFile(layout){
 const {rows,width,height,margin,side}=layout
 const parts=rows.map(({kind,text,page,date,dateX},i)=>{
  const list=kind==='bullet'?'<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>':''
  const turn=i&&page!==rows[i-1].page?'<w:pageBreakBefore/>':''
  const tab=dateX?'<w:tabs><w:tab w:val="right" w:pos="'+twips(width-2*side-0.5)+'"/></w:tabs>':''
  const content=dateX?xml(text.slice(0,-date.length).trimEnd())+'</w:t><w:tab/><w:t>'+xml(date):xml(text)
  return '<w:p><w:pPr><w:pStyle w:val="'+styleIDs[kind]+'"/>'+turn+list+tab+'</w:pPr><w:r><w:t xml:space="preserve">'+content+'</w:t></w:r></w:p>'
 })
 const declarations=['document','styles','numbering'].map(p=>'<Override PartName="/word/'+p+'.xml" ContentType="'+mime+(p==='document'?'document.main':p)+'+xml"/>').join('')
 const relationships=items=>'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'+items.map(([type,target],i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+rel+type+'" Target="'+target+'"/>').join('')+'</Relationships>'
 const indent=twips(styles.bullet.indent)
 const pkg={
  '[Content_Types].xml':'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+declarations+'</Types>',
  '_rels/.rels':relationships([['officeDocument','word/document.xml']]),
  'word/_rels/document.xml.rels':relationships([['styles','styles.xml'],['numbering','numbering.xml']]),
  'word/styles.xml':'<w:styles xmlns:w="'+ns+'">'+Object.keys(styleIDs).map(paraStyle).join('')+'</w:styles>',
  'word/numbering.xml':'<w:numbering xmlns:w="'+ns+'"><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="singleLevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/><w:pPr><w:tabs><w:tab w:val="num" w:pos="'+indent+'"/></w:tabs><w:ind w:left="'+indent+'" w:hanging="'+indent+'"/></w:pPr><w:rPr>'+families+'</w:rPr></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>',
  'word/document.xml':'<w:document xmlns:w="'+ns+'"><w:body>'+parts.join('')+'<w:sectPr><w:pgSz w:w="'+twips(width)+'" w:h="'+twips(height)+'"/><w:pgMar w:top="'+twips(margin)+'" w:bottom="'+twips(margin)+'" w:left="'+twips(side)+'" w:right="'+twips(side)+'" w:header="0" w:footer="0" w:gutter="0"/><w:cols w:num="1"/></w:sectPr></w:body></w:document>'
 }
 const encoded=Object.fromEntries(Object.entries(pkg).map(([path,content])=>[path,strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+content)]))
 return new Blob([zipSync(encoded)],{type:mime+'document'})
}

const hex=n=>n.toString(16).padStart(4,'0')
const decimal=n=>Number(n.toFixed(3))
function binary(bytes){
 let value=''
 for(let i=0;i<bytes.length;i+=8192)value+=String.fromCharCode(...bytes.subarray(i,i+8192))
 return value
}
// No raster pages. Every drawn character has a Unicode mapping for search and selection.
export function pdfFile({pages,width,height,missing}){
 if(missing.size)throw Error('Use browser printing for these characters.')
 const objects=['','<< /Type /Catalog /Pages 2 0 R >>','']
 const put=value=>objects.push(value)-1
 const stream=(data,props='')=>put('<< /Length '+data.length+' '+props+' >>\nstream\n'+data+'\nendstream')
 const maps=[new Map(),new Map()]
 function show(line){
  const {x,baseline,text,style}=line
  const face=+!!style.bold,map=maps[face]
  let bytes=''
  for(const c of text){
   if(!map.has(c))map.set(c,{id:map.size+1,...fonts[face].glyphs.get(c)})
   bytes+=hex(map.get(c).id)
  }
  const rgb=style.color.match(/../g).map(t=>decimal(parseInt(t,16)/255)).join(' ')
  return rgb+' rg BT /F'+face+' '+style.size+' Tf '+x+' '+decimal(height-baseline)+' Td <'+bytes+'> Tj ET\n'
 }
 const content=pages.map(page=>stream(page.map(show).join('')))
 const refs=maps.map((map,i)=>{
  if(!map.size)return ''
  const name='RolefitText-'+(i?'Bold':'Regular')
  const data=fonts[i].compressed
  const font=stream(binary(data),'/Filter /FlateDecode /Length1 '+unzlibSync(data).length)
  const descriptor=put('<< /Type /FontDescriptor /FontName /'+name+' /Flags 32 /FontBBox [-600 -400 1900 1200] /ItalicAngle 0 /Ascent 950 /Descent -250 /CapHeight 635 /StemV '+(i?120:80)+' /FontFile2 '+font+' 0 R >>')
  const chars=[...map],ids=new Uint8Array((chars.length+1)*2)
  const entries=chars.map(([c,{id,gid}])=>{
   ids[id*2]=gid>>8;ids[id*2+1]=gid&255
   return '<'+hex(id)+'> <'+hex(c.codePointAt(0))+'>'
  })
  let cmap='/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n/CMapName /RolefitUnicode'+i+' def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n'
  for(let k=0;k<entries.length;k+=100){
   const chunk=entries.slice(k,k+100)
   cmap+=chunk.length+' beginbfchar\n'+chunk.join('\n')+'\nendbfchar\n'
  }
  const unicode=stream(cmap+'endcmap\nCMapName currentdict /CMap defineresource pop\nend\nend')
  const cid=put('<< /Type /Font /Subtype /CIDFontType2 /BaseFont /'+name+' /CIDSystemInfo << /Registry (Adobe) /Ordering (Identity) /Supplement 0 >> /FontDescriptor '+descriptor+' 0 R /CIDToGIDMap '+stream(binary(ids))+' 0 R /W [1 ['+chars.map(([,g])=>g.width).join(' ')+']] >>')
  const root=put('<< /Type /Font /Subtype /Type0 /BaseFont /'+name+' /Encoding /Identity-H /DescendantFonts ['+cid+' 0 R] /ToUnicode '+unicode+' 0 R >>')
  return '/F'+i+' '+root+' 0 R'
 }).join(' ')
 const kids=content.map(id=>put('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+width+' '+height+'] /Resources << /Font << '+refs+' >> >> /Contents '+id+' 0 R >>')+' 0 R')
 objects[2]='<< /Type /Pages /Kids ['+kids.join(' ')+'] /Count '+kids.length+' >>'
 let file='%PDF-1.7\n%\xE2\xE3\xCF\xD3\n'
 let table='xref\n0 '+objects.length+'\n0000000000 65535 f \n'
 for(let i=1;i<objects.length;i++){
  table+=String(file.length).padStart(10,'0')+' 00000 n \n'
  file+=i+' 0 obj\n'+objects[i]+'\nendobj\n'
 }
 file+=table+'trailer\n<< /Size '+objects.length+' /Root 1 0 R >>\nstartxref\n'+file.length+'\n%%EOF\n'
 return new Blob([Uint8Array.from(file,c=>c.charCodeAt(0))],{type:'application/pdf'})
}

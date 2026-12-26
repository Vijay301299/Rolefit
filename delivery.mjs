import {defaultName,safeName,fonts,finalChecks,paginate} from './resume-layout.mjs'
import {pdfFile,wordFile} from './resume-files.mjs'
import {unzlibSync} from './zip.mjs'

const el=(tag,text='')=>{
 const node=document.createElement(tag)
 node.textContent=text
 return node
}
function download(blob,name){
 const link=el('a')
 link.href=URL.createObjectURL(blob)
 link.download=name
 document.body.append(link)
 link.click()
 link.remove()
 setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
let loaded
function localFonts(){
 if(!loaded)loaded=Promise.all(fonts.map(async(font,i)=>{
  const face=new FontFace('RolefitText',unzlibSync(font.compressed),{weight:i?'700':'400'})
  document.fonts.add(await face.load())
 }))
 return loaded
}
function drawPage(layout,index){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
 svg.setAttribute('viewBox','0 0 '+layout.width+' '+layout.height)
 svg.setAttribute('aria-label','Resume page '+(index+1))
 for(const line of layout.pages[index]){
  const node=document.createElementNS(svg.namespaceURI,'text')
  node.setAttribute('x',line.x)
  node.setAttribute('y',line.baseline)
  node.setAttribute('fill','#'+line.style.color)
  node.setAttribute('font-family','RolefitText, Calibri, sans-serif')
  node.setAttribute('font-size',line.style.size)
  node.setAttribute('font-weight',line.style.bold?'700':'400')
  node.textContent=line.text
  svg.append(node)
 }
 return svg
}

export function setupDelivery($,back,choosingResume,busy){
 const original=$('original'),draft=$('draft'),panel=$('delivery')
 const name=$('exportName'),notice=$('exportMessage'),review=$('approveEdits')
 let source=null,sourceText="",pending=null,raw=null,current=null,page=0,zoom=false,isOriginal=false
 let names=['',''],checked=null,defaultBase=''
 const active=()=>isOriginal?original.value:draft.value
 const base=()=>safeName(name.value)||defaultBase+(isOriginal?'_Original':'')
 // Observe the existing picker and drop controls without changing the upload pipeline.
 // Only a successful resume selection can become the original-file download.
 function remember(file){
  if(file&&!busy())pending=file
 }
 $('file').addEventListener('change',e=>{if(choosingResume())remember(e.target.files[0])},true)
 for(const id of ['zone','cv'])$(id).addEventListener('drop',e=>remember(e.dataTransfer.files[0]),true)
 new MutationObserver(()=>{
  if(busy())return
  if(pending&&$('filename').textContent===pending.name&&!$('error').textContent){
   source=pending
   sourceText=$('cv').value
  }
  pending=null
  if(source&&$('filename').textContent!==source.name){source=null;sourceText=''}
 }).observe($('filename'),{childList:true})
 function close(){
  panel.hidden=true
  $('result').classList.remove('exportMode')
  current=null
  $('paper').replaceChildren()
  $('downloadPreview').textContent=''
  for(const id of ['pageImage','checkChanges','finalChecks'])$(id).replaceChildren()
 }
 function clear(){
  close()
  names=['',''];name.value=defaultBase='';checked=null;raw=null
  isOriginal=review.checked=zoom=false
  $('plainVersion').open=$('reviewEdits').open=false
  for(const id of ['savedAs','exportMessage','checkNotice','originalNote','rawFile'])$(id).textContent=''
 }
 function forget(){source=pending=null;sourceText='';clear()}
 function begin(sourceName){
  clear()
  if(source?.name!==sourceName){source=null;sourceText=''}
  raw=source
  defaultBase=defaultName(original.value)
  names=[defaultBase,defaultBase+'_Original']
 }
 function invalidate(){
  checked=null
  if(!panel.hidden)render()
 }
 function fileLabels(){
  const file=base()
  $('savedAs').textContent=file+'.docx  /  '+file+'.pdf'
  $('rawFile').textContent=raw?'Download unchanged upload · '+raw.name:'Download original text (.txt)'
  $('inputText').hidden=!isOriginal||!raw||sourceText===original.value
 }
 name.oninput=()=>{names[+isOriginal]=name.value;fileLabels()}
 name.onblur=()=>{name.value=base();names[+isOriginal]=name.value;fileLabels()}
 function draw(){
  const count=current.pages.length
  $('pageCount').textContent=current.size+' · '+count+(count===1?' page':' pages')
  $('currentPage').textContent='Page '+(page+1)+' of '+count
  $('prevPage').disabled=page===0
  $('nextPage').disabled=page===count-1
  $('zoomPage').textContent=zoom?'Fit page':'Zoom in'
  $('zoomPage').setAttribute('aria-pressed',String(zoom))
  $('pageImage').classList.toggle('enlarged',zoom)
  $('pageImage').replaceChildren(drawPage(current,page))
  $('pageViewport').scrollTop=$('pageViewport').scrollLeft=0
 }
 $('prevPage').onclick=()=>{if(page>0){page--;draw()}}
 $('nextPage').onclick=()=>{if(page+1<current.pages.length){page++;draw()}}
 $('zoomPage').onclick=()=>{zoom=!zoom;draw()}
 function check(){
  const {checks,edits}=finalChecks(active(),original.value,current,checked===draft.value)
  $('finalChecks').replaceChildren(...checks.map(({title,message,warning})=>{
   const item=el('li')
   item.className=warning?'needsAttention':'passes'
   const flag=el('span',warning?'!':'✓')
   flag.setAttribute('aria-label',warning?'Check':'OK')
   const copy=el('div')
   copy.append(el('strong',title),el('div',message))
   item.append(flag,copy)
   return item
  }))
  const n=checks.filter(c=>c.warning).length
  $('checkNotice').textContent=n?n+(n===1?' item to check.':' items to check.')+' You can still download.':'Checks complete. Verify the facts before sending.'
  $('reviewEdits').hidden=!edits.length
  review.checked=checked===draft.value
  const notes=$('checkChanges')
  notes.replaceChildren()
  for(const edit of edits){
   const part=el('div')
   part.append(el('strong',edit.label))
   if(!edit.spacing){
    part.append(el('p','Before — '+(edit.before.join('\n')||'(blank)')),el('p','After — '+(edit.after.join('\n')||'(blank)')))
   }
   notes.append(part)
  }
 }
 review.onchange=()=>{checked=review.checked?draft.value:null;check()}
 function render(){
  const text=active()
  page=0
  notice.textContent=''
  name.value=names[+isOriginal]
  $('tailoredVersion').setAttribute('aria-pressed',String(!isOriginal))
  $('originalVersion').setAttribute('aria-pressed',String(isOriginal))
  $('originalNote').hidden=$('rawFile').hidden=!isOriginal
  $('originalNote').textContent=raw?
   (sourceText===original.value?'Word and PDF use the print layout.':'You edited the input. This preview, Word and PDF use the text before tailoring.')+' The unchanged upload keeps the original file and layout.':
   'The original text is your input before tailoring. Word and PDF apply the print layout.'
  $('reviewEdits').open=false
  $('downloadPreview').textContent=text
  fileLabels()
  current=paginate(text,$('size').value)
  const fallback=current.missing.size>0
  $('pdf').textContent=fallback?'Print / Save PDF':'Download PDF'
  $('pageHint').textContent=fallback?
   'Some characters need your device fonts. For selectable text, choose Save as PDF in Print, turn off headers and footers and check the page breaks.':
   'The preview shows the PDF layout. Word may wrap lines differently depending on your fonts.'
  draw()
  check()
 }
 function choose(originalVersion){
  isOriginal=originalVersion
  render()
 }
 $('tailoredVersion').onclick=()=>choose(false)
 $('originalVersion').onclick=()=>choose(true)
 function open(mobile=false){
  if(!draft.value.trim())isOriginal=true
  $('tailoredVersion').disabled=!draft.value.trim()
  panel.hidden=false
  $('result').classList.toggle('exportMode',!mobile)
  localFonts().catch(()=>{notice.textContent='Preview fonts could not load. Check the downloaded file.'})
  render()
  $('deliveryTitle').focus({preventScroll:true})
  panel.scrollIntoView({block:'start'})
 }
 $('backToDraft').onclick=()=>{close();isOriginal=false;back()}
 function printPages(){
  $('paper').replaceChildren()
  if($('result').hidden)return
  const layout=current||paginate(draft.value,$('size').value)
  $('printSize').textContent='@page{size:'+layout.size+';margin:0}'
  for(let i=0;i<layout.pages.length;i++)$('paper').append(drawPage(layout,i))
 }
 let title=''
 function print(){
  title=document.title
  document.title=base()
  printPages()
  window.print()
 }
 window.addEventListener('beforeprint',printPages)
 window.addEventListener('afterprint',()=>{
  if(title){document.title=title;title=''}
  $('paper').replaceChildren()
 })
 $('printResume').onclick=print
 function save(format){
  if(!current)return
  try{
   if(format==='pdf'&&current.missing.size){print();return}
   const blob=format==='pdf'?pdfFile(current):wordFile(current)
   download(blob,base()+'.'+format)
   notice.textContent='Download requested for '+base()+'.'+format+'.'
  }catch{notice.textContent='Could not create that file. Try the other format or use Print.'}
 }
 $('word').onclick=()=>save('docx')
 $('pdf').onclick=()=>save('pdf')
 $('inputText').onclick=()=>{
  if(isOriginal)download(new Blob([original.value],{type:'text/plain;charset=utf-8'}),base()+'.txt')
 }
 $('rawFile').onclick=()=>{
  if(!isOriginal)return
  if(!raw)return $('inputText').onclick()
  const ext=raw.name.split('.').pop().toLowerCase()
  download(raw,base()+(ext==='txt'&&sourceText===original.value?'':'_Upload')+'.'+ext)
 }
 async function copy(text,output,field){
  try{
   await navigator.clipboard.writeText(text)
   output.textContent='Copied as plain text.'
  }catch{
   if(field===draft)draft.select()
   else{
    $('plainVersion').open=true
    const range=document.createRange()
    range.selectNodeContents(field)
    const selection=window.getSelection()
    selection.removeAllRanges();selection.addRange(range)
   }
   output.textContent='Text selected. Use Copy on your device.'
  }
 }
 $('copy').onclick=()=>copy(draft.value,$('status'),draft)
 $('copyFinal').onclick=()=>copy(active(),notice,$('downloadPreview'))
 return {open,close,clear,forget,begin,invalidate}
}

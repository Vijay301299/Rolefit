import {settings} from './settings.js'
const $=id=>document.getElementById(id)
const key='rolefit-licence',dayKey='rolefit-daily-v1'
const valid=value=>!!value && settings.licenceKeys.includes(value)
let temp={}
function read(k){try{return localStorage.getItem(k)??temp[k]}catch{return temp[k]}}
function write(k,v){
  try{localStorage.setItem(k,v);return true}
  catch{temp[k]=v;return false}
}
export let isPro=valid(read(key))
const badge='<span class="badge"><svg viewBox="0 0 20 20" aria-hidden="true"><rect x="4" y="8" width="12" height="10" rx="2"/><path d="M6 8V6a4 4 0 0 1 8 0v2"/></svg>Pro</span>'
let active='once',currentMissing=[]
const price=k=>'₹'+settings.prices[k]
export function missingTerms(terms){
  currentMissing=terms
  $('gaps').textContent='Check before adding: '+((isPro?terms:terms.slice(0,5)).join(', ')||'None')
  $('allTerms').hidden=isPro||terms.length<=5
}
const today=()=>new Date().toDateString()
function usage(){
  try{let record=JSON.parse(read(dayKey));return record?.date===today()?record.id:null}catch{return null}
}
function counter(){
  $('usage').textContent=isPro?'Pro · Unlimited job descriptions':(usage()?1:0)+' of 1 job descriptions used today'
}
function sync(){
  for(let b of document.querySelectorAll('[data-pro]')){
    b.querySelector('.badge')?.remove()
    if(!isPro)b.insertAdjacentHTML('beforeend',badge)
  }
  $('plan').textContent=isPro?'Pro active':'Unlock Pro'
  $('removeKey').hidden=!isPro
  if(!isPro)for(let id of ['vault','tracker','suggestion','rewrite'])$(id).close()
  missingTerms(currentMissing);counter()
  document.dispatchEvent(new Event('planchange'))
}
function offer(message='',kind='once'){
  active=kind
  $('offer').textContent=isPro?'Pro active':'Unlock for '+price(kind)+(kind==='monthly'?' per month':'')
  $('why').textContent=isPro?'This browser has a valid licence. Removing it keeps your saved data.':message||'Get unlimited comparisons, all missing keywords and Word export.'
  $('response').textContent='';$('licence').value=''
  $('redeem').hidden=isPro
  $('pay').hidden=isPro
  $('pay').setAttribute('aria-disabled',String(!settings.billing))
  $('pay').textContent=settings.billing?'Continue to payment':'Payment unavailable'
  $('paymentNote').textContent=isPro?'':(settings.billing?'GST included. Enter your licence after purchase.':'Payments are off. You can still activate an existing licence.')
  if(settings.billing){
    let url=new URL(settings.paymentLink)
    url.searchParams.set('plan',active)
    $('pay').href=url.href
  }
  if(!$('unlock').open)$('unlock').showModal()
}
export function consume(job,sample=false){
  counter()
  if(isPro||!job.trim()||sample)return true
  const normalized=job.trim().toLowerCase().replace(/\s+/g,' ')
  // Keep only a short comparison identifier, never the job description.
  let h=2166136261
  for(let c of normalized)h=Math.imul(h^c.charCodeAt(0),16777619)
  let id=normalized.length+'-'+h
  if(usage()&&usage()!==id){
    offer('Today’s free comparison is used. Recheck the same job, create a general resume or return tomorrow for another job.')
    return false
  }
  if(!write(dayKey,JSON.stringify({date:today(),id})))$('error').textContent='Storage unavailable. Usage is only counted in this tab.'
  counter();return true
}
export function initAccess(){
  for(let b of document.querySelectorAll('[data-price]'))b.textContent=price(b.dataset.price)
  $('billing').textContent=settings.billing?'Choose a plan to continue.':'Billing is off. No payments are being collected.'
  for(let b of document.querySelectorAll('[data-buy]'))b.onclick=()=>offer('',b.dataset.buy)
  $('plan').onclick=()=>offer()
  $('redeem').onsubmit=e=>{
    e.preventDefault()
    const value=$('licence').value.trim()
    if(!valid(value)){$('response').textContent='This key is not on the valid licence list.';return}
    if(!write(key,value)){$('response').textContent='Allow browser storage to activate a licence.';return}
    isPro=true;sync();$('unlock').close()
  }
  $('removeKey').onclick=()=>{
    try{localStorage.removeItem(key)}catch{return}
    isPro=false;sync();$('unlock').close()
  }
  document.addEventListener('click',e=>{
    if(!isPro&&e.target.closest('[data-pro]')){e.preventDefault();e.stopImmediatePropagation();offer()}
  },true)
  window.addEventListener('storage',e=>{
    if(!e.key||e.key===key){isPro=valid(read(key));sync()}
    counter()
  })
  setInterval(counter,30000)
  const contact=$('contact')
  contact.href=settings.contactEmail?'mailto:'+settings.contactEmail:settings.whatsapp?'https://wa.me/'+settings.whatsapp:'https://github.com/Vijay301299/Rolefit/issues/new'
  contact.textContent=settings.contactEmail|| (settings.whatsapp?'WhatsApp Vijay':'Contact via GitHub (public)')
  sync()
}

import {tabTitle,logEntry,elapsedText,catUrl,fresh,remaining,toggle,display} from './timer.js'
const $=id=>document.getElementById(id)
const prompts=['Stand up and stretch your arms.','Look away from the screen for 20 seconds.','Take a short walk and refill your water.','Relax your shoulders and take three slow breaths.']
const key='pawbreak-v1'
let saveFailed=false
let data={session:fresh(),cats:[]}
try{data=JSON.parse(localStorage.getItem(key))||data}catch{}
let s=data.session
function save(){
  data.session=s
  try{localStorage.setItem(key,JSON.stringify(data));saveFailed=false}
  catch{saveFailed=true;$('message').textContent='Unable to save changes in this browser.'}
  updateNotice()
}
function eventText(event,start){
  const date=new Date(event.at)
  const time=date.toLocaleTimeString([], {hourCycle:'h23',hour:'2-digit',minute:'2-digit',second:'2-digit'})
  const day=date.toDateString()===new Date(start).toDateString()?'':date.toLocaleDateString()+' '
  return event.action+' at '+day+time
}
const expandedSessions=new Set()
function renderLog(){
  if($('history').hidden)return
  const active=logEntry(s,Date.now())
  const rows=data.history||[]
  const entries=active?[active,...rows]:rows
  $('noSessions').hidden=entries.length>0
  $('sessions').hidden=!entries.length
  $('entries').replaceChildren(...entries.flatMap(entry=>{
    const row=document.createElement('tr')
    const date=new Date(entry.start)
    const start=row.insertCell()
    start.textContent=date.toLocaleTimeString([], {hour12:false})
    const day=document.createElement('small')
    day.textContent=date.toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'})
    start.append(day)
    row.insertCell().textContent=elapsedText(entry.elapsed)
    const status=row.insertCell()
    status.textContent=entry.status
    if(entry.demo){
      const demo=document.createElement('small')
      demo.textContent='Demo'
      status.append(demo)
    }
    if(!entry.events?.length)return [row]
    const detail=document.createElement('tr')
    detail.className='pauseHistory'
    detail.id='pauses-'+entry.start
    row.className='expandable'
    const button=document.createElement('button')
    button.type='button'
    button.className='pauseToggle'
    button.setAttribute('aria-controls',detail.id)
    button.setAttribute('aria-label','Pause history for '+date.toLocaleString())
    const count=entry.events.filter(e=>e.action==='Paused').length
    button.textContent=count===1?'1 pause':count+' pauses'
    status.append(button)
    function setOpen(open){
      detail.hidden=!open
      button.setAttribute('aria-expanded',String(open))
      if(open)expandedSessions.add(entry.start)
      else expandedSessions.delete(entry.start)
    }
    setOpen(expandedSessions.has(entry.start))
    row.onclick=()=>setOpen(detail.hidden)
    const cell=detail.insertCell()
    cell.colSpan=3
    for(const event of entry.events){
      const item=document.createElement('span')
      item.textContent=eventText(event,entry.start)
      cell.append(item)
    }
    return [row,detail]
  }))
}
function selectTab(tab){
  for(const [id,panel] of Object.entries({focus:'timer',gallery:'shelf',log:'history'})){
    $(panel).hidden=id!==tab
    $(id).setAttribute('aria-pressed',String(id===tab))
  }
  renderLog()
  clock()
}
for(const id of ['focus','gallery','log'])$(id).onclick=()=>selectTab(id)
function picture(img,id){
  img.onerror=()=>{img.onerror=null;img.src='cat.svg';img.className=''}
  img.className=id?'photo':''
  img.src=id?'https://cataas.com/cat/'+encodeURIComponent(id)+'?width=480':'cat.svg'
}
const viewer=$('viewer')
$('dismiss').onclick=()=>viewer.close()
viewer.onclick=event=>{
  if(event.target===viewer)viewer.close()
}
function confirmLeave(event){
  if(!data.cats.length)return
  event.preventDefault()
  event.returnValue=true
}
function updateNotice(){
  $('saveNotice').hidden=!data.cats.length
  if(!data.cats.length)return
  window.addEventListener('beforeunload',confirmLeave)
  $('saveReason').textContent=saveFailed
    ? 'This browser could not save your changes. Closing this tab will lose any unsaved cats.'
    : 'Your cats are stored only in this browser. If you browse privately or clear site data on exit, closing the browser can remove all saved cats.'
}
function collection(){
  updateNotice()
  $('gallery').textContent='My cats · '+data.cats.length
  $('empty').hidden=!!data.cats.length
  $('cards').replaceChildren(...data.cats.map(c=>{
    const f=document.createElement('figure'),img=new Image(),label=document.createElement('figcaption')
    img.loading='lazy'
    img.alt='Cat collected after a break'
    picture(img,c.id)
    label.textContent=(c.duration===10?'Demo':c.duration/60+' min')+' · '+new Date(c.date).toLocaleDateString()
    const frame=document.createElement('button'),caption=document.createElement('span')
    frame.className='snapshot'
    caption.textContent=c.words||''
    frame.append(img,caption)
    if(c.tag)label.textContent+=' · #'+c.tag
    frame.setAttribute('aria-haspopup','dialog')
    frame.setAttribute('aria-label','Enlarge cat photo · '+label.textContent)
    frame.onclick=()=>{
      $('expanded').src=img.currentSrc||img.src
      $('details').textContent=label.textContent
      $('fullCaption').textContent=caption.textContent
      $('downloadError').hidden=true
      $('original').href=$('expanded').src
      viewer.showModal()
    }
    f.append(frame,label)
    return f
  }))
  const today=data.cats.filter(c=>c.duration!==10&&new Date(c.date).toDateString()===new Date().toDateString())
  $('minutes').textContent=today.reduce((sum,c)=>sum+c.duration/60,0)+' min focused'
  $('breaks').textContent=today.length+' breaks'
}
async function loadCat(session){
  try{
    const request=tag=>fetch(catUrl(tag),{cache:'no-store',signal:AbortSignal.timeout(7000)})
    let res=await request(session.tag)
    if(session.tag && [400,404].includes(res.status)){
      if(session.token!==s.token)return
      $('message').textContent='No match for this tag. Picking a random cat instead.'
      s.tag=''
      res=await request('')
    }
    if(!res.ok) throw Error()
    const cat=await res.json(),id=cat.id||cat._id
    if(!id||typeof id!=='string') throw Error()
    if(session.token!==s.token)return
    s.id=id
    save()
    if(s.phase==='break')picture($('reward'),id)
  }catch{
    if(session.token===s.token)$('message').textContent='Cataas is unavailable. Ginger will join you for this break.'
  }
}
let audio
function unlockSound(){
  try{audio??=new AudioContext();audio.resume().catch(()=>{})}catch{}
}
function playSound(){
  if(audio?.state==='running'){
    const tone=audio.createOscillator(),gain=audio.createGain()
    tone.frequency.value=740
    gain.gain.value=.12
    gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.7)
    tone.connect(gain).connect(audio.destination)
    tone.start();tone.stop(audio.currentTime+.72)
  }
}
let alertWorker
function prepareWorker(){
  if(location.protocol==='file:' || !navigator.serviceWorker)return
  alertWorker??=navigator.serviceWorker.register('./sw.js')
    .then(()=>navigator.serviceWorker.ready).catch(()=>null)
}
function alertError(){
  $('alertInfo').textContent='Could not display the alert. Check site permissions and system notifications, then try again.'
}
async function sendAlert(test=false){
  if(window.Notification?.permission!=='granted')return
  const title=test?'PawBreak · Test alert':'PawBreak · Time for a break!'
  const options={body:test?'Your desktop alerts are working.':s.prompt,tag:test?'pawbreak-test':'pawbreak',data:{url:location.href}}
  if(test)$('alertInfo').textContent='If no banner appears, check system notifications for your browser and Focus mode.'
  prepareWorker()
  if(alertWorker){
    try{
      const worker=await Promise.race([alertWorker,new Promise(resolve=>setTimeout(()=>resolve(null),1200))])
      if(worker){
        await worker.showNotification(title,options)
        return
      }
    }catch{/* Fall back to a page notification. */}
  }
  try{
    const n=new Notification(title,options)
    n.onerror=alertError
    n.onclick=()=>{window.focus();selectTab('focus');n.close()}
  }catch{alertError()}
}
function notify(){
  void sendAlert()
  playSound()
}
function alerts(){
  const p=window.Notification?.permission
  $('alerts').textContent=({granted:'Test alert',denied:'Alerts blocked',default:'Enable alerts'})[p]||'Alerts unavailable'
  $('alerts').disabled=!p||p==='denied'
  if(p==='granted')prepareWorker()
}
$('alerts').onclick=async()=>{
  try{
    if(Notification.permission==='default')await Notification.requestPermission()
    await sendAlert(true)
  }catch{alertError()}finally{alerts()}
}
function render(){
  const done=s.phase==='break'
  $('choices').hidden=done
  for(const b of $('choices').children){
    b.disabled=s.phase!=='ready'
    b.setAttribute('aria-pressed',String(+b.dataset.time===s.duration))
  }
  $('status').textContent={ready:'Ready to focus',running:'Focus time',paused:'Paused',break:'Time for a break!'}[s.phase]
  if(s.events?.length&&!done)$('status').textContent=eventText(s.events.at(-1),s.token)
  $('start').textContent={ready:'▶　Start focus',running:'Ⅱ　Pause',paused:'▶　Resume',break:'Break done · Collect cat'}[s.phase]
  $('hint').textContent=done?s.prompt:s.phase==='ready'?'Finish a focus session and take a break to collect a cat.':'Keep this tab open. You can switch to another tab.'
  $('mascot').hidden=done
  $('clock').hidden=done
  $('preview').hidden=!done
  $('caption').textContent=s.words||''
  $('custom').hidden=s.phase!=='ready'
  if(done)picture($('reward'),s.id)
  clock()
}
// Keep the countdown in Safari's title before its tab is backgrounded.
const safariTitle=/Version\/.*Safari\//.test(navigator.userAgent)
function clock(){
  const t=display(remaining(s,Date.now()))
  $('clock').textContent=t
  const title=tabTitle(s.phase,t,safariTitle || document.hidden || !document.hasFocus() || $('timer').hidden)
  const visibleTitle=safariTitle && ['running','paused'].includes(s.phase)
    ? t+(s.phase==='paused'?' — Paused':' — Focusing') : title
  if(document.title!==visibleTitle)document.title=visibleTitle
}
function tick(){
  if(s.phase!=='running')return
  if(remaining(s,Date.now())>0){
    if(!$('history').hidden){
      const cell=$('entries').rows[0]?.cells[1]
      if(cell)cell.textContent=elapsedText(logEntry(s,Date.now()).elapsed)
    }
    return clock()
  }
  s={...s,phase:'break',left:0,prompt:prompts[Math.floor(Math.random()*prompts.length)]}
  save();selectTab('focus');render();notify()
}
function reset(duration){
  const entry=logEntry(s,Date.now(),true)
  if(entry)(data.history??=[]).unshift(entry)
  s=fresh(duration)
  $('message').textContent=''
  save();render()
}
for(const b of $('choices').children)b.onclick=()=>reset(+b.dataset.time)
$('reset').onclick=()=>reset(s.duration)
$('start').onclick=()=>{
  unlockSound()
  if(s.phase==='break'){
    data.cats.unshift({duration:s.duration,date:Date.now(),id:s.id,tag:s.id?s.tag:'',words:s.words})
    reset(s.duration);collection();selectTab('gallery');return
  }
  if(s.phase==='running'&&!remaining(s,Date.now()))return tick()
  const first=s.phase==='ready'
  s=toggle(s,Date.now())
  if(first){
    s.token=Date.now()
    s.tag=$('tag').value.trim()
    s.words=$('words').value.trim()
    loadCat(s)
  }
  save();render()
}
window.addEventListener('storage',e=>{
  if(e.key===key&&e.newValue){data=JSON.parse(e.newValue);s=data.session;collection();render();renderLog()}
})
for(const event of ['blur','focus','pageshow']){
  window.addEventListener(event,()=>{tick();clock()})
}
document.addEventListener('visibilitychange',()=>{tick();clock();alerts();collection()})
alerts();collection();render();tick()
if(s.token&&!s.id)loadCat(s)
setInterval(tick,250)

$('download').onclick=async()=>{
  const button=$('download')
  const displayed=$('expanded').src
  const source=displayed.replace(/\?width=480$/,'')
  button.disabled=true
  $('downloadError').hidden=true
  try{
    const response=await fetch(source,{signal:AbortSignal.timeout(15000)})
    if(!response.ok)throw Error('Photo unavailable')
    const blob=await response.blob()
    const extension={'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/gif':'gif','image/avif':'avif','image/svg+xml':'svg'}[blob.type.split(';')[0]]
    if(!extension||!blob.size)throw Error('Invalid photo')
    const link=document.createElement('a')
    link.href=URL.createObjectURL(blob)
    link.download='PawBreak-'+Date.now()+'.'+extension
    document.body.append(link)
    link.click()
    link.remove()
    setTimeout(()=>URL.revokeObjectURL(link.href),60000)
  }catch{
    if($('expanded').src===displayed)$('downloadError').hidden=false
  }finally{
    button.disabled=false
  }
}

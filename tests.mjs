import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,remaining,toggle,display} from './public/timer.js'
test('background delay and reload',()=>{
 const s=JSON.parse(JSON.stringify(toggle(fresh(10),100)))
 assert.equal(remaining(s,7100),3000)
 assert.equal(remaining(s,85000),0)
})
test('pause and resume',()=>{
 const paused=toggle(toggle(fresh(10),0),3200)
 assert.equal(remaining(paused,50000),6800)
 assert.equal(remaining(toggle(paused,50000),51000),5800)
})
test('countdown rounds up',()=>{
 assert.equal(display(1),'00:01')
 assert.equal(display(3600000),'60:00')
})
import {catUrl} from './public/timer.js'
test('optional tag and safe custom path',()=>{
 assert.equal(catUrl(),'https://cataas.com/cat?json=true')
 assert.equal(catUrl('cute'),'https://cataas.com/cat/cute?json=true')
 assert.equal(catUrl('a b/#'),'https://cataas.com/cat/a%20b%2F%23?json=true')
})
import {logEntry,elapsedText} from './public/timer.js'
test('focus log excludes pauses and keeps original activation time after reload',()=>{
 const start={...toggle(fresh(),1000),token:1000}
 const pause=toggle(start,66000)
 assert.equal(logEntry(pause,99000).status,'Paused')
 const resumed=toggle(JSON.parse(JSON.stringify(pause)),120000)
 const result=logEntry(resumed,124000,true)
 assert.deepEqual(result,{start:1000,elapsed:69000,demo:false,status:'Reset',events:[{action:'Paused',at:66000},{action:'Resumed',at:120000}]})
 assert.equal(elapsedText(result.elapsed),'1m 09s')
})
test('idle selections produce no entry and overdue demo stops at ten seconds',()=>{
 assert.equal(logEntry(fresh(),100),null)
 const demo={...toggle(fresh(10),1000),token:1000}
 assert.deepEqual(logEntry(demo,25000,true),{start:1000,elapsed:10000,demo:true,status:'Completed'})
})
import {tabTitle} from './public/timer.js'
test('countdown and pause titles only appear in hidden tabs',()=>{
 for(const phase of ['ready','running','paused'])assert.equal(tabTitle(phase,'24:59',false),'PawBreak')
 assert.equal(tabTitle('running','24:59',true),'🟢 24:59 — Focusing')
 assert.equal(tabTitle('paused','12:35',true),'⏸️ 12:35 — Paused')
 assert.equal(tabTitle('ready','25:00',true),'PawBreak')
 for(const hidden of [true,false])assert.equal(tabTitle('break','00:00',hidden),'🔔 Time for a break!')
})

import vm from 'node:vm'
import fs from 'node:fs'
for(const mode of ['Safari','Brave','Brave file','worker error']){
 test(mode+' title and single expiry alert',async()=>{
  let now=1000
  const events={},nodes={},calls=[],on=(k,f)=>events[k]=f
  const document={hidden:false,hasFocus:()=>true,addEventListener:on,getElementById:id=>nodes[id]??={hidden:id==='history',children:[],value:'',setAttribute(){},replaceChildren(){}}}
  class Notification{static permission='granted';constructor(title){calls.push(['page',title])}}
  const worker={showNotification(title){if(mode==='worker error')throw Error();calls.push(['worker',title])}}
  const navigator={userAgent:mode==='Safari'?'Version/18 Safari/605':'Chrome/140 Safari/537',serviceWorker:{register:async()=>{},ready:Promise.resolve(worker)}}
  const code=fs.readFileSync('public/timer.js','utf8').replaceAll('export ','')+fs.readFileSync('public/app.js','utf8').split('\n').slice(1).join('\n')
  vm.runInNewContext(code,{window:{Notification,addEventListener:on},Notification,navigator,location:{protocol:mode==='Brave file'?'file:':'https:'},document,Date:class extends Date{static now(){return now}},setInterval:f=>events.tick=f,setTimeout:()=>{}})
  nodes.start.onclick()
  assert.equal(document.title,mode==='Safari'?'25:00 — Focusing':'PawBreak')
  document.hidden=true
  now+=3000
  events.visibilitychange()
  assert.match(document.title,/24:57/)
  document.hidden=false
  now+=1500000
  events.tick();events.tick()
  await new Promise(resolve=>setImmediate(resolve))
  assert.deepEqual(calls,[[['Brave file','worker error'].includes(mode)?'page':'worker','PawBreak · Time for a break!']])
 })
}

test('close confirmation and reminder appear only after collecting a cat',()=>{
  const events={},nodes={},on=(k,f)=>events[k]=f
  const element=()=>({children:[],value:'',setAttribute(){},replaceChildren(){},append(){}})
  const document={hidden:false,hasFocus:()=>true,addEventListener:on,getElementById:id=>nodes[id]??=element(),createElement:element}
  const code=fs.readFileSync('PawBreak.html','utf8').split('<script type="module">')[1].split('</script>')[0]
  vm.runInNewContext(code,{window:{addEventListener:on},document,navigator:{userAgent:''},Image:class{},setInterval(){}})
  assert.equal(events.beforeunload,undefined)
  assert.equal(nodes.saveNotice.hidden,true)
  events.storage({key:'pawbreak-v1',newValue:JSON.stringify({session:fresh(),cats:[{duration:10,date:1000}]})})
  assert.equal(nodes.saveNotice.hidden,false)
  assert.match(nodes.saveReason.textContent,/all saved cats/)
  const e={preventDefault(){this.cancelled=true}}
  events.beforeunload(e)
  assert.equal(e.cancelled,true)
  assert.equal(e.returnValue,true)
  nodes.reset.onclick()
  assert.match(nodes.saveReason.textContent,/unsaved cats/)
})
test('repeated pauses survive reload, completion and reset without invented resumes',()=>{
 let session={...toggle(fresh(10),1000),token:1000}
 for(const time of [2000,5000,6000]) session=toggle(session,time)
 session=JSON.parse(JSON.stringify(session))
 const stopped=logEntry(session,9000,true)
 assert.equal(stopped.events.length,3)
 assert.equal(stopped.events.at(-1).action,'Paused')
 assert.equal(stopped.elapsed,2000)
 const done=logEntry(toggle(session,10000),18000)
 assert.equal(done.status,'Completed')
 assert.deepEqual(done.events.map(e=>e.at),[2000,5000,6000,10000])
 assert.equal(done.elapsed,10000)
 assert.equal(stopped.events.length,3)
})

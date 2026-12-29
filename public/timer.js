export function fresh(duration=1500){
  return {duration,left:duration*1000,phase:'ready',end:0}
}
export function remaining(s,now){
  return s.phase==='running'?Math.max(0,s.end-now):s.left
}
export function toggle(s,now){
  if(s.phase==='running'||s.phase==='paused'){
    const action=s.phase==='running'?'Paused':'Resumed'
    s={...s,events:[...(s.events||[]),{action,at:now}]}
  }
  if(s.phase==='running') return {...s,phase:'paused',left:remaining(s,now)}
  return {...s,phase:'running',end:now+s.left}
}
export function display(ms){
  const n=Math.ceil(ms/1000)
  return [Math.floor(n/60),n%60].map(x=>String(x).padStart(2,'0')).join(':')
}

export function catUrl(tag=''){
  const path=tag && !/^\.{1,2}$/.test(tag)?'/'+encodeURIComponent(tag):''
  return 'https://cataas.com/cat'+path+'?json=true'
}

export function logEntry(session,now,stopped=false){
  if(session.phase==='ready'||!session.token)return null
  const left=remaining(session,now)
  return {
    start:session.token,
    ...(session.events?.length?{events:session.events}:{}),
    elapsed:Math.max(0,session.duration*1000-left),
    demo:session.duration===10,
    status:left===0?'Completed':stopped?'Reset':session.phase==='paused'?'Paused':'Running'
  }
}
export function elapsedText(ms){
  const seconds=Math.floor(ms/1000)
  return Math.floor(seconds/60)+'m '+String(seconds%60).padStart(2,'0')+'s'
}

export function tabTitle(phase,time,hidden){
  if(phase==='break')return '🔔 Time for a break!'
  if(!hidden||phase==='ready')return 'PawBreak'
  return phase==='paused'?'⏸️ '+time+' — Paused':'🟢 '+time+' — Focusing'
}

self.addEventListener('notificationclick',event=>{
  event.notification.close()
  event.waitUntil((async()=>{
    const tabs=await self.clients.matchAll({type:'window',includeUncontrolled:true})
    const url=event.notification.data?.url
    const tab=tabs.find(t=>t.url===url)
    if(tab) return tab.focus()
    return self.clients.openWindow('./')
  })())
})

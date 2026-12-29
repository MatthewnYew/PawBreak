import {readFileSync,writeFileSync} from 'node:fs'
const read=name=>readFileSync('public/'+name,'utf8')
const js=read('timer.js').replaceAll('export ','')+read('app.js').split('\n').slice(1).join('\n')
const html=read('index.html')
 .replace('<link rel="stylesheet" href="style.css">','<style>'+read('style.css')+'</style>')
 .replace('<script type="module" src="app.js"></script>','<script type="module">'+js+'</script>')
 .replaceAll('cat.svg','data:image/svg+xml;base64,'+Buffer.from(read('cat.svg')).toString('base64'))
writeFileSync('PawBreak.html',html)

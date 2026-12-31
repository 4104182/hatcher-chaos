import {build} from 'esbuild'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
const read = file=>readFile(file,'utf8')
const uri=async (file,type)=>'data:'+type+';base64,'+(await readFile(file)).toString('base64')
const result=await build({entryPoints:['web/app.js'],bundle:true,format:'iife',minify:true,write:false,
  define:{BLOOD_MODULE:JSON.stringify((await readFile('web/engine.wasm')).toString('base64'))}})
const font=async (name,file)=>'@font-face{font-family:'+name+';font-weight:'+(name==='Plex'?'500':'200 800')+';font-display:swap;src:url('+await uri('node_modules/'+file+'.woff2','font/woff2')+') format("woff2")}'
let styles=await font('Space','@fontsource-variable/space-grotesk/files/space-grotesk-latin-wght-normal')
styles+=await font('Manrope','@fontsource-variable/manrope/files/manrope-latin-wght-normal')
styles+=await font('Plex','@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal')
styles+=await read('web/style.css')
const logo=await uri('web/hatcher.png','image/png')
const licenses=await Promise.all(['lucide','@fontsource-variable/manrope','@fontsource-variable/space-grotesk','@fontsource/ibm-plex-mono'].map(async name=>name+'\n'+await read('node_modules/'+name+'/LICENSE')))
licenses.push('Blood\n'+await read('notices/Blood.txt'))
const license=await read('LICENSE')
const notices=licenses.join('\n\n').replace(/[ \t]+$/gm,'')
const html=(await read('web/index.html')).replaceAll('hatcher.png',()=>logo).replace('/* style */',()=>styles)
  .replace('/* bundle */',()=>result.outputFiles[0].text.replaceAll('</script','<\\/script'))
  .replace('<!-- notices -->',()=>'<!-- '+[license,notices].join('\n\n').replaceAll('--','- -')+' -->')
await mkdir('dist',{recursive:true})
await writeFile('dist/Hatcher-Chaos.html',html)
await writeFile('THIRD-PARTY-NOTICES.txt',notices)
console.log('Offline HTML ready, '+Math.round(html.length/1024)+' KiB')

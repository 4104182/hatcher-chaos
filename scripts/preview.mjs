import {chromium} from 'playwright'
import {mkdir} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'

await mkdir('artifacts/frames',{recursive:true})
await mkdir('docs',{recursive:true})
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',headless:true})
try {
  const page=await browser.newPage({viewport:{width:1280,height:720},offline:true})
  // Advance the animation clock in fixed increments, leaving the engine,
  // playback multiplier, controls, counters and comparison unchanged.
  await page.addInitScript(()=>{
    let callbacks=[],ms=0
    window.requestAnimationFrame=fn=>callbacks.push(fn)
    window.nextFrame=delta=>{
      ms+=delta
      const pending=callbacks
      callbacks=[]
      for(const fn of pending)fn(ms)
    }
  })
  await page.goto(pathToFileURL(resolve('dist/Hatcher-Chaos.html')).href)
  await page.evaluate(()=>document.fonts.ready)
  await page.evaluate(()=>{
    for(let i=0;i<35;i++)window.nextFrame(250)
    const speed=document.querySelector('#speed')
    speed.value='2'
    speed.dispatchEvent(new Event('change'))
  })
  for(let i=0;i<94;i++){
    if(i===12)await page.evaluate(()=>document.querySelector('#inject').click())
    if(i===93)await page.evaluate(()=>document.querySelector('#compare').click())
    await page.evaluate(()=>window.nextFrame(80))
    await page.screenshot({path:'artifacts/frames/'+String(i).padStart(3,'0')+'.png',animations:'disabled'})
    if(i===59)await page.screenshot({path:'docs/preview.png'})
  }
  assert.match(await page.locator('#body').textContent(),/fewer duplicate actions/)
  console.log(await page.locator('#body').innerText())
}finally{await browser.close()}
execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-y','-framerate','25/2','-i','artifacts/frames/%03d.png','-frames:v','94',
 '-filter_complex','scale=960:-2:flags=lanczos,split[a][b];[a]palettegen=stats_mode=full[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle',
 '-loop','0','-final_delay','320','docs/chaos.gif'],{stdio:'inherit',timeout:120000})

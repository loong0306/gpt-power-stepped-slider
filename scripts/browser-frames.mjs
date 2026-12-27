// Offline film strip: the same picker, atlas, effects and page-owned test menu.
// Only the animation clock is stepped, so screenshots never skip particles.
import {existsSync} from 'node:fs'
import {mkdtemp, mkdir, readFile} from 'node:fs/promises'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'

const root = fileURLToPath(new URL('../',import.meta.url))
const localBrowsers = join(root,'.build/extension-browsers')
if (existsSync(localBrowsers)) process.env.PLAYWRIGHT_BROWSERS_PATH ??= localBrowsers
const {chromium} = await import('playwright-core')
const release = join(root,'dist/龙娘-浏览器插件')
const source = file => readFile(join(release,file),'utf8')
const slider=process.argv.includes('--slider')
const count=slider?1:6
const frames=slider?240:180
const manifest=JSON.parse(await source('manifest.json'))
const scripts=await Promise.all(manifest.content_scripts[0].js.map(source))
await mkdir(join(root,'.build'),{recursive:true})
const dir = await mkdtemp(join(root,'.build/frames-'))
const fixture = await readFile(join(root,'tests/browser/fixture.html'),'utf8')
const css = (await source('levels.css')) + (await source('picker.css')).replace('chrome-extension://__MSG_@@extension_id__/','/')
const renderer = `(() => {
  let now=0, serial=0
  const performance = {now:()=>now}
  const callbacks = new Map()
  function requestAnimationFrame(callback) {
    callbacks.set(++serial,callback)
    return serial
  }
  function cancelAnimationFrame(id) { callbacks.delete(id) }
  window.nextFrame = ms => {
    now=ms
    const list = [...callbacks.values()]
    callbacks.clear()
    list.forEach(fn=>fn(now))
    return callbacks.size
  }
  ${scripts.join(';\n')}
})()`
const browser = await chromium.launch({channel:'chromium',headless:true,chromiumSandbox:true})
try {
  const page = await browser.newPage({
    viewport:slider?{width:324,height:392}:{width:932,height:764},
    deviceScaleFactor:slider?2.5:1.5,offline:true
  })
  const errors=[]
  page.on('pageerror', e=>{errors.push(e); console.error(e)})
  await page.route('**/*',route=>{
    const {pathname} = new URL(route.request().url())
    if (pathname==='/') return route.fulfill({contentType:'text/html; charset=utf-8', body:fixture})
    if (pathname==='/dragons.png') return route.fulfill({path:join(release,'dragons.png')})
    return route.abort()
  })
  await page.goto('https://gallery.invalid/?'+(slider?'slider':'gallery'))
  await page.addStyleTag({content:css})
  await page.addScriptTag({content:renderer})
  await page.locator('canvas[data-longniang-rail]').nth(count-1).waitFor({timeout:3000})
  await page.evaluate(async()=>{
    const img=new Image()
    img.src='/dragons.png'
    await Promise.all([img.decode(),document.fonts.ready])
    await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())))
  })
  console.log('Frames:',dir)
  const ticks = await page.locator('[data-selected]').evaluateAll(list=>list.map(el=>{
    const r=el.getBoundingClientRect()
    return {x:r.x+r.width/2,y:r.y+r.height/2}
  }))
  for (let i=0;i<frames;i++) {
    if (slider && i>=24 && i<=192) {
      const step=Math.min(4,Math.floor((i-24)/36))
      const u=Math.min(1,(i-24-step*36)/21)
      const a=ticks[step], b=ticks[step+1]
      await page.mouse.move(a.x+(b.x-a.x)*(.5-.5*Math.cos(Math.PI*u)),a.y)
      if (i===24) await page.mouse.down()
      if (i===192) await page.mouse.up()
    }
    const active=await page.evaluate(ms=>window.nextFrame(ms),(i+1)*1000/30)
    if (active!==count || errors.length) throw errors[0] || Error('Expected '+count+' active effects, got '+active)
    await page.screenshot({path:join(dir,'frame_'+String(i).padStart(4,'0')+'.png')})
    if ((i+1)%30===0) console.log(i+1,'/',frames)
  }
} finally {
  await browser.close()
}

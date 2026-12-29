import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {existsSync} from 'node:fs'
import {readFile, mkdtemp, rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {levels} from '../assets/levels.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const dist = join(root,'dist')
const localBrowsers = join(root,'.build/extension-browsers')
if (existsSync(localBrowsers)) process.env.PLAYWRIGHT_BROWSERS_PATH ??= localBrowsers
const {chromium} = await import('playwright-core')
const fixture = await readFile(new URL('./browser/fixture.html', import.meta.url),'utf8')
const extension = await mkdtemp(join(tmpdir(),'longniang-extension-'))
let context
try {
  execFileSync('unzip',['-q',join(dist,'龙娘-浏览器插件.zip'),'-d',extension])
  const manifest = JSON.parse(await readFile(join(extension,'manifest.json'),'utf8'))
  assert.equal(manifest.manifest_version,3)
  assert.deepEqual(manifest.content_scripts.map(s=>s.matches),[['https://chatgpt.com/*']])
  assert.equal(manifest.permissions,undefined)
  assert.equal(manifest.host_permissions,undefined)
  assert.equal(manifest.background,undefined)
  context = await chromium.launchPersistentContext('', {
    channel:'chromium', headless:true, chromiumSandbox:true,
    args:['--disable-extensions-except='+extension,'--load-extension='+extension],
    viewport:{width:932,height:754}, serviceWorkers:'block'
  })
  // Never contact the site. The extension is loaded by Chrome, without adding
  // any script or stylesheet to the page from the test harness.
  const errors = []
  await context.route('**/*', route => {
    if (route.request().resourceType() === 'document') return route.fulfill({
      contentType:'text/html; charset=utf-8', body:fixture,
      headers:{'Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; script-src 'nonce-local-test'; img-src 'self' data:; connect-src 'none'"}
    })
    if (route.request().url().startsWith('chrome-extension:')) return route.continue()
    return route.abort()
  })
  await context.setOffline(true)
  const page = context.pages()[0]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if (m.type()==='error') console.log(m.text().slice(0,220))})
  page.setDefaultTimeout(3500)
  const sections = page.locator('section')
  const five = sections.nth(0)
  const six = sections.nth(1)
  const button = s => s.locator('button')
  const frame = () => page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
  const layers = section=>section.locator('canvas[data-longniang-fx]')
  const gauge = section=>section.locator('canvas[data-longniang-rail]')
  const signatures = section=>section.locator('canvas[data-longniang-fx],canvas[data-longniang-rail]').evaluateAll(items=>items.map(canvas=>{
    const pixels = canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data
    let sum=0
    for (let i=0;i<pixels.length;i+=4) sum+=pixels[i]+pixels[i+1]+pixels[i+2]+pixels[i+3]
    return sum
  }))
  const state = s => s.evaluate(section => {
    const el = selector=>section.querySelector(selector)
    const art = getComputedStyle(el('.grid'),'::before')
    return {
      title:getComputedStyle(el('[data-power-disabled]'),'::before').content,
      effort:el('[data-power-disabled]').textContent,
      key:el('[data-model-picker-view]').dataset.longniang,
      size:[art.width,art.height], position:art.backgroundPosition, image:art.backgroundImage,
      button:getComputedStyle(el('[data-tooltip-overflow-target] > span > span > span'),'::after').content,
      y:el('[data-reasoning-slider]').getBoundingClientRect().top,
      h:el('[role=menu]').offsetHeight,
      committed:el('button').dataset.selectedReasoningEffort,
      commits:Number(section.dataset.commits)
    }
  })
  const standard = ['龙崽（Low）','龙王（Medium）','龙宗（High）','龙尊（XHigh）','龙圣（Max）','龙帝（Ultra）']
  const special = {即时:'龙崽（Instant）',Instant:'龙崽（Instant）',Pro:'龙帝（Pro）'}
  const check = async (section, i, fallback) => {
    const {key,name,size} = levels[i]
    const data = await state(section)
    assert.equal(data.key,key,JSON.stringify(data))
    assert.ok(data.title.includes(name),JSON.stringify(data))
    const expected = special[data.effort || fallback] || standard[i]
    assert.equal(data.button, '"'+expected+'" / ""')
    assert.deepEqual(data.size,[size+'px',size+'px'])
    assert.equal(data.position,(i%3)*50+'% '+(i<3?0:100)+'%')
    assert.equal(data.h,299)
    return data
  }
  const label = s=>s.locator('.text-secondary').evaluate(el=>getComputedStyle(el,'::after').content)
  const clickOpen = async s=>{
    await button(s).click()
    await s.locator('[data-longniang][data-model-picker-view]').waitFor()
    await frame()
  }
  await page.goto('https://example.org/fixture')
  await button(five).click()
  await five.locator('.grid').waitFor()
  await frame()
  assert.equal((await state(five)).key,undefined)
  assert.equal((await state(five)).image,'none')
  assert.equal(await layers(five).count(),0)
  assert.equal(await gauge(five).count(),0)
  const nativeHeight = (await button(five).boundingBox()).height
  await page.goto('https://chatgpt.com/fixture')
  await frame()
  assert.equal((await button(five).boundingBox()).height,nativeHeight,'closed label must not enlarge the native button')
  assert.equal(await label(five),'"龙宗（High）" / ""')
  await button(five).screenshot({path:join(dist,'龙娘-档位按钮预览.png')})
  // Prefer the committed key over stale text. The same portrait can represent distinct modes.
  for (const [effort,expected] of [
    ['instant','龙崽（Instant）'],['low',standard[0]],['medium',standard[1]],['high',standard[2]],
    ['xhigh',standard[3]],['max',standard[4]],['ultra',standard[5]],['pro','龙帝（Pro）'],['low',standard[0]]
  ]) {
    await button(six).evaluate((el,key)=>el.dataset.selectedReasoningEffort=key,effort)
    assert.equal(await label(six),'"'+expected+'" / ""')
  }
  await clickOpen(five)
  const first = await check(five,2)
  assert.match(first.image,/^url\("chrome-extension:\/\/[a-p]{32}\/dragons.png"\)$/)
  const dimensions = await page.evaluate(async src=>{
    const png = new Image()
    png.src = src.slice(5,-2)
    await png.decode()
    return [png.naturalWidth,png.naturalHeight]
  },first.image)
  assert.deepEqual(dimensions,[1536,1024])
  console.log('ZIP loaded with site access limited to chatgpt.com, atlas decoded',dimensions)
  const verifyEffects = async section => {
    const info = await layers(section).evaluateAll(canvases=>canvases.map(c=>{
      const rect = c.getBoundingClientRect()
      const rail = c.parentElement.querySelector('[data-model-picker-power-slider]').getBoundingClientRect()
      return [c.dataset.longniangFx,c.ariaHidden,getComputedStyle(c).pointerEvents,rect.height,rect.bottom<=rail.top]
    }))
    assert.deepEqual(info,[['back','true','none',215,true],['front','true','none',215,true]])
    assert.deepEqual(await gauge(section).evaluate(c=>{
      const rect=c.getBoundingClientRect()
      const bar=c.parentElement.querySelector('[data-reasoning-slider]').getBoundingClientRect()
      return [c.ariaHidden,getComputedStyle(c).pointerEvents,rect.height,rect.top<bar.top && rect.bottom>bar.bottom]
    }),['true','none',64,true])
    const a = await signatures(section)
    assert.equal(a.length,3)
    assert.ok(a.every(sum=>sum>0),'portrait layers and rail painted')
    await page.waitForTimeout(130)
    const b = await signatures(section)
    assert.ok(b.every((sum,i)=>sum!==a[i]),'portrait layers and rail are animated')
  }
  await verifyEffects(five)
  for (const source of ['page','system']) {
    if (source==='system') await page.emulateMedia({reducedMotion:'reduce'})
    else await five.locator('[data-model-picker-view]').evaluate(v=>v.dataset.reducedMotion='true')
    await frame()
    const frozen = await signatures(five)
    await page.waitForTimeout(140)
    assert.deepEqual(await signatures(five),frozen,source+' motion reduction')
    if (source==='system') await page.emulateMedia({reducedMotion:'no-preference'})
    else await five.locator('[data-model-picker-view]').evaluate(v=>v.dataset.reducedMotion='false')
    await verifyEffects(five)
  }
  console.log('Three noninteractive animation layers, bounded height and reduced motion passed')
  const points = s => s.locator('[data-selected]').evaluateAll(ticks=>ticks.map(t=>{
    const r = t.getBoundingClientRect()
    return [r.x+r.width/2,r.y+r.height/2]
  }))
  // The lower rim of the gem sticks out below the track. Measure actual
  // pixels there so a snapped-to-tick or stale thumb won't pass this test.
  async function checkGrip(section) {
    await frame()
    const result=await gauge(section).evaluate(c=>{
      const r=c.getBoundingClientRect()
      const grip=c.parentElement.querySelector('[role=slider]').getBoundingClientRect()
      const sx=c.width/r.width
      const row=Math.floor((grip.y+grip.height/2+12.5-r.y)*c.height/r.height)
      const pixels=c.getContext('2d').getImageData(0,row,c.width,1).data
      const solid=[]
      for(let i=3;i<pixels.length;i+=4) if(pixels[i]>248) solid.push((i-3)/4+.5)
      return {width:solid.length,drawn:(solid[0]+solid.at(-1))/2/sx+r.x,actual:grip.x+grip.width/2}
    })
    assert.ok(result.width>4 && Math.abs(result.actual-result.drawn)<1.5,JSON.stringify(result))
  }
  const [,,middle]=await points(five)
  for (const reduce of ['no-preference','reduce']) {
    await page.emulateMedia({reducedMotion:reduce})
    await page.mouse.move(...middle)
    await page.mouse.down()
    for(const dx of [18,-16,8]) {
      await page.mouse.move(middle[0]+dx,middle[1])
      await checkGrip(five)
      assert.equal((await check(five,2)).commits,0)
    }
    await page.mouse.up()
    await checkGrip(five)
  }
  await page.emulateMedia({reducedMotion:'no-preference'})
  console.log('Continuous grip tracking between ticks, including reduced motion, passed')
  async function drag(section,from,to,order=levels.map((_,i)=>i),efforts=levels.map(l=>l.key)) {
    const p = await points(section)
    const before = await check(section,order[from])
    await page.mouse.move(...p[from])
    await page.mouse.down()
    for(let i=from; ; i+=Math.sign(to-from)) {
      await page.mouse.move(...p[i],{steps:4})
      const data = await check(section,order[i])
      assert.equal(data.y,before.y)
      assert.equal(data.commits,before.commits)
      assert.equal(data.committed,before.committed)
      if (i===to) break
    }
    await page.mouse.up()
    const after = await check(section,order[to])
    assert.equal(after.commits,before.commits+1)
    assert.equal(after.committed,efforts[to])
    console.log(p.length+' stops',levels[order[from]].name+' → '+levels[order[to]].name,'stationary rail, one native commit')
  }
  await drag(five,2,0)
  await drag(five,0,4)
  await clickOpen(six)
  await drag(six,0,5)
  await drag(six,5,0)
  await check(five,4)
  await six.locator('[data-reasoning-slider]').press('ArrowRight')
  const beforeCancel = await check(six,1)
  const p = await points(six)
  await page.mouse.move(...p[1])
  await page.mouse.down()
  await page.mouse.move(...p[5])
  await check(six,5)
  await page.keyboard.press('Escape')
  await page.mouse.up()
  assert.deepEqual(await check(six,1),beforeCancel)
  await page.keyboard.press('Escape')
  assert.equal(await button(six).getAttribute('aria-expanded'),'false')
  assert.equal(await layers(six).count(),0)
  assert.equal(await gauge(six).count(),0)
  assert.equal(await button(six).getAttribute('data-longniang'),'medium')
  assert.equal(await label(six),'"龙王（Medium）" / ""')
  await clickOpen(six)
  await check(six,1)
  console.log('Keyboard, Escape, reopen and independent picker state passed')
  // The page may replace a portal while the same button stays expanded.
  await six.locator('[role=menu]').evaluate(menu => {
    const replacement = menu.cloneNode(false)
    replacement.append(...menu.children) // preserve the page's ResizeObserver on the panel
    replacement.firstElementChild.removeAttribute('data-longniang')
    menu.replaceWith(replacement)
  })
  await check(six,1)
  await five.locator('[data-power-disabled]').evaluate(label=>label.textContent='Ultra')
  await check(five,5)
  await five.locator('[data-power-disabled]').evaluate(label=>label.textContent='Max')
  await check(five,4)
  console.log('Portal replacement and named five-stop variant passed')
  for (const [selector,attr,value] of [
    ['.root','data-locked','true'],['.root','data-disabled',''],['[data-selected]:nth-child(2)','data-locked','true'],
    ['[data-selected]','data-selected','false'],['[role=slider]','aria-valuemax','3'],
    ['[data-model-picker-view]','data-model-picker-view','advanced'],
    ['[data-model-picker-view]','data-lock-reason','quota'],
    ['[data-model-selection-label]','data-model-selection-label','other'],
    ['[data-power-disabled]','data-power-disabled','true'],['button','aria-disabled','true'],
    ['[data-model-picker-view-toggle]','data-locked','true'],['button','data-disabled',''],
    ['button','data-selected-reasoning-effort','unknown']
  ]) {
    const loc = six.locator(selector).first()
    const old = await loc.getAttribute(attr)
    await loc.evaluate((el,[a,v])=>el.setAttribute(a,v),[attr,value])
    assert.equal((await state(six)).image,'none',selector+' '+attr)
    assert.equal(await layers(six).count(),0)
    assert.equal(await gauge(six).count(),0)
    assert.equal(await button(six).getAttribute('data-longniang'),null)
    await loc.evaluate((el,[a,v])=>v===null?el.removeAttribute(a):el.setAttribute(a,v),[attr,old])
    await frame()
    await check(six,1)
  }
  await page.evaluate(()=>document.documentElement.style.setProperty('--app-menu-max-height','245px'))
  await frame()
  const small = await state(six)
  assert.equal(small.size[1],'0px')
  assert.equal(small.h,84)
  assert.deepEqual(await layers(six).evaluateAll(list=>list.map(c=>c.height)),[0,0])
  assert.equal(await gauge(six).evaluate(c=>c.height),0)
  assert.ok(small.title.includes('龙王'))
  await page.evaluate(()=>document.documentElement.style.removeProperty('--app-menu-max-height'))
  await frame()
  await check(six,1)
  console.log('Disabled, locked, invalid, advanced and short-menu fallbacks passed')
  await page.goto('https://chatgpt.com/fixture?variants')
  await frame()
  const variants = [
    [[0,1,2,0,1], ['instant','medium','high','low','medium']],
    [[0,1,2,0,1,5], ['instant','medium','high','low','medium','pro']],
    [[0,1,2,3], ['light','medium','high','extra_high']],
    [[0,1,4], ['none','medium','max']],
    [[0,1,2,3,5], ['low','medium','high','xhigh','pro']],
    [[0,2], [undefined,'high']]
  ]
  for (const [index,[order,efforts]] of variants.entries()) {
    const section = sections.nth(index)
    const last = order.length-1
    const closed = await label(section)
    await clickOpen(section)
    assert.equal(closed,(await check(section,order[0])).button)
    await drag(section,0,last,order,efforts)
    const preview = (await state(section)).button
    await button(section).click()
    assert.equal(await label(section),preview)
    assert.equal((await button(section).boundingBox()).height,nativeHeight)
    await clickOpen(section)
    await drag(section,last,0,order,efforts)
  }
  // A locked option must not suppress the art for another, usable tick.
  await six.locator('.ticks span').last().evaluate(t=>t.dataset.locked='true')
  await check(six,0)
  await frame()
  assert.equal((await signatures(six)).at(-1),0,'keep native locked markers visible')
  await six.locator('.ticks span').last().evaluate(t=>t.removeAttribute('data-locked'))
  for (const [i,expected] of [1,2,0,1,5].entries()) {
    await six.locator('[data-reasoning-slider]').press('ArrowRight')
    const data = await check(six,expected)
    assert.equal(data.committed,variants[1][1][i+1])
  }
  await six.locator('[data-power-disabled]').evaluate(el=>el.textContent='Future mode')
  assert.equal((await state(six)).key,undefined,'do not invent a level for an unknown label')
  await six.locator('[data-power-disabled]').evaluate(el=>el.textContent='Pro')
  await frame()
  await check(six,5)
  console.log('Mixed model, shorter menus, named Pro, keyboard and missing effort attribute passed')
  // During a redraw, a missing title can be recovered from an announcement
  // only if it is for this position. Never substitute a stale committed value.
  await six.locator('[data-power-disabled]').evaluate(el=>el.textContent='')
  await check(six,5,'Pro')
  await six.locator('[role=status]').evaluate(el=>el.textContent='High, item 3 of 6')
  assert.equal((await state(six)).key,undefined)
  await six.locator('[role=slider]').evaluate(el=>el.setAttribute('aria-valuetext','Pro'))
  await frame()
  await check(six,5,'Pro')
  await six.locator('[role=slider]').evaluate(el=>el.setAttribute('aria-valuenow','2'))
  assert.equal((await state(six)).key,undefined)
  await six.locator('.ticks span').last().evaluate(t=>t.dataset.reasoningEffort='ultra')
  await frame()
  await check(six,5,'Ultra')
  await six.locator('.ticks span').last().evaluate(t=>t.dataset.locked='true')
  assert.equal((await state(six)).key,undefined)
  // Simulate navigating within the SPA, replacing the composer and keeping
  // its previous portal momentarily mounted.
  await button(five).evaluate(b=>{
    const replacement = b.cloneNode(true)
    replacement.removeAttribute('data-longniang')
    replacement.setAttribute('aria-controls','new-menu')
    b.replaceWith(replacement)
  })
  assert.equal((await state(five)).key,undefined)
  assert.equal(await button(five).getAttribute('data-longniang'),null)
  await five.locator('[role=menu]').evaluate(el=>{
    const menu = el.cloneNode(false)
    menu.append(...el.children)
    menu.id='new-menu'
    menu.querySelector('[data-power-disabled]').textContent='高'
    el.replaceWith(menu)
  })
  await frame()
  await check(five,2)
  await button(five).evaluate(el=>el.remove())
  assert.equal(await five.locator('[data-model-picker-view]').getAttribute('data-longniang'),null)
  assert.equal(await layers(five).count(),0)
  console.log('Position-matched fallbacks, locked selection and composer replacement passed')
  await page.goto('https://chatgpt.com/fixture?mixed')
  await page.locator('[data-model-picker-view][data-longniang]').nth(5).waitFor()
  await frame()
  for (const [i,n] of variants[1][0].entries()) await check(sections.nth(i),n)
  await page.waitForTimeout(720)
  await page.screenshot({path:join(dist,'龙娘-默认混合菜单预览.png'),fullPage:true})
  await page.goto('https://chatgpt.com/fixture?gallery')
  await page.locator('[data-model-picker-view][data-longniang]').nth(5).waitFor()
  await frame()
  for (let i=0;i<6;i++) await check(sections.nth(i),i)
  await page.evaluate(()=>document.fonts.ready)
  await page.waitForTimeout(660)
  await Promise.all(levels.map((_,i)=>verifyEffects(sections.nth(i))))
  console.log('All six characters have moving back, front and rail effects')
  // Measure the visible text in each button, including the generated ::after.
  // All six names are coloured, while the fixture's pill and page are neutral.
  async function checkGallery(file) {
    const png=await page.screenshot({path:join(dist,file),fullPage:true,scale:'css'})
    const offsets=await page.locator('section button').evaluateAll(async (buttons,src)=>{
      const img=new Image()
      img.src='data:image/png;base64,'+src
      await img.decode()
      const canvas=document.createElement('canvas')
      canvas.width=img.width
      canvas.height=img.height
      const ctx=canvas.getContext('2d')
      ctx.drawImage(img,0,0)
      return buttons.map(b=>{
        const {x,y,width,height}=b.getBoundingClientRect()
        const pixels=ctx.getImageData(x,y,width,height)
        const rows=[]
        for(let i=0;i<pixels.data.length;i+=4) {
          const [r,g,b]=pixels.data.subarray(i,i+3)
          if(Math.max(r,g,b)-Math.min(r,g,b)>40) rows.push(Math.floor(i/4/pixels.width))
        }
        return {height,offset:(rows[0]+rows.at(-1)+1-height)/2}
      })
    },png.toString('base64'))
    assert.equal(offsets.length,levels.length)
    for (const [i,{height,offset}] of offsets.entries()) {
      assert.equal(height,nativeHeight)
      assert.ok(Math.abs(offset)<=1,levels[i].name+' vertical offset: '+offset+'px')
    }
    console.log(file,'vertical offsets (CSS px)',offsets.map(r=>r.offset))
  }
  await checkGallery('龙娘-浏览器插件预览.png')
  await page.evaluate(()=>{document.documentElement.style.colorScheme='light'})
  await frame()
  for (let i=0;i<6;i++) await check(sections.nth(i),i)
  await checkGallery('龙娘-浏览器插件浅色预览.png')
  assert.deepEqual(errors,[])
  console.log('Six images × two color schemes passed')
} finally {
  await context?.close()
  await rm(extension,{recursive:true,force:true})
}

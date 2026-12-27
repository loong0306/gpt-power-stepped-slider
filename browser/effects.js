// Isolated content-script world. Coordinates are CSS pixels relative to the
// centre line and top edge of the existing 215px portrait row.
const longniangEffects = (() => {
  'use strict'
  const {sin, cos, PI} = Math
  const tau = PI * 2
  const scenes = {
    low:    {tint:'#36cee6', light:'#9cfff4', depth:'#2486df', count:26, draw:starlight, jewel:[  3,184]},
    medium: {tint:'#3294ff', light:'#83eaff', depth:'#4844ed', count:32, draw:tides,     jewel:[-53,116]},
    high:   {tint:'#a362ff', light:'#f8bcff', depth:'#6a3aea', count:35, draw:prisms,    jewel:[-52,110]},
    xhigh:  {tint:'#cc4bff', light:'#ff9de9', depth:'#7122dc', count:39, draw:seal,      jewel:[-77,134]},
    max:    {tint:'#ffbd39', light:'#fff2ad', depth:'#ec8325', count:46, draw:heaven,    jewel:[  0, 32]},
    ultra:  {tint:'#ff8027', light:'#ffda61', depth:'#ff3d14', count:56, draw:fire,      jewel:[  0, 44]}
  }
  // Stable phases avoid random jumps during drag. Each mote loops at its own speed.
  const phase = n => (n * .61803398875) % 1
  const motes = Array.from({length:56}, (_,i)=>({
    x: (phase(i+1)-.5)*258, delay:phase(i*17+9), speed:.12+.19*phase(31*i+2),
    size:.55+phase(i*7+3)*1.4, angle:phase(11*i+5)*tau
  }))

  // Reuse small radial textures instead of blurring each particle every frame.
  const textures = new Map()
  function glow(c,x,y,r,color,alpha) {
    let sprite = textures.get(color)
    if (!sprite) {
      sprite = document.createElement('canvas')
      sprite.width = sprite.height = 96
      const brush = sprite.getContext('2d')
      const fade = brush.createRadialGradient(48,48,0,48,48,48)
      fade.addColorStop(0,color)
      fade.addColorStop(.35,color+'91')
      fade.addColorStop(.7,color+'28')
      fade.addColorStop(1,color+'00')
      brush.fillStyle = fade
      brush.fillRect(0,0,96,96)
      textures.set(color,sprite)
    }
    c.globalAlpha = alpha
    c.drawImage(sprite,x-r,y-r,2*r,2*r)
    c.globalAlpha = 1
  }

  function star(c,x,y,r,color,alpha=1,tilt=0) {
    glow(c,x,y,r*1.9,color,alpha*.74)
    c.save()
    c.translate(x,y)
    c.rotate(tilt)
    c.scale(r*.78,r)
    c.globalAlpha = alpha
    c.fillStyle = '#fff'
    c.beginPath()
    c.moveTo(0,-1)
    for (let i=0;i<4;i++) {
      c.quadraticCurveTo(.055,-.065,1,0)
      c.rotate(PI/2)
    }
    c.fill()
    c.restore()
  }

  function stroke(c,color,alpha,width=1) {
    c.globalAlpha = alpha
    c.lineWidth = width
    c.strokeStyle = color
    c.stroke()
    c.globalAlpha = 1
  }

  function dust(back,front,t,p) {
    for (let i=0;i<p.count;i++) {
      const m = motes[i]
      const u = (m.delay+t*m.speed) % 1
      const x = m.x+sin(u*5+m.angle)*9
      const y = 208-u*202
      const flicker = (.5+.5*cos(t*3+m.angle))**3
      const power = sin(PI*u)*(.5+flicker*.5)
      const c = Math.abs(x)>70 && i%3===0 ? front : back
      const color = i%3===0 ? p.tint : p.light
      if (i%4===0) {
        star(c,x,y,2.5+5*flicker,color,power,cos(m.angle+t)*.23)
      } else {
        glow(c,x,y,m.size*4,p.tint,power*.55)
        c.beginPath()
        c.ellipse(x,y,m.size*.68,m.size*(p.draw===fire?1.8:.68),m.angle*.12,0,tau)
        c.fillStyle = color
        c.globalAlpha = power
        c.fill()
        c.globalAlpha = 1
      }
    }
  }

  // A constellation and two streams of light from the book.
  function starlight(back,front,t,p) {
    const stars = [[-117,116],[-91,64],[-64,78],[-33,31],[8,40],[52,20],[79,58],[113,48],[105,93]]
    back.beginPath()
    stars.forEach(([x,y],i)=>back.lineTo(x,y+3*sin(t+i)))
    stroke(back,p.tint,.56,.85)
    stars.forEach(([x,y],i)=>star(back,x,y+3*sin(t+i),3.7+2.2*sin(t*2+i),p.light))
    for (const side of [-1,1]) {
      for (let j=0;j<5;j++) {
        const u = (j/5+t*.28)%1
        const x = side*(9+92*u)
        const y = 182-53*u+14*sin(u*PI)
        star(front,x,y,1.7+2.5*u,p.tint,sin(PI*u))
      }
    }
  }

  // Tilted comet orbits. The near half only crosses the edges of the portrait.
  function tides(back,front,t,p) {
    for (const side of [-1,1]) {
      const point = a => [117*cos(a),122+29*sin(a)+side*46*cos(a)]
      const angle = t*1.45*side+(side>0?0:PI*.75)
      back.beginPath()
      back.ellipse(0,122,126,26,side*.39,0,tau)
      stroke(back,p.tint,.48,1)
      for (let j=24;j>0;j--) {
        const u = 1-j/25
        const [x,y] = point(angle-j*.055*side)
        const c = Math.abs(x)>73 ? front : back
        c.beginPath()
        c.moveTo(x,y)
        c.lineTo(...point(angle-(j-1)*.055*side))
        stroke(c,p.light,u*.95,.4+1.65*u)
        if (j%3===0) glow(c,x,y,9,p.tint,u*.6)
      }
      const [x,y] = point(angle)
      star(Math.abs(x)>73 ? front:back,x,y,8,p.light)
    }
    star(front,0,67,3+3*(1+sin(t*3)),p.tint,.78)
  }

  function prisms(back,front,t,p) {
    for (let i=0;i<10;i++) {
      const side = i%2 ? 1 : -1
      const x = side*(69+43*phase(i+3))+sin(t+i)*6
      const y = 26+(i>>1)*37+8*cos(t*1.5+i*2)
      const size = 6+7*phase(i+1)
      glow(back,x,y,2*size,p.tint,.55)
      back.save()
      back.translate(x,y)
      back.rotate(.45*sin(t+i*2))
      back.scale(size*(.31+.24*Math.abs(sin(t*1.6+i))),size)
      back.beginPath()
      back.moveTo(0,-1); back.lineTo(1,0); back.lineTo(0,1); back.lineTo(-1,0); back.closePath()
      back.fillStyle=p.depth
      back.fill()
      stroke(back,p.light,.92,.09)
      back.beginPath()
      back.moveTo(0,-1); back.lineTo(-1,0); back.lineTo(0,1); back.lineTo(.3,-.12)
      back.fillStyle=p.light
      back.fill()
      back.restore()
    }
    for (let i=0;i<3;i++) {
      const a = t*2.4+tau*i/3
      star(front,-52+24*cos(a),110+11*sin(a),4,p.light,.9)
    }
  }

  function seal(back,front,t,p) {
    back.save()
    back.translate(0,107)
    back.rotate(t*.23)
    for (const r of [81,91,97]) {
      back.beginPath()
      back.arc(0,0,r,0,tau)
      stroke(back,p.light,r===91?.86:.46,r===91?1.4:.7)
    }
    for (let i=0;i<48;i++) {
      back.rotate(tau/48)
      back.beginPath()
      back.moveTo(0,92); back.lineTo(0,i%4===0?101:95)
      stroke(back,p.light,.9)
      if (i%4===0) {
        back.beginPath()
        back.moveTo(0,80); back.lineTo(3,86); back.lineTo(0,91); back.lineTo(-3,86); back.closePath()
        stroke(back,p.light,.93)
        star(back,0,98,i%12===0?7:3,p.tint)
      }
    }
    back.rotate(-t*.59)
    back.beginPath()
    for (let i=0;i<=8;i++) back.lineTo(81*cos(i*PI*.75),81*sin(i*PI*.75))
    stroke(back,p.tint,.76)
    back.restore()
    const u = t*.56%1
    star(front,-77+25*u,134+65*u,10,p.light,sin(u*PI),.45)
  }

  function heaven(back,front,t,p) {
    const sun = back.createRadialGradient(0,102,58,0,102,146)
    sun.addColorStop(0,p.light)
    sun.addColorStop(.4,p.tint+'c2')
    sun.addColorStop(1,p.light+'00')
    back.fillStyle = sun
    for (let i=0;i<36;i++) {
      const a = i*tau/36 + .035*sin(t+i)
      const angle = .01+.052*phase(i*3)
      back.beginPath()
      back.moveTo(0,102)
      for (const b of [a-angle,a+angle]) back.lineTo(148*sin(b),102-148*cos(b))
      back.globalAlpha = .43+.28*cos(t*2+i)
      back.fill()
    }
    back.globalAlpha=1
    for (const side of [-1,1]) {
      const pulse = (.5+.5*sin(2.6*t+side))**2
      star(front,side*79,46,3+9*pulse,p.tint,.9)
      star(front,side*92,105,7-4*pulse,p.light,.75)
    }
    for (let i=0;i<8;i++) {
      const u = (t*.16+phase(i+1))%1
      const side = i%2?1:-1
      const x = side*(86+29*phase(i+2)+10*sin(u*tau*1.3+i))
      const y = u*210
      front.save()
      front.translate(x,y)
      front.rotate(.62*sin(i+u*tau)-side*.55)
      front.scale(.75+phase(i+2)*.52,1)
      front.beginPath()
      front.moveTo(-2,10)
      front.bezierCurveTo(4,6,-6,-3,4,-10)
      front.quadraticCurveTo(7,-4,3,0)
      front.lineTo(5,-1)
      front.quadraticCurveTo(5,6,-2,10)
      front.fillStyle = '#fff9d5'
      front.globalAlpha = sin(PI*u)
      front.fill()
      stroke(front,p.tint,.95*sin(PI*u),.8)
      front.restore()
    }
  }

  function fire(back,front,t,p) {
    // Two curved, tapering streams of gold sparks behind the dragons.
    for (const side of [-1,1]) {
      for (let j=0;j<3;j++) {
        const a = t*1.65+side*.7+j*1.6
        const point = u => [side*(17+94*sin(u*PI*.94)+9*sin(a+u*10)+4*cos(a*2+u*22)),205-u*194+j*4]
        for (let i=0;i<36;i++) {
          const u=i/36
          const power=(.55+.43*sin(a*2-u*12))*sin(u*PI)
          const [x,y]=point(u)
          if (i%2===0) glow(back,x,y,16,p.tint,power*.5)
          back.beginPath()
          back.moveTo(x,y)
          back.lineTo(...point(u+1/36))
          stroke(back,j===1?p.light:p.tint,power,.55+power*1.4)
        }
        const f = (t*.47+j/3)%1
        const [x,y] = point(f)
        for (let i=0;i<8;i++) {
          const u=(i/8+t*.38)%1
          const [sx,sy]=point(u)
          const dx=side*13*sin(i*4+3*t)
          back.beginPath()
          back.moveTo(sx+dx,sy)
          back.lineTo(sx+dx+side*2,sy-1-5*phase(i+j))
          stroke(back,p.light,sin(PI*u),1.3)
        }
        star(Math.abs(x)>85?front:back,x,y,7,p.light,sin(PI*f))
      }
    }
    for (const side of [-1,1]) {
      const pulse = .5+.5*sin(t*3+side)
      glow(front,side*88,61,18,p.tint,.3+.4*pulse)
      star(front,side*88,61,3+5*pulse,p.light)
    }
  }

  function paint(back,front,width,height,scale,p,t,entry) {
    for (const c of [back,front]) {
      c.setTransform(scale,0,0,scale,0,0)
      c.clearRect(0,0,width,height)
      c.translate(width/2,0)
    }
    glow(back,0,112,149,p.depth,.68)
    glow(back,0,116,117,p.tint,.75+.12*sin(2*t))
    for (const side of [-1,1]) glow(back,side*76,131+19*sin(t+side),60,p.tint,.38)
    p.draw(back,front,t,p)
    dust(back,front,t,p)
    const pulse = (.5+.5*sin(t*3.2))**3
    const [x,y] = p.jewel
    glow(front,x,y,15+10*pulse,p.tint,.37+.27*pulse)
    star(front,x,y,4+8*pulse,p.light,.95,.14*sin(t*2))
    // Short outward sweep on entry, always behind the character's face.
    if (entry<1) {
      const r = 54+73*(1-(1-entry)**3)
      for (let i=0;i<22;i++) {
        const a = i*tau/22+.24
        const distance = r*(.75+.3*phase(i+1))
        const x = cos(a)*distance
        const y = 110+sin(a)*distance*.83
        back.beginPath()
        back.moveTo(x,y)
        back.lineTo(x*(.8+.2*entry),110+(y-110)*(.8+.2*entry))
        stroke(back,p.light,(1-entry)**2,1.7)
        star(back,x,y,5,p.tint,1-entry)
      }
    }
  }

  return function longniangEffects(host) {
    const layers = ['back','front'].map(name => {
      const canvas = document.createElement('canvas')
      canvas.dataset.longniangFx = name
      canvas.setAttribute('aria-hidden','true')
      return canvas
    })
    const gauge = document.createElement('canvas')
    gauge.dataset.longniangRail = ''
    gauge.setAttribute('aria-hidden','true')
    layers.push(gauge)
    const [back,front,rail] = layers.map(c=>c.getContext('2d'))
    if (!back || !front || !rail) return {select(){},dispose(){},attachedTo:el=>el===host}
    const paintRail = longniangRail(rail,{glow,star,stroke,phase})
    host.append(...layers)
    let width=0, height=0, scale=1, scene, start, frame=0, last=0, visible=false, disposed=false, still=false
    let picker, power, followUntil=0
    const motion = matchMedia('(prefers-reduced-motion: reduce)')
    const interval = 1000/30
    function draw(now) {
      frame=0
      if (disposed || !scene || !width || !height || !visible || document.hidden) return
      const reduced = still || motion.matches
      if (!reduced) frame=requestAnimationFrame(draw)
      const due = !last || now-last>=interval-.5
      if (reduced || due || picker.held || now<followUntil) paintRail(picker,scene,power,now,reduced)
      if (!due) return
      last=now
      const t = reduced ? 1.2 : Math.max(0,now-start)/1000
      paint(back,front,width,height,scale,scene,t,t/.56)
    }
    function update() {
      cancelAnimationFrame(frame)
      last=0
      draw(performance.now())
    }
    const resize = new ResizeObserver(([entry])=>{
      width=entry.contentRect.width
      height=entry.contentRect.height
      scale=Math.min(2,devicePixelRatio)
      for (const layer of layers) {
        layer.width=Math.round(width*scale)
        layer.height=Math.round((layer===gauge ? gauge.clientHeight : height)*scale)
      }
      update()
    })
    const visibility = new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting
      update()
    })
    // In still mode there is no animation loop. Follow inline thumb position
    // updates even when the site's nearest tick hasn't changed.
    const position = new MutationObserver(()=>{
      if ((still || motion.matches) && !frame && !disposed) frame=requestAnimationFrame(draw)
    })
    resize.observe(layers[0])
    visibility.observe(layers[0])
    motion.addEventListener('change',update)
    document.addEventListener('visibilitychange',update)
    return {
      attachedTo: el => el===host && layers.every(c=>c.parentElement===host),
      select(next,reduceMotion) {
        const changed = scene!==scenes[next.key] || still!==reduceMotion
        const moved = picker?.held!==next.held || picker?.thumb!==next.thumb ||
          picker?.locked!==next.locked || picker?.ticks.length!==next.ticks.length
        if (picker?.slider!==next.slider) {
          position.disconnect()
          position.observe(next.slider,{subtree:true,attributes:true,attributeFilter:['style']})
        }
        picker=next
        if (!changed && !moved) return
        scene=scenes[next.key]
        power=Object.keys(scenes).indexOf(next.key)/5
        still=reduceMotion
        if (changed) start=performance.now()
        followUntil=performance.now()+260
        update()
      },
      dispose() {
        disposed=true
        cancelAnimationFrame(frame)
        resize.disconnect()
        visibility.disconnect()
        position.disconnect()
        motion.removeEventListener('change',update)
        document.removeEventListener('visibilitychange',update)
        for (const c of layers) c.remove()
      }
    }
  }
})()

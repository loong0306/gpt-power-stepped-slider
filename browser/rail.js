// A transparent sibling of the site's slider. Only read the visible geometry:
// during a drag neither the nearest tick nor aria-valuenow is the thumb position.
function longniangRail(c,helpers) {
  'use strict'
  const {glow,star,stroke,phase}=helpers
  const {sin,cos,PI,abs} = Math
  const tau = 2*PI
  const canvas = c.canvas
  let previous, tail, last, burst = -Infinity

  function gradient(y,r,...colors) {
    const fill = c.createLinearGradient(0,y-r,0,y+r)
    colors.forEach((color,i)=>fill.addColorStop(i/(colors.length-1),color))
    return fill
  }

  function orb(r,fill) {
    c.beginPath()
    c.arc(0,0,r,0,tau)
    c.fillStyle=fill
    c.fill()
  }

  function diamond(x,y,r,fill) {
    c.beginPath()
    c.moveTo(x,y-r)
    c.lineTo(x+r*.83,y)
    c.lineTo(x,y+r)
    c.lineTo(x-r*.83,y)
    c.closePath()
    c.fillStyle=fill
    c.fill()
  }

  function track(w,h,x,p,t,power) {
    c.save()
    c.beginPath()
    c.roundRect(0,-h,w,2*h,h)
    c.fillStyle=gradient(0,h,'#060815','#26314b','#101527')
    c.fill()
    c.clip()
    // Faceted steel channel with a fine, moving thread on the empty side.
    for (let i=0;i<w;i+=10) {
      c.beginPath()
      c.moveTo(i-4,-h)
      c.lineTo(i+3,0)
      c.lineTo(i-4,h)
      stroke(c,p.light,.042,3)
    }
    c.fillStyle='#02051a88'
    c.fillRect(0,-1.5,w,3)
    c.fillStyle=p.light+'58'
    c.fillRect(0,-.5,w,1)
    const seek = (t*.55%1)*w
    glow(c,seek,0,8,p.tint,.42)
    star(c,seek,0,2.8,p.light,.8)
    // Keep a dark core under the highlights so the moving strands stay legible.
    c.save()
    c.beginPath()
    c.rect(0,-h,x,2*h)
    c.clip()
    c.fillStyle=gradient(0,h,p.light,p.depth,'#151026',p.depth,p.tint)
    c.fillRect(0,-h,w,2*h)
    const pulse = .5+.5*sin(t*4)
    c.fillStyle=p.tint
    c.globalAlpha=.17+.14*pulse
    c.fillRect(0,-h,w,2*h)
    c.globalAlpha=1
    c.globalCompositeOperation='lighter'
    for (let j=0;j<3;j++) {
      c.beginPath()
      for (let i=0;i<=x+2;i+=2) {
        const u = i*.077-t*(4+power*4)+j*2.1
        c.lineTo(i, sin(u)*3.7+1.7*sin(u*1.65+t+j))
      }
      stroke(c,p.tint,.22,3)
      stroke(c,p.light,.5+.12*pulse,.85)
    }
    for(let i=0;i<18;i++) {
      const u=(phase(17*i)+t*(.48+phase(i)*.65))%1
      const y=sin(i*43+t*3)*7
      const end=x*u
      if (i%5===0) star(c,end,y,3.5,p.light,sin(u*PI))
      else {
        c.beginPath()
        c.moveTo(end-2-8*phase(3*i),y)
        c.lineTo(end,y)
        stroke(c,p.light,.9*sin(PI*u),.9)
      }
    }
    c.restore()
    // Two fine bevels catch the light on both edges.
    c.beginPath()
    c.roundRect(.65,-h+.65,w-1.3,h*2-1.3,h-.65)
    stroke(c,gradient(0,h,p.light,p.depth,'#090e23',p.tint,p.light),.9,1.3)
    c.beginPath()
    c.roundRect(2.6,-h+2.6,w-5.2,h*2-5.2,h-2.6)
    stroke(c,'#ffffff',.26,.65)
    c.restore()
  }

  function nodes(xs,x,p,t) {
    for (const [i,u] of xs.entries()) {
      if (abs(u-x)<13) continue
      const lit = u<x
      if (lit) glow(c,u,0,11,p.light,.74)
      diamond(u,0,lit?6:5,'#0f112a')
      stroke(c,lit?'#fff':p.light,lit ? .92 : .54,.95)
      diamond(u,0,lit?3.5:2.45,lit?'#fff':p.light+'bb')
      if (lit) star(c,u,-.3,7,p.light,(.5+.5*cos(t*5-i*1.9))**5)
    }
  }

  function grip(x,p,t,held,power) {
    c.save()
    c.translate(x,0)
    const pulse=.5+.5*cos(t*5)
    const r=held?15.6:14.3
    glow(c,0,0,r+12+5*pulse,p.tint,.92)
    orb(r,gradient(0,r,'#fff',p.light,p.depth,'#fffcf3'))
    orb(r-1.5,'#100f25')
    orb(r-3.8,gradient(0,r,p.light,p.depth,'#160e32'))
    stroke(c,p.light,.95,1)
    // Rotating split ring, diamond-cut gem and glint.
    const angle=t*(held?4.8:1.65+power)
    for (let i=0;i<3;i++) {
      const a=angle+tau*i/3
      c.beginPath()
      c.arc(0,0,r-2.6,a,a+1.26)
      stroke(c,p.tint,.98,1.6)
      stroke(c,'#fff',.88,.65)
      star(c,cos(a)*(r-2.6),sin(a)*(r-2.6),i===0?5.4:2.8,p.light)
    }
    const gem=r-5.8
    diamond(0,0,gem,gradient(0,gem,'#fff',p.light,p.tint))
    stroke(c,'#fff',.95,.85)
    c.beginPath()
    c.moveTo(0,-gem)
    c.lineTo(gem*.83,0)
    c.lineTo(0,gem)
    c.closePath()
    c.fillStyle=p.depth
    c.fill()
    diamond(0,0,gem*.58,'#fff')
    star(c,0,0,4.5+3.6*pulse,p.light,.85)
    c.restore()
  }

  // Stretch the wake out from the edge of the gem. A low-pass position
  // alone would disappear under the thumb on a slow, one-stop drag.
  function wake(x,w,p,t) {
    const speed=Math.min(1,abs(tail-x)/7)
    const dir=Math.sign(tail-x)
    const end=Math.min(w-4,Math.max(4,x+dir*(17+Math.min(abs(tail-x)*3.8,90))))
    if (speed<.04 || abs(end-x)<=15) return
    const trail=c.createLinearGradient(end,0,x,0)
    trail.addColorStop(0,p.tint+'00')
    trail.addColorStop(.6,p.light)
    trail.addColorStop(1,'#ffffff')
    c.beginPath()
    c.moveTo(end,0)
    c.lineTo(x,0)
    stroke(c,trail,.52*speed,10)
    stroke(c,trail,speed,2.5)
    for (let i=0;i<8;i++) {
      const u=(phase(5*i)+t*1.5)%1
      const a=x+u*(end-x)
      const b=-11-10*sin(PI*u)*phase(19*i+3)
      star(c,a,b,2+3*phase(7*i),p.light,sin(PI*u)*speed)
    }
  }

  function discharge(x,w,p,t,power,held,hit) {
    const energy=Math.max(power,held ? .65 : 0)
    // Jagged travelling discharges jump between the metal lip and the air above it.
    if (power>=.8 || held) {
      const span = 40+power*66
      for(const dir of [-1,1]) {
        const length = Math.min(span,dir<0?x:w-x)
        if (length<24) continue
        const seed=Math.floor(t*10)+dir+2
        const flash=(.5+.5*sin(t*9+dir))**2
        c.beginPath()
        for (let i=0;i<=18;i++) {
          const u=i/18
          const jump=phase(seed*7+i*i*3+1)
          const a=x+dir*u*length
          const b=-10-sin(u*PI)*(3+jump*(7+7*flash))
          c.lineTo(a,b)
          if (i===7 && power===1) {
            c.lineTo(a+dir*7,b-6)
            c.lineTo(a+dir*12,b-4)
            c.lineTo(a+dir*20,b-11)
            c.moveTo(a,b)
          }
        }
        stroke(c,p.tint,.2+flash*.16,5)
        stroke(c,p.tint,.35+flash*.26,2.7)
        stroke(c,p.light,.7+flash*.28,1.25)
        stroke(c,'#fff',.5+flash*.5,.55)
      }
    }
    // A fresh burst on a stop change or release, plus continuous rising embers.
    const count=6+Math.round(energy*16)
    for (let i=0;i<count;i++) {
      const u=(phase(i*7+2)+t*(.63+phase(i*3)))%1
      const start=i%2===0?x:x*phase(11*i)
      const dx=(phase(i*13+6)-.5)*(24+energy*34)
      const a=start+u*dx
      const b=-11-u*(12+phase(i*5+1)*18)
      const alpha=sin(PI*u)
      glow(c,a,b,4,p.tint,alpha*.8)
      c.beginPath()
      c.moveTo(a,b)
      c.lineTo(a-dx*.07,b+1+energy*2)
      stroke(c,i%2?p.light:'#fff',alpha,1.25)
    }
    if (hit<1) {
      const r=14+25*(1-(1-hit)**2)
      for (let i=0;i<13;i++) {
        const a=PI*(i+.5)/13
        const range=r*(.72+.28*phase(3*i))
        star(c,x+range*cos(a),-range*sin(a),4.8*(1-hit),p.light,1-hit)
      }
      c.beginPath()
      c.arc(x,0,r,PI,2*PI)
      stroke(c,p.light,(1-hit)**2,1.5)
    }
  }

  return function paintRail(picker,p,power,now,reduced) {
    const {rail,thumb,ticks,held,key,locked}=picker
    c.resetTransform()
    c.clearRect(0,0,canvas.width,canvas.height)
    // Leave any site-provided lock icons and unexpected layouts untouched.
    if (locked || !canvas.clientWidth || !canvas.clientHeight) return
    const box=canvas.getBoundingClientRect()
    const bar=rail.getBoundingClientRect()
    const knob=thumb.getBoundingClientRect()
    if (!box.width || !box.height || !knob.width) return
    const sx=canvas.clientWidth/box.width, sy=canvas.clientHeight/box.height
    const w=bar.width*sx, h=bar.height*sy/2
    const x=(knob.left+knob.width/2-bar.left)*sx
    const y=(knob.top+knob.height/2-box.top)*sy
    if (h<7 || h>16 || w<60 || x<0 || x>w || y<14 || y>canvas.clientHeight-14) return
    const xs=Array.from(ticks,tick=>{
      const r=tick.getBoundingClientRect()
      return (r.left+r.width/2-bar.left)*sx
    })
    if (xs.some((u,i)=>u<0 || u>w || (i && u<=xs[i-1]))) return
    const t=reduced?1.2:now/1000
    const dt=now-last
    if (reduced || !previous || previous.rail!==rail || dt>300) {
      tail=x
      burst=-Infinity
    } else {
      if (previous.key!==key || previous.held && !held) burst=now
      tail+=(x-tail)*(1-Math.exp(-Math.max(0,dt)/125))
    }
    previous=picker
    last=now
    c.save()
    c.scale(canvas.width/canvas.clientWidth,canvas.height/canvas.clientHeight)
    c.translate((bar.left-box.left)*sx,y)
    track(w,h,x,p,t,power)
    nodes(xs,x,p,t)
    wake(x,w,p,t)
    discharge(x,w,p,t,power,held,(now-burst)/520)
    grip(x,p,t,held,power)
    c.restore()
  }
}

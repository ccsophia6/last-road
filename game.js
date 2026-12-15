'use strict'
const $=id=>document.getElementById(id)
const canvas=document.querySelector('canvas'), c=canvas.getContext('2d')
const images=['road','squad','cover'].map(name=>{
  const im=new Image()
  im.src='assets/'+name+'.png'
  return im
})
const [road,sheet,cover]=images
let run,mode='loading',muted=false,ac,particles=[],notice,drag=null,shake=0,fire=0
let best=0,record=0
try{
  best=+localStorage.lastRoadBest||0
  record=+localStorage.lastRoadKills||0
}catch{}
const keys=new Set()
function tone(freq,end,duration,volume=.04,type='sine',delay=0){
  if(muted||!ac)return
  const osc=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+delay
  osc.type=type
  osc.frequency.setValueAtTime(freq,t)
  osc.frequency.exponentialRampToValueAtTime(end,t+duration)
  g.gain.setValueAtTime(volume,t)
  g.gain.exponentialRampToValueAtTime(.0001,t+duration)
  osc.connect(g).connect(ac.destination)
  osc.start(t);osc.stop(t+duration)
}
function effect(type,x,y,value,color){
  if(type==='fire'){fire=.05;tone(210,40,.085,.028,'triangle');return}
  if(type==='damage'){shake=.23;tone(115,28,.32,.12,'sawtooth');return}
  if(type==='warn'||type==='alarm'){
    for(let i=0;i<3;i++)tone(380,620,.24,.06,'square',i*.28)
    if(value)notice={value,color:'#ff6742',life:2}
    return
  }
  if(type==='upgrade'){
    notice={value,color,life:1.5}
    ;[525,660,790,1050].forEach((f,i)=>tone(f,f,.23,.08,'sine',.075*i))
  }
  if(type==='burst'){color='#c1db57';tone(125,35,.13,.047,'triangle')}
  if(type==='hit'){
    if(particles.length>95)return
    color='#ffdb67'
    if(Math.random()<.46)particles.push({x,y,vx:Math.random()*80-40,vy:-90,life:.4,color:'#fff',value})
    tone(560,100,.035,.012)
  }
  for(let i=0;i<(type==='hit'?3:16);i++){
    particles.push({x,y,vx:Math.random()*360-180,vy:Math.random()*340-220,life:.13+Math.random()*.22,color})
  }
}
function screen(next){
  mode=next
  document.activeElement?.blur()
  drag=null;keys.clear()
  $('actions').hidden=next==='play'
  $('actions').className=next==='menu'?'':'center'
  $('go').querySelector('span').textContent=next==='menu'?'开始突围':next==='pause'?'继续游戏':'再来一局'
  $('pause').hidden=next!=='play'
  $('home').hidden=next==='menu'
  if(next==='won'||next==='lost'){
    best=Math.max(best,run.score);record=Math.max(record,run.kills)
    try{localStorage.lastRoadBest=best;localStorage.lastRoadKills=record}catch{}
    ;(next==='won'?[392,494,588,784]:[294,220,147]).forEach((f,i)=>tone(f,f,.55,.09,'triangle',i*.16))
  }
}
function start(reset=false){
  if(mode==='loading')return
  try{ac??=new AudioContext();ac.resume()}catch{}
  if(mode!=='pause'||reset){
    run=new Run(effect)
    particles=[];notice=null;shake=fire=0
  }
  screen('play')
}
$('go').onclick=()=>start()
$('home').onclick=()=>screen('menu')
$('pause').onclick=()=>screen('pause')
$('sound').onclick=()=>{
  muted=!muted
  $('waves').setAttribute('d',muted?'M16 9l6 6m0-6-6 6':'M16 8q4 4 0 8m3-11q7 7 0 14')
  $('sound').title=muted?'开启音效 (M)':'关闭音效 (M)'
  if(!muted)tone(580,780,.16)
}
$('full').onclick=()=>{
  if(document.fullscreenElement)document.exitFullscreen()
  else document.documentElement.requestFullscreen?.()
}
window.onkeydown=e=>{
  if(e.repeat)return
  const k=e.key.toLowerCase()
  keys.add(k)
  if(k==='escape'){
    if(mode==='pause')start()
    else if(mode==='play')screen('pause')
  }
  if(k==='m')$('sound').click()
  if(k==='f')$('full').click()
  if(k==='r'&&mode!=='menu')start(true)
  if(k==='enter'&&mode!=='play'&&!e.target.closest('button')){e.preventDefault();start()}
}
window.onkeyup=e=>keys.delete(e.key.toLowerCase())
window.onblur=()=>{if(mode==='play')screen('pause')}
document.onvisibilitychange=()=>{if(document.hidden&&mode==='play')screen('pause')}
function track(e){const r=canvas.getBoundingClientRect();drag=(e.clientX-r.left)*1440/r.width}
canvas.onpointerdown=e=>{if(mode==='play'){canvas.setPointerCapture(e.pointerId);track(e)}}
canvas.onpointermove=e=>{if(drag!==null)track(e)}
canvas.onlostpointercapture=()=>drag=null
const gold='#ffad32',white='#fff6dd',ink='#08151b'
function label(str,x,y,size,color=white,align='center',outline=0){
  c.font='900 '+size+'px "Arial Black",Arial,"PingFang SC","Microsoft YaHei",sans-serif'
  c.textAlign=align;c.textBaseline='middle'
  if(outline){c.lineWidth=outline;c.strokeStyle='#061119';c.strokeText(str,x,y)}
  c.fillStyle=color;c.fillText(str,x,y)
}
function rect(x,y,w,h,color,r=0){
  c.fillStyle=color
  if(!r)c.fillRect(x,y,w,h)
  else{c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
}
function path(d,color){c.fillStyle=color;c.fill(new Path2D(d),'evenodd')}
function gradient(x,y,X,Y,...colors){
  const g=c.createLinearGradient(x,y,X,Y)
  colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col))
  return g
}
// Hand-lettered title, ink splatter cut out once at load.
const title=document.createElement('canvas')
title.width=660;title.height=200
function drawLogo(){
  const ctx=title.getContext('2d')
  ctx.setTransform(1.42,-.065,-.27,1.46,48,42)
  const forms=[
    'M42 0H60V13H96V29H60V38H100V54H70L101 85L89 97L60 68V102H42V68L10 99L0 85L31 54H2V38H42V29H6V13H42Z',
    'M108 5H191V101H172V96H127V101H108Z M127 22V42H172V22Z M127 58V79H172V58Z',
    'M242 1H263L266 9H299V33H283V24H221V33H205V9H245Z M229 24L246 29L216 50L204 41Z M269 24L300 40L290 50L256 33Z M243 41H262L260 53H298V69H270L302 89L291 103L252 78L214 103L202 90L235 69H205V53H241Z',
    'M308 4H401V102H385V98H324V102H308Z M324 18V84H385V18Z M348 20H362V25H382V37H362V42H380V53H362V58H383V80H367V71H362V83H348V71H326V58H348V53H328V42H348V37H326V25H348Z'
  ]
  forms.forEach((d,i)=>{
    const p=new Path2D(d)
    ctx.fillStyle=i<2?'#fff6dc':gradient(0,0,0,100,'#ffca3a','#ff6a14')
    ctx.fill(p,'evenodd')
  })
  ctx.resetTransform()
  ctx.globalCompositeOperation='destination-out'
  for(let i=0;i<3100;i++)ctx.fillRect(Math.random()*660,Math.random()*200,Math.random()**5*6+.4,Math.random()*2)
}
function menu(t){
  c.drawImage(cover,0,0,1440,810)
  rect(0,0,1440,810,gradient(0,0,760,0,'#02121891','#02121865','#02121800'))
  rect(0,530,1440,280,gradient(0,530,0,810,'#02101400','#020b10df'))
  for(let i=1;i<56;i++){
    c.globalAlpha=.45+.4*Math.sin(i*8+t*2)
    rect((i*173+t*14)%1440,810-((i*91+t*(13+i%13))%810),i%4+1,i%3+1,gold)
  }
  c.globalAlpha=1
  c.save();c.translate(60,49);c.scale(1.26,1.26)
  path('M4 0H22V3H26V8Q26 14 19 14L15 17V20H21V23H5V20H11V17L7 14Q0 14 0 8V3H4Z M3 5V8Q3 11 6 11L4 5Z M22 5L20 11Q23 11 23 8V5Z',gold)
  c.restore()
  label('最高分',106,65,18,'#cfdbd6','left')
  label(best.toLocaleString(),178,65,25,white,'left')
  rect(280,53,2,22,'#ffffff52')
  label('最高击杀',307,65,18,'#cfdbd6','left')
  label(record,398,65,25,white,'left')
  c.save()
  c.shadowColor='#030c0f';c.shadowBlur=6;c.shadowOffsetY=9
  c.drawImage(title,51,177,607,184)
  c.restore()
  c.save();c.translate(338,380);c.transform(1,-.04,-.18,1,0,0)
  for(let j of [-1,1]){
    rect(j<0?-238:148,-2,90,4,gold)
    for(let i=0;i<3;i++)rect(j*(250+i*10),-8,5,16,gold)
  }
  for(const [i,ch] of [...'LAST ROAD'].entries())label(ch,(i-4)*29,0,29,white)
  c.restore()
  ;[['A',70],['D',112],['←',178],['→',220]].forEach(([k,x])=>{
    rect(x,720,35,34,'#e4e9dc',5);label(k,x+17,738,21,ink)
  })
  label('/',162,738,20,'#99a5a4')
  label('左右移动',272,738,20,white,'left')
  rect(379,726,1,23,'#859192')
  c.strokeStyle=white;c.lineWidth=2.5;c.beginPath();c.roundRect(409,720,23,34,11);c.stroke()
  rect(413,724,6,10,gold,3)
  label('按住拖动',446,738,20,white,'left')
  rect(552,726,1,23,'#859192')
  label('自动开火',581,738,20,gold,'left')
}
const bright=document.createElement("canvas")
function sprite(i,x,y,size,phase,lit){
  c.save()
  c.translate(x,y+Math.sin(phase)*2.5)
  c.fillStyle='#0007'
  c.beginPath();c.ellipse(0,size*.37,size*.39,size*.14,0,0,7);c.fill()
  c.rotate(Math.sin(phase*.5)*.055)
  
  const sx=[0,512,1024,0,484,991][i],sw=[512,512,512,484,506,545][i]
  c.drawImage(lit?bright:sheet,sx,i<3?0:512,sw,512,-size/2,-size/2,size,size)
  c.restore()
}
function bar(x,y,w,h,ratio,col){
  rect(x-2,y-2,w+4,h+4,'#030a0d',3)
  rect(x,y,w,h,'#344147')
  rect(x,y,w*Math.max(0,ratio),h,col)
}
function crate(e){
  const [name,,col]=upgrades[e.type]
  c.save();c.translate(e.x,e.y)
  c.shadowColor=col;c.shadowBlur=14
  rect(-45,-39,90,78,ink,8)
  c.shadowBlur=0
  rect(-43,-37,86,74,col,6)
  rect(-39,-32,78,65,'#143043',4)
  for(const i of [-1,1]){
    rect(31*i-3,-34,6,67,col)
    rect(31*i-2,-31,4,5,ink)
  }
  rect(-43,-18,86,37,ink)
  label(name,0,0,23,col)
  label(Math.ceil(e.hp*10-1e-7),0,e.y<145?56:-56,24,white,'center',5)
  bar(-34,25,68,6,e.hp/e.max,col)
  c.restore()
}
function hud(){
  const g=run
  const remaining=Math.ceil(150-g.t)
  rect(32,32,276,122,'#07151bee',10)
  rect(32,43,5,98,gold)
  label('小队生命',56,64,20,white,'left')
  label(g.hp+' / 100',284,64,21,'#89ffbc','right')
  bar(56,85,228,13,g.hp/100,'#59e995')
  label('队员  '+g.crew+' / 9',56,126,19,white,'left')
  label('击杀  '+g.kills,284,126,19,gold,'right')
  rect(32,171,205,144,'#07151bdd',9)
  ;[['射速','+'+20*g.rate+'%',upgrades.rate],['火力','+'+30*g.power+'%',upgrades.power],['弹道',1+2*g.spread,upgrades.spread],['护盾',g.shield?'就绪':'无',upgrades.shield]].forEach(([k,v,u],i)=>{
    label(k,55,199+i*30,18,u[2],'left');label(v,211,199+i*30,19,white,'right')
  })
  rect(1182,112,216,63,'#07151bdd',9)
  label('得分',1204,144,19,white,'left');label(g.score,1375,144,27,gold,'right')
  const b=g.boss
  rect(493,12,454,62,'#061116e8',9)
  label(b?'巨型感染者':('首领来袭倒计时   '+Math.floor(remaining/60)+':'+String(remaining%60).padStart(2,'0')),720,35,20,b?'#ff785c':white)
  bar(520,54,400,8,b?b.hp/b.max:g.t/150,b?'#ff543c':gold)
  if(notice&&notice.life>0){
    label(notice.value,720,128,34,notice.color,'center',7)
  }
  if(g.t<7){
    rect(444,759,552,42,'#041217dd',7)
    label('左右移动瞄准  ·  击碎补给箱升级  ·  别让丧尸越线',720,780,20,white)
  }
}
function battle(){
  const g=run,b=g.boss
  c.save()
  if(shake>0)c.translate(Math.random()*10-5,Math.random()*12-6)
  const shift=g.t*100%1056
  c.drawImage(road,-72,shift-1056,1584,1056)
  c.drawImage(road,-72,shift,1584,1056)
  rect(0,0,1440,810,gradient(0,0,1440,0,'#020c13aa','#08181b11','#08181b11','#020c13aa'))
  rect(0,0,1440,110,gradient(0,0,0,110,'#030b13af','#030b1300'))
  for(let x=390;x<1050;x+=34)rect(x,752,19,4,'#ff824aaa')
  if(b&&['warn','dash'].includes(b.state)){
    rect(b.x-110,0,220,810,'rgba(255,35,12,'+(.33+.12*Math.sin(g.t*24))+')')
    for(const d of [-110,110])rect(b.x+d,0,4,810,'#ff5539')
    label('冲撞！',b.x,485,36,white,'center',6)
  }
  for(const s of g.shots){
    c.save();c.translate(s.x,s.y);c.rotate(Math.atan(s.vx/990))
    rect(-3,-9,6,24,'#ff9726be',3);rect(-1.8,-10,3.6,17,'#fffbc3',2);c.restore()
  }
  for(const e of g.enemies){
    if(e.kind==='box'){crate(e);continue}
    const i={normal:2,runner:3,heavy:4,boss:5}[e.kind]
    sprite(i,e.x,e.y,e.r*2.25,g.t*(i===3?21:12)+e.phase,e.flash>0)
    if(i!==5&&e.hp<e.max)bar(e.x-e.r,e.y-e.r-9,e.r*2,4,e.hp/e.max,'#ff6350')
  }
  if(g.shield){
    c.fillStyle='#44ccff30';c.strokeStyle='#7cecff';c.lineWidth=3
    c.beginPath();c.ellipse(g.x,684,132,84,0,0,7);c.fill();c.stroke()
  }
  g.formation().forEach(([x,y],i)=>{
    sprite(i%2,g.x+x,666+y,69,g.t*17+i*2,g.hurt>.29)
    if(fire>0){
      c.save();c.translate(g.x+x+13,632+y)
      path('M0 -16L4 -5L12 -9L6 0L10 7L0 4L-10 9L-6 0L-12 -5L-3 -5Z','#ffb525')
      rect(-3,-8,6,13,'#fffade',3);c.restore()
    }
  })
  for(const p of particles){
    c.globalAlpha=Math.min(1,p.life*6)
    if(p.value)label(p.value,p.x,p.y,18,p.color,'center',3)
    else rect(p.x,p.y,5,5,p.color)
  }
  c.globalAlpha=1
  c.restore()
  if(shake>0)rect(0,0,1440,810,'rgba(255,54,43,'+shake+')')
  hud()
  if(mode!=='play'){
    rect(0,0,1440,810,'#020b11ca')
    label({pause:'暂停',won:'突围成功',lost:'防线失守'}[mode],720,267,78,mode==='lost'?'#ff714f':gold)
    label('得分  '+g.score+'     /     击杀  '+g.kills+'     /     生存  '+Math.floor(g.t)+' 秒',720,365,25)
    label('R  重新开始      ·      M  音效      ·      F  全屏',720,680,18,'#bbc7c6')
  }
}
function update(dt){
  const dir=Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft'))
  shake-=dt;fire-=dt
  if(notice)notice.life-=dt
  particles=particles.filter(p=>{
    p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt
    return p.life>0
  })
  run.step(dt,dir,drag)
  if(run.result)screen(run.result)
}
let prev=0,acc=0
function frame(now){
  acc+=Math.min(.08,(now-prev)/1000)
  prev=now
  while(acc>=1/60){
    if(mode==='play')update(1/60)
    acc-=1/60
  }
  if(mode==='menu')menu(now/1000)
  else battle()
  requestAnimationFrame(frame)
}
Promise.all(images.map(i=>i.decode())).then(()=>{
  bright.width=sheet.width;bright.height=sheet.height
  const light=bright.getContext('2d')
  light.filter='brightness(175%)'
  light.drawImage(sheet,0,0)
  drawLogo()
  $('go').disabled=false
  screen('menu')
  requestAnimationFrame(frame)
}).catch(()=>{$('go').querySelector('span').textContent='请检查素材文件'})

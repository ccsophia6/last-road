'use strict'
const upgrades = {
  crew:['增援','队员 +1','#4aeaff'], rate:['射速','射速 +20%','#ffdc45'],
  power:['火力','伤害 +30%','#ff8646'], spread:['散射','弹道 +2','#d699ff'],
  med:['医疗','生命 +30','#65f59e'], shield:['护盾','抵挡一次伤害','#65abff']
}
class Run {
  constructor(effect=()=>{}, random=Math.random){
    Object.assign(this,{effect,random,x:720,t:0,hp:100,crew:1,rate:0,power:0,spread:0,
      shield:false,kills:0,score:0,nextWave:3,nextBox:0,shot:0,boxes:0,
      enemies:[],shots:[],boss:null,result:'',hurt:0})
  }
  formation(){
    const offsets=[[0,0],[-42,18],[42,18],[-83,36],[83,36],[-22,53],[22,53],[-64,71],[64,71]]
    return offsets.slice(0,this.crew)
  }
  spawn(kind,x,y=-40){
    const [hp,v,r,damage]={
      normal:[2+Math.floor((this.t/16)**2),84+this.t*.3,26,8],
      runner:[3+Math.floor((this.t/28)**2),203,23,10],heavy:[22+(this.t/10)**2,78,37,16],
      boss:[Math.max(390,this.crew*142*(1+.3*this.power)*(1+.2*this.rate)*(1+this.spread*.6)),85,81,25],
      box:[4+Math.floor(this.t/18),91,46,0]
    }[kind]
    const e={kind,x,y,hp,max:hp,v,r,damage,flash:0,phase:this.random()*6}
    this.enemies.push(e)
    return e
  }
  waves(){
    if(this.t>=150){
      this.boss=this.spawn('boss',720,-80)
      Object.assign(this.boss,{state:'enter',timer:3,adds:5})
      this.effect('alarm',720,330,'巨型感染者出现')
      return
    }
    if(this.t>=this.nextBox){
      const order=['crew','rate','power','crew','spread','med','shield','crew','power','rate','crew','med','spread','shield']
      let type=order[this.boxes%order.length]
      if(type==='crew'&&this.crew>=9)type='power'
      if(type==='med'&&this.hp===100)type=this.shield?'power':'shield'
      if(type==='shield'&&this.shield)type='rate'
      const lane=this.boxes===0?3:(this.lastLane+2+Math.floor(this.random()*4))%7
      this.lastLane=lane
      this.spawn('box',720+(lane-3)*92).type=type
      this.boxes++
      this.nextBox=this.t+5.4
    }
    if(this.t<this.nextWave)return
    const lanes=Array.from({length:11},(_,i)=>420+i*60)
    const n=2+Math.floor(this.t/28)+(this.t>100?2:0)
    for(let i=0;i<n;i++){
      const x=lanes.splice(Math.floor(this.random()*lanes.length),1)[0]
      const p=this.random()
      this.spawn(this.t>60&&p<.13?'heavy':this.t>32&&p<.34?'runner':'normal',x,-32-this.random()*110)
    }
    this.nextWave=this.t+2.55-this.t*.011
  }
  bossStep(dt){
    const b=this.boss
    b.timer-=dt
    b.adds-=dt
    if(b.adds<=0){
      for(const x of [450,600,840,990])this.spawn('normal',x)
      b.adds=5
    }
    if(b.state==='enter'||b.state==='return'){
      b.y+=Math.sign(205-b.y)*dt*(b.state==='enter'?125:270)
      if(Math.abs(b.y-205)<5){b.state='hunt';b.timer=3}
    }else if(b.state==='hunt'){
      b.x+=Math.max(-100,Math.min(100,(this.x-b.x)*2))*dt
      if(b.timer<=0){b.state='warn';b.timer=1.35;this.effect('warn',b.x,b.y)}
    }else if(b.state==='warn'){
      if(b.timer<=0){b.state='dash';b.hit=false}
    }else {
      b.y+=780*dt
      if(b.y>=575&&!b.hit){
        b.hit=true
        if(Math.abs(this.x-b.x)<110)this.damage(25)
      }
      if(b.y>=670)b.state='return'
    }
  }
  damage(n){
    if(this.hurt>0)return
    if(this.shield)this.shield=false
    else this.hp=Math.max(0,this.hp-n)
    this.hurt=.42
    this.effect('damage',this.x,670)
    if(!this.hp)this.result='lost'
  }
  destroy(e){
    if(e.kind==='box'){
      const k=e.type
      if(k==='med')this.hp=Math.min(100,this.hp+30)
      else if(k==='shield')this.shield=true
      else this[k]++
      this.effect('upgrade',e.x,e.y,upgrades[k][1],upgrades[k][2])
      this.score+=50
    }else{
      this.kills++
      this.score+=({normal:10,runner:20,heavy:50,boss:1000})[e.kind]
      this.effect('burst',e.x,e.y)
      if(e===this.boss)this.result='won'
    }
    this.enemies.splice(this.enemies.indexOf(e),1)
  }
  step(dt,dir=0,target=null){
    if(this.result)return
    this.t+=dt
    this.hurt-=dt
    const dx=dir?dir*525*dt:target==null?0:Math.max(-720*dt,Math.min(720*dt,target-this.x))
    this.x=Math.max(412,Math.min(1028,this.x+dx))
    if(!this.boss)this.waves()
    else this.bossStep(dt)
    if(this.result)return
    this.shot-=dt
    if(this.shot<=0){
      this.shot+=.165/(1+this.rate*.2)
      for(const [ox,oy] of this.formation()){
        for(let a=-this.spread;a<=this.spread;a++){
          this.shots.push({x:this.x+ox+6,y:636+oy,vx:a*74})
        }
      }
      this.effect('fire',this.x,636)
    }
    for(const e of [...this.enemies]){
      e.flash-=dt
      if(e===this.boss)continue
      e.y+=dt*e.v
      if(e.kind!=='box'){
        e.x+=Math.sign(this.x-e.x)*Math.min(Math.abs(this.x-e.x),dt*(e.kind==='runner'?39:16))
        if((e.y>660-e.r&&Math.abs(e.x-this.x)<e.r+26+Math.min(80,20*(this.crew-1)))||e.y>757){
          this.enemies.splice(this.enemies.indexOf(e),1)
          this.damage(e.damage)
          if(this.result)return
        }
      }else if(e.y>760)this.enemies.splice(this.enemies.indexOf(e),1)
    }
    this.shots=this.shots.filter(s=>{
      s.y-=dt*990
      s.x+=s.vx*dt
      if(s.y<135||s.x<320||s.x>1120||this.result)return false
      let hit
      for(const e of this.enemies){
        if(Math.abs(e.x-s.x)>e.r||Math.abs(e.y-s.y)>e.r)continue
        if(!hit||hit.y<e.y)hit=e
      }
      if(!hit)return true
      const amount=1+.3*this.power
      hit.hp-=amount
      hit.flash=.055
      this.effect('hit',s.x,s.y,Math.round(amount*10))
      if(hit.hp<=.0001)this.destroy(hit)
      return false
    })
  }
}
if(typeof module!=='undefined')module.exports={Run,upgrades}

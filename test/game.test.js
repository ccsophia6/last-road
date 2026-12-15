const {test}=require('node:test')
const assert=require('node:assert/strict')
const {Run}=require('../engine.js')
const tick=g=>g.step(1/60)
function game(){
  let seed=56
  return new Run(()=>{},()=>((seed=seed*16807%2147483647)/2147483647))
}
test('自动开火打碎第一只箱子，静止会被突破，结束后停止计时',()=>{
  const g=game()
  for(let i=0;i<180;i++)tick(g)
  assert.equal(g.crew,2)
  for(let i=0;i<6000;i++)tick(g)
  assert.equal(g.result,'lost')
  const time=g.t
  tick(g)
  assert.equal(g.t,time)
})
test('强化可叠加，医疗封顶，护盾仅抵挡一次',()=>{
  const g=game()
  g.hp=85
  for(const type of ['rate','rate','power','spread','shield','med']){
    const box=g.spawn('box',720)
    box.type=type
    g.destroy(box)
  }
  assert.equal(g.hp,100)
  g.damage(25)
  assert.equal(g.hp,100)
  assert.equal(g.shield,false)
  for(let i=0;i<30;i++)tick(g)
  g.damage(25)
  assert.equal(g.hp,75)
  assert.equal(g.rate,2)
  assert.equal(g.power,1)
  assert.equal(g.shots.length,15)
})
test('方向键和指针移动都不能驶离公路',()=>{
  const g=game()
  for(let i=0;i<60;i++)g.step(1/60,-1)
  assert.equal(g.x,412)
  for(let i=0;i<60;i++)g.step(1/60,0,1800)
  assert.equal(g.x,1028)
})
test('冲撞前有预警，原地不动扣血',()=>{
  const g=game()
  g.t=150
  let warning=0
  for(let i=0;i<540;i++){
    tick(g)
    if(g.boss.state==='warn')warning++
  }
  assert.ok(warning>=80)
  assert.equal(g.hp,75)
})
test('全程左右扫射，首领预警时躲避，可以通关',()=>{
  const g=game()
  let target=720
  for(let i=0;i<12000&&!g.result;i++){
    if(i%20===0){
      const b=g.boss
      target=b?b.x:720+290*Math.sin(g.t*2)
      if(b&&['dash','warn'].includes(b.state))target+=b.x>720?-200:200
    }
    g.step(1/60,0,target)
    assert.ok(g.crew<=9)
  }
  assert.equal(g.result,'won')
  assert.ok(g.t>150&&g.t<200)
  assert.ok(g.kills>400)
})

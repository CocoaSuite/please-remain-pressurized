import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,spawn,act,cell,grid,tick,near,center,consoleAt} from '../src/station.js'
function start(){
  const s=fresh()
  spawn(s,1);spawn(s,2)
  return s
}
const use={op:'use'}, build={op:'build',dir:0,type:'Solar'}
function walk(s,x,y,n){
  for(let i=0;i<n;i++)tick(s,{1:{x,y}},.05)
}
test('walk to reactor, simultaneous repairs pay once',()=>{
  const s=start()
  assert.equal(grid(s).supply,0)
  walk(s,-1,0,47)
  assert.equal(near(s,s.crew[1]).label,'Replace fuse')
  s.crew[2]={...s.crew[1]}
  act(s,1,use);act(s,2,use)
  assert.equal(s.repairs,1)
  assert.equal(s.plates,8)
  assert.equal(grid(s).supply,20)
})
test('overlapping orders consume materials once and survive serialization',()=>{
  const s=start()
  act(s,1,build);act(s,2,build)
  assert.equal(s.plates,2)
  assert.deepEqual(JSON.parse(JSON.stringify(s)),s)
  assert.equal(Object.keys(s.rooms).length,7)
})
test('closed hatch blocks movement and gas, opening admits air and crew',()=>{
  const s=start()
  act(s,1,build)
  const room=s.rooms['1,-1']
  walk(s,0,-1,25)
  assert.equal(cell(s.crew[1]),'1,0')
  assert.equal(room.air,0)
  act(s,1,use)
  walk(s,0,-1,19)
  assert.equal(cell(s.crew[1]),'1,-1')
  assert.ok(room.air>0&&room.air<100)
  walk(s,-1,0,7)
  act(s,1,use)
  assert.equal(room.online,true)
  assert.equal(grid(s).supply,12)
  act(s,1,{...build,type:'Quarters'})
  assert.ok(s.rooms['1,-2'])
})
test('reject invalid plans, unaffordable and occupied positions',()=>{
  const s=start()
  for(const type of ['constructor','__proto__','Reactor'])act(s,1,{...build,type})
  act(s,1,{...build,dir:1})
  assert.equal(s.plates,6)
  s.plates=0
  act(s,2,build)
  assert.equal(Object.keys(s.rooms).length,6)
})
test('battery drains, cargo requires power and respects cooldown',()=>{
  const s=start()
  walk(s,0,0,1100)
  assert.equal(grid(s).powered,false)
  const cargo=s.rooms['0,1']
  s.crew[1]={...center(cargo),x:consoleAt(cargo).x}
  act(s,1,use)
  assert.equal(s.plates,6)
  s.rooms['0,0'].fault=false
  act(s,1,use);act(s,1,use)
  assert.equal(s.plates,9)
})

export const W=288, H=216
export const plans={
  Cargo:{cost:3,load:2,job:'Salvage plates'},
  Solar:{cost:4,load:-12,job:'Connect array'},
  Oxygen:{cost:4,load:4,job:'Connect scrubber'},
  Quarters:{cost:2,load:2,job:'Connect bunks'},
  Command:{load:3}, Reactor:{load:-20}, Airlock:{load:2}
}
export const dirs=[[0,-1],[1,0],[0,1],[-1,0]]
export const key=(x,y)=>x+','+y
export const edge=(a,b)=>[a,b].sort().join('/')
export const cell=p=>key(Math.floor(p.x/W),Math.floor(p.y/H))
export const center=r=>({x:r.x*W+W/2,y:r.y*H+H/2})
export const consoleAt=r=>({x:center(r).x-55,y:r.y*H+51})
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
function room(x,y,type,online=true){
  return {x,y,type,online,air:online?100:0,cool:0,fault:false}
}
export function fresh(){
  const s={version:1,rooms:{},doors:{},crew:{},plates:6,time:0,repairs:0,next:90,charge:100}
  ;['Reactor','Command','Oxygen','Cargo','Airlock','Quarters'].forEach((t,i)=>{
    const x=i%3,y=Math.floor(i/3)
    s.rooms[key(x,y)]=room(x,y,t)
    if(x)s.doors[edge(key(x-1,y),key(x,y))]=true
    if(y)s.doors[edge(key(x,y-1),key(x,y))]=true
  })
  s.rooms['0,0'].fault=true
  return s
}
export function spawn(s,id){
  s.crew[id]={...center(s.rooms['1,0']),hp:100,face:1}
}
export function grid(s){
  let supply=0,load=0
  for(const r of Object.values(s.rooms)){
    if(!r.online||r.fault)continue
    const n=plans[r.type].load
    if(n<0)supply-=n
    else load+=n
  }
  return {supply,load,powered:supply>=load||s.charge>0}
}
export function ports(s,r){
  const c=center(r),a=key(r.x,r.y)
  return dirs.map(([dx,dy],i)=>{
    const x=r.x+dx,y=r.y+dy,b=key(x,y)
    return {i,x:c.x+dx*W/2,y:c.y+dy*H/2,b,door:edge(a,b),target:[x,y]}
  })
}
export function near(s,p){
  const r=s.rooms[cell(p)]
  const list=ports(s,r).filter(t=>s.rooms[t.b]).map(t=>({...t,label:s.doors[t.door]?'Seal door':'Open door'}))
  let label=!r.online?'Connect '+r.type:r.fault?'Replace fuse':r.type==='Cargo'?(r.cool>0?'Delivery in '+Math.ceil(r.cool)+'s':'Collect 3 plates'):r.type==='Command'?(r.cool>0?'Diagnostic in '+Math.ceil(r.cool)+'s':'Run diagnostic +1'):null
  if(label)list.push({...consoleAt(r),label})
  return list.filter(t=>distance(t,p)<68).sort((a,b)=>distance(a,p)-distance(b,p))[0]
}
export function act(s,id,cmd){
  const p=s.crew[id]
  if(!p||!cmd)return
  const r=s.rooms[cell(p)]
  if(cmd.op==='build'){
    const plan=Object.hasOwn(plans,cmd.type)&&plans[cmd.type]
    const t=ports(s,r).find(t=>t.i===cmd.dir)
    if(!t||s.rooms[t.b]||!r.online||!plan?.cost||s.plates<plan.cost)return
    s.plates-=plan.cost
    s.rooms[t.b]=room(...t.target,cmd.type,false)
    s.doors[t.door]=false
    return
  }
  if(cmd.op!=='use')return
  const t=near(s,p)
  if(!t)return
  if(t.door){
    if(s.doors[t.door]&&Object.values(s.crew).some(q=>distance(t,q)<20))return
    s.doors[t.door]=!s.doors[t.door]
  }else if(!r.online)r.online=true
  else if(r.fault){r.fault=false;s.plates+=2;s.repairs++}
  else if(r.type==='Cargo'&&r.cool<=0&&grid(s).powered){r.cool=60;s.plates+=3}
  else if(r.type==='Command'&&r.cool<=0&&grid(s).powered){r.cool=120;s.plates++}
}
function valid(s,x,y){
  const a=cell({x,y}),r=s.rooms[a]
  if(!r)return false
  const c=center(r),dx=Math.abs(c.x-x),dy=Math.abs(c.y-y)
  if(Math.abs(c.x-x-55)<35&&y-r.y*H<78)return false
  if(dx<W/2-21&&dy<H/2-21)return true
  return ports(s,r).some(t=>s.doors[t.door]&&Math.abs(t.x-x)<22&&Math.abs(t.y-y)<22)
}
export function tick(s,inputs,dt){
  s.time+=dt
  const rooms=Object.values(s.rooms)
  if(s.time>=s.next){
    s.next+=90
    const pool=rooms.filter(r=>r.online&&!r.fault)
    if(pool.length)pool[Math.floor(Math.random()*pool.length)].fault=true
  }
  const {supply,load,powered}=grid(s)
  s.charge=Math.max(0,Math.min(100,s.charge+dt*(supply>=load?2:-2)))
  const air={}
  for(const [a,r] of Object.entries(s.rooms)){
    r.cool=Math.max(0,r.cool-dt)
    air[a]=powered&&r.online&&!r.fault&&r.type==='Oxygen'?18:-0.55
  }
  for(const [door,open] of Object.entries(s.doors)){
    if(!open)continue
    const [a,b]=door.split('/'), flow=(s.rooms[a].air-s.rooms[b].air)*0.45
    air[a]-=flow;air[b]+=flow
  }
  for(const a in air)s.rooms[a].air=Math.max(0,Math.min(100,s.rooms[a].air+dt*air[a]))
  for(const [id,p] of Object.entries(s.crew)){
    const input=inputs[id]||{}
    const x=Math.sign(Number(input.x)||0),y=Math.sign(Number(input.y)||0)
    const v=dt*145/Math.max(1,Math.hypot(x,y))
    if(x)p.face=x
    if(valid(s,p.x+x*v,p.y))p.x+=x*v
    if(valid(s,p.x,p.y+y*v))p.y+=y*v
    p.hp=Math.min(100,p.hp+dt*(s.rooms[cell(p)].air<25?-5:2))
    if(p.hp<=0)spawn(s,id)
  }
}

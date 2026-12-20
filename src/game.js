import {fresh,spawn,grid,near,cell,act,tick,plans,ports} from './station.js'
import {renderer} from './view.js'
import {connect} from './link.js'
const $=id=>document.getElementById(id)
const canvas=document.querySelector('canvas'),draw=renderer(canvas)
const dialog=document.querySelector('dialog'),slot='prp.station.v1'
let s=fresh(),id='1',zoom=1,guest,pending,serial=1
const peers=new Map(),inputs={},keys=new Set()
function notify(msg){$('notice').textContent=msg}
try{
  const saved=JSON.parse(localStorage.getItem(slot))
  if(saved?.version===1&&saved.rooms['1,0'])s=saved
}catch{notify('Save unavailable')}
spawn(s,id)
function save(){
  if(guest)return
  try{
    localStorage.setItem(slot,JSON.stringify({...s,crew:{}}))
    notify('Saved locally')
  }catch{notify('Storage unavailable')}
}
$('save').onclick=save
window.addEventListener('pagehide',save)
setInterval(save,15000)
function request(cmd){
  if(guest)guest.send(cmd)
  else act(s,id,cmd)
}
function use(){request({op:'use'})}
$('use').onclick=use
$('minus').onclick=()=>zoom=Math.max(.5,zoom-.2)
$('plus').onclick=()=>zoom=Math.min(2,zoom+.2)
onkeydown=e=>{
  if(dialog.open)return
  const k=e.key.toLowerCase()
  if(k==='e'&&!e.repeat)use()
  keys.add(k)
}
onkeyup=e=>keys.delete(e.key.toLowerCase())
onblur=()=>keys.clear()
let origin,stick={}
canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId)
  origin={x:e.clientX,y:e.clientY}
}
canvas.onpointermove=e=>{
  if(!origin)return
  const axis=d=>Math.abs(d)>10?Math.sign(d):0
  stick={x:axis(e.clientX-origin.x),y:axis(e.clientY-origin.y)}
}
canvas.onlostpointercapture=()=>{stick={};origin=null}
for(const [type,plan] of Object.entries(plans)){
  if(plan.cost)$('type').add(new Option(type+' · '+plan.cost+' plates',type))
}
const buttons=['North','East','South','West'].map((name,dir)=>{
  const b=document.createElement('button')
  b.textContent=name
  b.onclick=()=>request({op:'build',dir,type:$('type').value})
  $('ports').append(b)
  return b
})
function ui(){
  const p=s.crew[id]
  if(!p)return
  const r=s.rooms[cell(p)],g=grid(s),target=near(s,p)
  $('room').textContent=r.type
  $('mode').textContent=guest?'GUEST':peers.size?'HOST · '+(peers.size+1):'SOLO'
  $('prompt').textContent=target?'[E] '+target.label:''
  const stats={'Grid':Number(g.supply)+' / '+Number(g.load)+' kW','Battery':Math.floor(s.charge)+'%','Air':Math.round(r.air)+'%','Health':Math.ceil(p.hp),'Plates':Number(s.plates),'Repairs':Number(s.repairs)}
  $('stats').innerHTML=Object.entries(stats).map(([k,v])=>'<div>'+k+'<strong>'+v+'</strong></div>').join('')
  const rooms=Object.values(s.rooms),fault=rooms.find(t=>t.fault),built=rooms.find(t=>!t.online)
  $('job').textContent=fault?'Replace fuse in '+fault.type+' ('+fault.x+', '+fault.y+'). Approach its upper console and press E. +2 plates.':
    built?'Open the hatch with E, step inside '+built.type+' and connect its console.':
    'Expand from an outer wall. Collect fresh plates at Cargo. Next inspection in '+Math.ceil(s.next-s.time)+'s.'
  const plan=plans[$('type').value]
  for(const t of ports(s,r))buttons[t.i].disabled=!!s.rooms[t.b]||!r.online||plan.cost>s.plates
  $('info').textContent='Sector '+cell(p)+' · '+(plan.load<0?'Supplies ':'Draws ')+Math.abs(plan.load)+' kW. Choose a free wall to build. New rooms start with no air.'
}
$('network').onclick=()=>{keys.clear();dialog.showModal()}
const status=msg=>$('status').textContent=msg
$('copy').onclick=async()=>{
  $('output').select()
  try{await navigator.clipboard.writeText($('output').value)}catch{status('Copy the selected code manually.')}
}
$('leave').onclick=()=>{
  pending?.close()
  guest?.close()
  for(const link of peers.values())link.close()
  dialog.close()
}
async function pair(join){
  const offer=$('input').value.trim()
  if(guest||peers.size>=7||(join&&(!offer||peers.size)))return status('Check invite or disconnect existing crew first.')
  pending?.close()
  $('host').disabled=$('join').disabled=true
  const pid=String(++serial)
  let link
  try{
    link=await connect(join?offer:null,dc=>{
      pending=null
      if(join){
        save();guest=dc;$('save').disabled=true
      }else{
        peers.set(pid,dc);spawn(s,pid)
      }
      $('input').value=$('output').value=''
      status('Connected');notify('Crew linked');dialog.close()
    },msg=>{
      if(join){
        if(msg.state&&msg.state.crew[msg.id]){s=msg.state;id=msg.id}
      }else if(peers.has(pid)){
        if(msg.op==='move')inputs[pid]={x:msg.x,y:msg.y,at:Date.now()}
        else act(s,pid,msg)
      }
    },()=>{
      if(link===pending)pending=null
      if(guest&&guest===link)location.reload()
      if(peers.delete(pid)){delete s.crew[pid];delete inputs[pid]}
      status('Link closed. Create a fresh invitation to retry.')
      notify('Link closed')
    },status)
    pending=link
    $('output').value=link.code
    status(join?'Send your reply to the host.':'Send this invite, then paste their reply above.')
  }catch{status('Unable to negotiate. Check the code and network.')}
  finally{$('host').disabled=$('join').disabled=false}
}
$('host').onclick=()=>pair(false)
$('join').onclick=()=>pair(true)
$('accept').onclick=async()=>{
  try{
    if(!pending)return status('Create an invite first.')
    await pending.accept($('input').value.trim())
    status('Connecting…')
  }catch{status('Invalid reply. Check the code.')}
}
setInterval(()=>{
  const move={op:'move',x:stick.x||keys.has('d')-keys.has('a'),y:stick.y||keys.has('s')-keys.has('w')}
  if(guest)guest.send(move)
  else{
    inputs[id]=move
    for(const [pid,link] of peers){
      if(Date.now()-inputs[pid]?.at>400)delete inputs[pid]
      link.send({id:pid,state:s})
    }
    tick(s,inputs,.05)
  }
  ui()
},50)
function frame(){draw(s,id,zoom);requestAnimationFrame(frame)}
frame()

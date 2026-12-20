import {W,H,ports,grid} from './station.js'
const palette={Reactor:'#f39a50',Command:'#91b4ff',Oxygen:'#54dac9',Airlock:'#ead16d',Quarters:'#b99ade',Solar:'#f1ba52',Cargo:'#9ac485'}
export function renderer(canvas){
  const c=canvas.getContext('2d')
  function rect(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
  function label(msg,x,y,color,size=10){
    c.fillStyle=color;c.font='bold '+size+'px monospace';c.textAlign='center';c.fillText(msg,x,y)
  }
  function panel(x,y,w,h,body,trim='#737f8c'){
    rect(x-2,y-2,w+4,h+6,'#0c111b')
    rect(x,y,w,h,body);rect(x,y,w,3,trim);rect(x,y+h-4,w,4,'#1c2330')
  }
  function machine(r,lamp){
    const color=palette[r.type]
    for(const x of [165,220]){
      panel(x,17,49,42,'#424d5c')
      for(let j=0;j<4;j++)rect(x+5,23+j*7,39,4,'#222a35')
      for(let j=0;j<3;j++)rect(x+6+13*j,49,8,3,j?color:lamp)
      for(let j=0;j<2;j++){
        rect(x+10+17*j,59,9,16,'#111821')
        rect(x+12+17*j,59,4,14,'#5c6872')
      }
    }
    c.save();c.translate(-55,0)
    panel(109,16,70,53,'#495665')
    rect(115,22,58,35,'#0c1721')
    if(r.type==='Reactor'||r.type==='Oxygen'){
      for(let j=0;j<3;j++){
        panel(121+j*17,25,12,31,'#33414e')
        rect(123+j*17,29,8,21,lamp);rect(125+j*17,29,2,21,'#ffffff66')
      }
    }else{
      for(let j=0;j<7;j++)rect(120+j*7,49-(j*11%21),4,3+j*11%21,lamp)
    }
    rect(118,60,32,3,'#222936');rect(158,60,13,3,lamp)
    if(r.fault||!r.online)label(r.fault?'! FUSE':'LINK',144,87,lamp,12)
    c.restore()
  }
  function drawRoom(s,r,powered){
    c.save();c.translate(r.x*W,r.y*H)
    const color=palette[r.type],lamp=r.fault?'#ff634e':!r.online?'#ffd66c':powered?color:'#35414b'
    rect(0,0,W,H,'#0c121c')
    panel(3,3,W-6,H-6,'#4e5968')
    rect(11,11,W-22,H-22,'#171f2b')
    for(let i=0;i<11;i++)for(let j=0;j<8;j++){
      const x=12+i*24,y=12+j*24
      rect(x,y,23,23,(i+j)%3?'#303a47':'#333e4b')
      rect(x,y,23,1,'#46505b');rect(x+2,y+2,2,2,'#192230')
      if(i===2||i===8)for(let k=0;k<5;k++)rect(x+7,y+2+k*4,9,2,'#222b36')
    }
    rect(16,190,64,4,color);rect(208,190,64,4,color)
    label(r.type.toUpperCase(),144,162,'#a8b6c5',14)
    label(Math.round(r.air)+'% AIR',144,177,r.air<40?'#ff8979':color)
    machine(r,lamp)
    for(const t of ports(s,r)){
      c.save();c.translate(t.x-r.x*W,t.y-r.y*H);c.rotate(t.i*Math.PI/2)
      if(s.rooms[t.b]){
        const open=s.doors[t.door]
        rect(-33,0,66,14,open?'#333e4b':'#141b25')
        if(!open)panel(-31,0,62,9,'#895541','#f6af5a')
        for(const x of [-39,31]){
          rect(x,0,8,17,'#171e28');rect(x+2,5,4,9,open?'#73dac1':'#ff785f')
        }
      }else for(let i=-3;i<=3;i++)rect(i*8,4,4,5,'#b79b5e')
      c.restore()
    }
    if(!powered||!r.online)rect(0,0,W,H,'#03081577')
    const glow=c.createRadialGradient(89,43,2,89,43,113)
    glow.addColorStop(0,lamp+'59');glow.addColorStop(1,lamp+'00')
    rect(0,0,268,160,glow)
    c.restore()
  }
  return (s,id,zoom)=>{
    const w=canvas.width=canvas.clientWidth,h=canvas.height=canvas.clientHeight
    rect(0,0,w,h,'#080d17')
    for(let i=0;i<w*h/1700;i++)rect((i*907.3)%w,(i*i*31.7)%h,i%9?1:2,2,i%5?'#374459':'#94aec8')
    const me=s.crew[id]
    if(!me)return
    const scale=Math.min(1.6,Math.max(.7,Math.min(w/955,h/550)))*zoom
    const x=Math.abs(me.x-W*1.5)<W*1.5&&w/scale>=W*3?W*1.5:me.x
    const y=me.y>=0&&me.y<H*2&&h/scale>=H*2?H:me.y
    c.translate(Math.round(w/2-x*scale),Math.round(h/2-y*scale));c.scale(scale,scale)
    const {powered}=grid(s)
    for(const r of Object.values(s.rooms))drawRoom(s,r,powered)
    for(const [key,p] of Object.entries(s.crew)){
      const color=key===id?'#ffd070':'#7de1de'
      c.save();c.translate(Math.round(p.x),Math.round(p.y))
      label(key===id?'YOU':'P'+key,0,-24,color)
      c.scale(p.face,1)
      rect(-14,12,28,6,'#111927')
      for(const x of [-9,2])panel(x,6,7,9,'#3b4453')
      panel(-10,-5,20,16,color);rect(-5,-1,10,7,'#3a5262')
      for(const x of [-14,10])panel(x,-3,4,11,color)
      panel(-11,-18,22,16,'#e1e5df','#ffffff')
      rect(-7,-15,18,10,'#152438');rect(-3,-14,12,4,'#6bb3c4');rect(2,-14,5,2,'#d7fafd')
      c.restore()
    }
  }
}

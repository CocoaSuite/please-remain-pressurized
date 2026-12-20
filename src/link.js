// One ordered data channel per guest. Signaling is exchanged out of band.
export async function connect(offer,onOpen,onMessage,onClose,status){
  const peer=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]})
  let channel,closed=false
  function close(){
    if(closed)return
    closed=true
    peer.close()
    onClose()
  }
  function bind(dc){
    channel=dc
    dc.onopen=()=>onOpen(link)
    dc.onclose=close
    dc.onmessage=e=>{
      try{onMessage(JSON.parse(e.data))}catch{close()}
    }
  }
  const link={close,accept:code=>peer.setRemoteDescription(JSON.parse(atob(code))),
    send:data=>{
      if(channel?.readyState==='open'&&channel.bufferedAmount<131072)channel.send(JSON.stringify(data))
    }}
  peer.onconnectionstatechange=()=>{if(peer.connectionState==='failed')close()}
  try{
    if(offer){
      peer.ondatachannel=e=>bind(e.channel)
      await link.accept(offer)
    }else bind(peer.createDataChannel('station'))
    status('Gathering network addresses…')
    await peer.setLocalDescription()
    if(peer.iceGatheringState!=='complete')await new Promise(resolve=>{
      peer.onicegatheringstatechange=()=>{if(peer.iceGatheringState==='complete')resolve()}
      setTimeout(resolve,3000)
    })
    link.code=btoa(JSON.stringify(peer.localDescription))
    return link
  }catch(e){close();throw e}
}

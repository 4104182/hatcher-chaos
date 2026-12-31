// Canvas only paints the projected positions returned by Blood.
const palette=['#63ffce','#33e1fd','#659fff','#9383ff','#ffbf65','#fa80fc','#ff587b']
const sprites=palette.map(color=>{
  const c=document.createElement('canvas'),g=c.getContext('2d')
  c.width=c.height=64
  const halo=g.createRadialGradient(32,32,0,32,32,32)
  for(const [offset,opacity] of [[0,'ff'],[.11,'ff'],[.14,'ab'],[.25,'4b'],[.5,'18'],[1,'00']]) halo.addColorStop(offset,color+opacity)
  g.fillStyle=halo;g.fillRect(0,0,64,64)
  g.fillStyle='#edffff';g.beginPath();g.arc(32,32,2.4,0,7);g.fill()
  return c
})

export function sky(canvas,sim,onSelect){
  const ctx=canvas.getContext('2d',{alpha:false})
  const backdrop=document.createElement('canvas')
  let w=0,h=0,cx,cy,r,dpr,zoom=1,yaw=0,pitch=.21,drag=null,focused=-1
  const xs=new Float32Array(2000),ys=xs.slice(),zs=xs.slice()
  const tone=new Uint8Array(2000)
  const {s,xyz,tracks}=sim
  let edges=[]
  function glow(g,x,y,radius,fill){
    const fog=g.createRadialGradient(x,y,0,x,y,radius)
    fog.addColorStop(0,fill);fog.addColorStop(1,fill.slice(0,7)+'00')
    g.fillStyle=fog;g.fillRect(x-radius,y-radius,radius*2,radius*2)
  }
  function resize(){
    w=canvas.clientWidth;h=canvas.clientHeight
    dpr=Math.min(2,window.devicePixelRatio||1)
    canvas.width=backdrop.width=Math.round(w*dpr)
    canvas.height=backdrop.height=Math.round(h*dpr)
    ctx.setTransform(dpr,0,0,dpr,0,0)
    cx=w*.5;cy=h*.515;r=Math.min(w*.287,h*.375)
    const g=backdrop.getContext('2d')
    g.scale(dpr,dpr);g.fillStyle='#080f1c';g.fillRect(0,0,w,h)
    glow(g,cx-r*.65,cy-r*.2,r*2.15,'#0c999c45')
    glow(g,cx+r*.62,cy+r*.26,r*2.1,'#343c925e')
    // Fine coordinate grid and fixed background dust.
    g.fillStyle='#7fa4d51b'
    for(let i=cx%24;i<w;i+=24)for(let j=cy%24;j<h;j+=24)g.fillRect(i,j,1.15,1.15)
    for(let i=1;i<=w*h/290;i++){
      const x=(i*.61803398875%1)*w,y=(i*.33914499%1)*h
      const k=(i*157%101)/101
      g.fillStyle='rgba(134,208,255,'+(.07+k*.48)+')'
      g.fillRect(x,y,k*1.35+.3,k*1.35+.3)
      if(i%27===0)g.drawImage(sprites[i%4],x-6,y-6,12,12)
    }
  }
  function line(a,b,c,d){ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,d);ctx.stroke()}
  function drawLanes(back,time,R){
    for(let l=0;l<3;l++){
      const col=[0,2,3][l]
      ctx.strokeStyle=palette[col]
      const head=Math.floor((time*(l+2)*8+45+88*l)%256)
      for(let j=0;j<256;j++){
        const a=l*768+3*j,b=l*768+3*((j+1)%256)
        if((tracks[a+2]<0)!==back)continue
        const x=cx+R*tracks[a],y=cy+R*tracks[a+1]
        const d=(head+256-j)%256
        ctx.lineWidth=d<18?1.55:.75
        ctx.globalAlpha=(back?.34:1)*(d<38?.93-d*.018:.27)
        line(x,y,cx+R*tracks[b],cy+R*tracks[b+1])
        if(d===0||d===127||d%64===22){
          ctx.globalAlpha=back?.65:1
          const size=d===0?66:d===127?34:16
          ctx.drawImage(sprites[col],x-size/2,y-size/2,size,size)
        }
      }
    }
  }
  function draw(t){
    if(w!==canvas.clientWidth||h!==canvas.clientHeight||!w)resize()
    if(!w||!h)return
    const n=s[0],R=r*zoom
    sim.position(t,yaw,pitch)
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'
    ctx.drawImage(backdrop,0,0,w,h)
    ctx.globalCompositeOperation='lighter'
    drawLanes(true,t,R)
    // Neighbours on the Fibonacci sphere tend to be Fibonacci offsets apart.
    if(edges.length!==n){
      const jumps=[1,2,3,5,8,13,21,34,55,89,144]
      edges=Array.from({length:n},(_,i)=>jumps.map(j=>i+j).filter(j=>j<n))
    }
    const warn=s[26]+s[27]+s[28]
    if(warn)glow(ctx,cx,cy,R*1.7,'#c3194a'+Math.floor(85*warn/n).toString(16).padStart(2,'0'))
    glow(ctx,cx-R*.45,cy-R*.25,R*.94,'#0cccd32a')
    glow(ctx,cx+R*.42,cy+R*.21,R*.97,'#2e5dfa2d')
    for(let i=0;i<n;i++){
      const a=i*3,depth=xyz[a+2],x=xyz[a],y=xyz[a+1]
      const perspective=1+depth*.095
      xs[i]=cx+x*R*perspective;ys[i]=cy+y*R*perspective;zs[i]=depth
      const band=x*.8+y*.42+.11*Math.sin(i)
      const state=s[32+i*8]
      tone[i]=state?state+3:band<-.39?0:band<.16?1:band<.67?2:3
    }
    // Local links are always culled in 3D, including on the rear surface.
    const threshold=Math.max(.157,5.85/Math.sqrt(n))
    const maxDist=threshold*threshold
    ctx.lineWidth=.68
    for(let i=0;i<n;i++){
      ctx.strokeStyle=palette[tone[i]]
      for(const j of edges[i]){
        const a=i*3,b=j*3
        const dx=xyz[a]-xyz[b],dy=xyz[a+1]-xyz[b+1],dz=zs[i]-zs[j]
        const dist=dx*dx+dy*dy+dz*dz
        if(dist>maxDist)continue
        ctx.globalAlpha=(1-dist/maxDist)*(.29+zs[i]*.20)
        line(xs[i],ys[i],xs[j],ys[j])
      }
    }
    // Draw the active connections as packets moving along bowed routes.
    for(let k=0;k<22;k++){
      const u=(k*59+22)%n,v=(u+Math.floor(n*.17)+k*13)%n
      const x=xs[u],y=ys[u],endX=xs[v],endY=ys[v]
      const midX=(x+endX)/2+(endY-y)*.34,midY=(y+endY)/2-(endX-x)*.34
      const p=(t*.24+k*.37)%1,q=1-p
      ctx.globalAlpha=.13;ctx.strokeStyle=palette[tone[u]];ctx.lineWidth=.85
      ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(midX,midY,endX,endY);ctx.stroke()
      ctx.globalAlpha=.82
      ctx.drawImage(sprites[tone[u]],x*q*q+2*p*q*midX+p*p*endX-8,y*q*q+2*p*q*midY+p*p*endY-8,16,16)
    }
    for(let i=0;i<n;i++){
      const depth=zs[i],key=tone[i]
      const pulse=1+.14*Math.sin(t*2.3+i*34.8)
      const size=(i%37===0?42:i%9===0?26:15)*(1+depth*.36)*pulse*(n>1400?.8:1)*(key>3?1.35:1)*Math.min(1,.48+R/300)
      ctx.globalAlpha=Math.min(1,.7+depth*.43+(key>3?.3:0))
      ctx.drawImage(sprites[key],xs[i]-size/2,ys[i]-size/2,size,size)
    }
    drawLanes(false,t,R)
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over'
    if(focused>=0&&focused<n){
      ctx.beginPath();ctx.arc(xs[focused],ys[focused],10,0,Math.PI*2);ctx.strokeStyle='white';ctx.lineWidth=1.5;ctx.stroke()
    }
  }
  canvas.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,yaw,pitch};canvas.setPointerCapture(e.pointerId)}
  canvas.onpointermove=e=>{
    if(!drag)return
    yaw=drag.yaw+(e.clientX-drag.x)/130
    pitch=Math.max(-1.3,Math.min(1.3,drag.pitch-(e.clientY-drag.y)/130))
  }
  canvas.onpointercancel=()=>{drag=null}
  canvas.onpointerup=e=>{
    if(drag&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6){
      const rect=canvas.getBoundingClientRect()
      let best=18;focused=-1
      for(let i=0;i<s[0];i++){
        const d=Math.hypot(e.clientX-rect.left-xs[i],e.clientY-rect.top-ys[i])
        if(d<best){best=d;focused=i}
      }
      onSelect(focused)
    }
    drag=null
  }
  return {draw,unselect:()=>{focused=-1},zoom(delta){if(delta===0){yaw=0;pitch=.21;zoom=1}else zoom=Math.min(2.5,Math.max(.5,zoom+delta))}}
}

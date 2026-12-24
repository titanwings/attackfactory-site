import * as T from './vendor/three.module.min.js'

const pi = Math.PI
function billet(w,h,d,corner,bevel){
 const verts=[],normal=[],idx=[]
 const seg=14,bs=6,n=(seg+1)*4
 for(let j=0;j<=bs*2+1;j++){
  const above=j>bs, beta=(j-(above?bs+1:bs))*pi/(2*bs)
  const r=corner-bevel*(1-Math.cos(beta)),y=(above?1:-1)*(h*.5-bevel)+bevel*Math.sin(beta)
  for(let k=0;k<4;k++)for(let i=0;i<=seg;i++){
   let a=(k+i/seg)*pi/2,cos=Math.cos(a),sin=Math.sin(a)
   let x=((k===0||k===3)?1:-1)*(w/2-corner)+r*cos,z=(k<2?1:-1)*(d/2-corner)+r*sin
   verts.push(x,y,z);normal.push(cos*Math.cos(beta),Math.sin(beta),sin*Math.cos(beta))
   const m=k*(seg+1)+i,v=j*n+m,l=j*n+(m+1)%n
   if(j)idx.push(v-n,v,l,l,l-n,v-n)
  }
 }
 const top=(bs*2+1)*n
 for(let j=1;j<n-1;j++)idx.push(0,j,j+1,top,top+j+1,top+j)
 let o=new T.BufferGeometry()
 o.setAttribute('position',new T.Float32BufferAttribute(verts,3));o.setAttribute('normal',new T.Float32BufferAttribute(normal,3));o.setIndex(idx);return o
}

// Rolled edges, brushed fittings and ink layers follow the physical case in the film.
const ink = '#24272a', cream = '#d3d3cf', orange = '#f53912', cobalt = '#2644b7'
const clamp = x => Math.max(0, Math.min(1, x))
function ramp(x,a,b) {
  const q = clamp((x-a)/(b-a))
  return q*q*(3-2*q)
}
function group(parent,x=0,y=0,z=0) {
  const g = new T.Group()
  g.position.set(x,y,z)
  parent.add(g)
  return g
}

export async function sceneFor(canvas) {
  const renderer = new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'})
  renderer.setClearColor(0,0)
  renderer.toneMapping = T.NeutralToneMapping
  const scene = new T.Scene(), camera = new T.PerspectiveCamera(33,1,.2,60)
  const rig = group(scene), body = group(rig), lid = group(rig), board = group(body,0,.134,0)
  const solids = new Map(), surfaces = new Map()
  const metal = new T.MeshStandardMaterial({color:'#dadce0',metalness:.86,roughness:.24})
  const brass = new T.MeshStandardMaterial({color:'#e5be75',metalness:.76,roughness:.36})
  const led = new T.MeshStandardMaterial({color:'#ff4c17',emissive:'#fa3400',emissiveIntensity:1.6})
  function mat(c) {
    if(typeof c!=='string')return c
    if(!surfaces.has(c))surfaces.set(c,new T.MeshStandardMaterial({color:c,roughness:.51,metalness:.07}))
    return surfaces.get(c)
  }
  function add(g,geo,c,x,y,z) {
    const m = new T.Mesh(geo,mat(c))
    m.position.set(x,y,z)
    g.add(m)
    return m
  }
  function slab(g,w,h,d,r,b,c,x=0,y=0,z=0) {
    const key = [w,h,d,r,b].join()
    if(!solids.has(key))solids.set(key,billet(w,h,d,r,b))
    return add(g,solids.get(key),c,x,y,z)
  }
  const circle = new T.CylinderGeometry(1,1,1,32)
  function pin(g,r,h,c,x,y,z) {
    const m=add(g,circle,c,x,y,z)
    m.scale.set(r,h,r)
    return m
  }
  function screw(g,x,y,z,r) {
    pin(g,r*1.25,.008,'#4a4b49',x,y,z)
    pin(g,r*1.11,.012,metal,x,y+.004,z)
    pin(g,r*.91,.015,'#929697',x,y+.006,z)
    const slot=slab(g,r*1.36,.006,r*.24,.006,.002,'#25282a',x,y+.015,z)
    slot.rotation.y=x*z*.73 + x*.47
  }
  function print(g,w,h,x,y,z,draw,side=false,width=1024) {
    const surf=document.createElement('canvas')
    surf.width=width
    surf.height=Math.max(12,Math.round(width*h/w))
    const ctx=surf.getContext('2d')
    draw(ctx,surf.width,surf.height)
    const map=new T.CanvasTexture(surf)
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
    const material=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false})
    const plane=add(g,new T.PlaneGeometry(w,h),material,x,y,z)
    if(!side) plane.rotation.x=-pi/2
    return plane
  }
  function shadow(g,x,y,z,w,d,r,softness,opacity) {
    const pad=softness*3, W=w+pad*2, D=d+pad*2
    return print(g,W,D,x,y,z,(c,a,b)=>{
      const k=a/W
      c.fillStyle='#141209'
      c.shadowOffsetX=2*a
      c.shadowBlur=k*softness*1.35
      c.shadowColor='#171711'
      c.globalAlpha=opacity
      c.beginPath()
      c.roundRect(k*pad-2*a,k*pad,w*k,d*k,r*k)
      c.fill()
    },false,512)
  }
  function light(x,y,z,c,strength) {
    const lamp=new T.DirectionalLight(c,strength)
    lamp.position.set(x,y,z)
    scene.add(lamp)
  }
  light(-4.1,8,4.4,'#fffaf2',1.75)
  light(5,1,2,'#d2dfff',.53)
  light(1,4,-6,'#f2f5ff',1.21)
  scene.add(new T.HemisphereLight('#fffef9','#dad5cc',1.13))
  // Broad studio reflections on the screws and the copper edge contacts.
  const room=new T.Scene()
  room.background=new T.Color('#777875')
  for(const [x,y,z,w,h,q] of [[-5,3,0,5,12,4],[1,7,1,7,6,3.6],[1,1,7,16,2,1.9],[5,2,-2,2,9,5],[0,-6,0,16,16,.23],[4,-.8,3,3,5,.015],[-5,0,-6,8,3,4.8]]) {
    const wall=add(room,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(q,q,q)}),x,y,z)
    wall.lookAt(0,0,0)
  }
  const pm=new T.PMREMGenerator(renderer)
  scene.environment=pm.fromScene(room,.015,.1,30,{size:64}).texture
  scene.environmentIntensity=.45
  pm.dispose()
  await Promise.all(['510 160px AFTitle','600 32px AFMono','620 72px AFBody'].map(font=>document.fonts.load(font)))
  const floor=group(rig,0,-.77,0)
  shadow(floor,.40,0,-.11,4.29,3.25,.44,.37,.224)
  shadow(floor,.36,.005,.11,3.87,3.13,.5,.18,.24)
  // The single case carries the two agent interfaces and a recessed orange seam.
  slab(body,4.21,.14,3.32,.28,.055,'#161817',0,-.385)
  slab(body,4.42,.38,3.54,.305,.065,ink,0,-.185)
  slab(body,4.28,.065,3.42,.25,.02,'#0c0e10',0,.018)
  slab(body,4.41,.127,3.535,.29,.021,orange,0,.074)
  slab(body,4.23,.014,3.38,.24,.005,'#111313',0,.136)
  slab(lid,4.44,.282,3.56,.31,.073,cream,0,.31)
  slab(lid,4.32,.061,3.47,.26,.02,'#b4b4ad',0,.175)
  slab(lid,4.26,.038,3.42,.245,.016,'#d2d2cd',0,.452)
  for(const x of [-1,1])for(const z of [-1,1])screw(lid,x*1.924,.47,z*1.48,.071)
  print(lid,3.36,2.89,0,.474,0,(c,w,h)=>{
    c.fillStyle=ink
    c.font='500 73px AFTitle'
    c.fillText('Attack Factory',15,76)
    c.textAlign='right'
    c.font='570 35px AFMono'
    c.fillText('AF — 01',w-16,70)
    c.fillRect(16,118,w-32,3)
    c.fillText('BENCHMARK  /  CASE',w-16,h-28)
    for(let i=0;i<35;i++) c.fillRect(16+7*i,h-78,2+(i*3)%5,55-(i%4)*2)
  })
  for(let i=-1;i<=1;i++) {
    const bar=group(lid,i*.31,.473,.051-i*.425)
    bar.rotation.y=.224
    shadow(bar,.02,.002,.022,1.34,.33,.07,.044,.35)
    slab(bar,1.36,.079,.33,.072,.024,i?ink:orange,0,.04)
  }
  print(body,3.75,.212,0,-.177,1.773,(c,w,h)=>{
    c.fillStyle='#faf9f6'
    c.font='600 47px AFBody'
    c.textBaseline='middle'
    c.fillText('Harbor Runtime',4,h*.48)
    for(let i=0;i<14;i++)c.fillRect(595+i*15,8,6,h-16)
  },true)
  pin(body,.088,.013,'#090a0c',1.657,-.178,1.774).rotation.x=pi/2
  pin(body,.049,.021,led,1.657,-.178,1.78).rotation.x=pi/2
  for(const x of [-1,1]) {
    slab(body,.025,.212,1.76,.012,.004,'#101112',2.21*x,-.19,.18)
    for(let i=0;i<15;i++)slab(body,.03,.129,.05,.014,.006,brass,2.222*x,-.19,-.593+i*.11)
    for(let i=0;i<6;i++)slab(body,.025,.108,.025,.011,.006,'#080908',2.204*x,-.168,-1.28+i*.064)
  }

  // The two paths share a task. The middle pair of traces carries decisions and feedback.
  slab(board,4.17,.032,3.29,.211,.012,'#e8e7dd')
  for(const x of [-1,1])for(const z of [-1,1])screw(board,x*1.91,.016,z*1.47,.049)
  const traces=[
    {c:orange,xy:[[-1.53,-.25],[-1.53,-.84],[-1.33,-1.04],[-.5,-1.04]]},
    {c:cobalt,xy:[[-1.53,.25],[-1.53,.84],[-1.33,1.04],[-.5,1.04]]},
    {c:ink,xy:[[-.28,-.86],[-.28,-.15]]},
    {c:orange,xy:[[.28,-.15],[.28,-.86]]},
    {c:cobalt,xy:[[-.28,.2],[-.28,.86]]},
    {c:ink,xy:[[.28,.86],[.28,.15]]},
    {c:'#187665',xy:[[.57,0],[1.25,0]]}
  ]
  print(board,4,3.1,0,.018,0,(c,w,h)=>{
    c.translate(w/2,h/2)
    c.scale(w/4,h/3.1)
    c.fillStyle='#cac9bf'
    for(let ix=-17;ix<=17;ix++) for(let iz=-13;iz<=13;iz++) c.fillRect(.1*ix,.1*iz,.01,.01)
    c.lineWidth=.018
    for(const {c:color,xy} of traces){
      c.strokeStyle=color
      c.beginPath()
      for(const p of xy)c.lineTo(...p)
      c.stroke()
    }
    c.font='500 .093px AFMono'
    c.fillStyle='#293032'
    c.fillText('INPUT',-1.77,-.5)
    c.fillText('OUTPUT',1.32,-.5)
    c.lineWidth=.015
    for(const z of [-1.15,1.15]) {
      for(let i=0;i<11;i++){
        c.fillStyle=i%3?'#aba99d':'#73766d'
        c.fillRect(.875+i*.077,z,.034,.11)
      }
    }
  },false,1536)
  const signals=traces.map(({xy,c})=>{
    const path=new T.CurvePath()
    const points=xy.map(([x,z])=>new T.Vector3(x,.044,z))
    for(let j=1;j<points.length;j++)path.add(new T.LineCurve3(points[j-1],points[j]))
    const bead=pin(board,.044,.025,new T.MeshBasicMaterial({color:c}),0,0,0)
    return {path,bead}
  })
  const chips=[
    ['Task',-1.5,0,.89,'#50585e'],['Red Agent',0,-1.04,1.44,'#e53d1c'],
    ['Policy',0,1.04,1.44,cobalt],['Runtime',0,0,1.44,ink],['Evidence',1.49,0,1.04,'#106454']
  ].map(([name,x,z,w,color])=>{
    const g=group(board,x,0,z)
    shadow(board,x+.022,.02,z+.016,w+.024,.625,.09,.075,.36)
    slab(board,w+.041,.042,.618,.081,.013,'#161813',x,.041,z)
    for(let i=-2;i<=2;i++)for(const s of [-1,1])slab(board,.056,.017,.071,.008,.003,brass,x+i*.118,.038,z+s*.321)
    slab(g,w,.139,.58,.078,.028,color,0,.117)
    print(g,w-.12,.46,0,.188,0,(c,a,b)=>{
      c.font='625 '+Math.round(b*.48)+'px AFBody'
      c.textBaseline='middle'
      c.textAlign='center'
      c.fillStyle='#ffffff'
      c.fillText(name,a/2,b*.51,a*.965)
    },false,512)
    return g
  })
  // A travelling penumbra grounds the lid as it clears the circuit board.
  const shade=print(board,4.067,3.195,0,.236,0,(c,w,h)=>{
    const fade=c.createLinearGradient(0,0,0,h)
    fade.addColorStop(0,'#100e0bdd')
    fade.addColorStop(.75,'#100e0b96')
    fade.addColorStop(1,'#100e0b00')
    c.fillStyle=fade
    c.fillRect(0,0,w,h)
  },false,64)
  function draw(progress,rx,ry,time,focus=-1,frame) {
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h)return
    const pixelRatio=Math.min(window.devicePixelRatio||1,2.25,2560/Math.max(w,h))
    if(canvas.width!==Math.floor(w*pixelRatio)||canvas.height!==Math.floor(h*pixelRatio)){
      renderer.setSize(w*pixelRatio,h*pixelRatio,false)
      camera.aspect=w/h
      camera.updateProjectionMatrix()
    }
    if(frame)camera.setViewOffset(frame.width,frame.height,-frame.left,-frame.top,w,h)
    const a=ramp(progress,.16,.85),open=ramp(progress,.323,.636)
    const near=ramp(progress,.07,.54)*(1-ramp(progress,.59,.917))
    const angle=.414*(1-a)-.155*near
    const yaw=angle+ry*.16*(1-near)
    const elev=.748+.792*a-rx*.115*(1-near)
    const distance=(11.05-2.43*a-2.94*near)*Math.max(1,1.109/camera.aspect)
    camera.position.set(0,Math.sin(elev)*distance,Math.cos(elev)*distance)
    camera.up.set(-.018*(1-a)+.016*near,1,-.02)
    camera.lookAt(0,0,0)
    rig.rotation.y=yaw
    rig.position.y=.124+.054*Math.sin(time*1.4)*(1-a)-.23*a
    floor.position.y=-1.04-.127*Math.sin(time*1.4)*(1-a)
    floor.visible=a<.99
    // Move the casing past the lens on a separate arc from the slower board.
    const lift=ramp(progress,.31,.59)
    lid.position.set(.48*open,3.38*lift,1.06*lift-5.25*open*open)
    lid.rotation.x=-.12*lift+.42*open*open
    lid.rotation.y=.055*lift-.14*open
    lid.visible=open<.99
    board.visible=progress>.32
    shade.visible=open<.8
    shade.scale.y=1-.99*ramp(open,.05,.8)
    shade.position.z=-1.5975*(1-shade.scale.y)
    shade.material.opacity=.62*(1-ramp(open,.12,.8))
    if(board.visible) {
      for(const [i,{path,bead}] of signals.entries())bead.position.copy(path.getPoint((time*.61+i*.31)%1))
      for(const [index,chip] of chips.entries()) {
        const active=index===focus
        const lift=ramp(progress,.56,.72)*(1-ramp(progress,.72,.92))
        const height=lift*(index===3?.21:.094)+(active?.083:0)*ramp(progress,.8,.98)
        chip.position.y+=(height-chip.position.y)*.32
        chip.scale.setScalar(1+chip.position.y*.63)
      }
    }
    renderer.render(scene,camera)
  }
  const ray=new T.Raycaster()
  draw.hit=(x,y)=>{
    ray.setFromCamera(new T.Vector2(x*2-1,1-y*2),camera)
    return chips.findIndex(c=>ray.intersectObject(c).length>0)
  }
  return draw
}

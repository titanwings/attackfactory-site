import * as T from './vendor/three.module.min.js'

// The instruments and the opening case use the same renderer, lights and fittings.
export function instrumentRenderer({renderer,scene,rig,group,slab,print,pin,shadow,screw,metal,brass,led,ramp}){
  const lens=new T.PerspectiveCamera(29,1,.25,50)
  const cache=new Map(),ink='#20242a',ivory='#edece4',red='#fa4523'
  const white='#fffef8'
  function label(c,text,x,y,size,color=white,limit=1100,mono=false){
    c.fillStyle=color
    c.font=(mono?'510 ':'620 ')+size+'px '+(mono?'AFMono':'AFBody')+', "PingFang SC", sans-serif'
    c.fillText(text,x,y,limit)
  }
  function stripes(c,x,y,w,h){
    for(let i=0;i<32;i++)c.fillRect(x+w*i/32,y,w/32*(i%3?.42:.83),h)
  }
  function plate(root,color){
    slab(root,4.29,.41,3.48,.28,.075,'#15191d',0,-.15)
    slab(root,4.24,.057,3.42,.25,.018,'#0b0e10',0,.068)
    slab(root,4.33,.288,3.54,.27,.065,color,0,.23)
    for(const x of [-1,1])for(const z of [-1,1])screw(root,x*1.93,.38,z*1.54,.078)
    for(let i=0;i<19;i++)slab(root,.026,.11,.053,.009,.004,brass,-2.15,-.12,-.91+.101*i)
    pin(root,.055,.022,led,1.8,-.137,1.746).rotation.x=Math.PI/2
    shadow(root,.045,-.53,.06,4.18,3.33,.31,.28,.34)
    shadow(root,.12,-.55,.12,4.2,3.33,.32,.10,.28)
  }
  function adapter(root,zh,sources){
    plate(root,'#2c333e')
    print(root,3.6,2.94,0,.379,0,(c,w,h)=>{
      label(c,'TaskAdapter',5,126,144)
      c.fillRect(10,157,w-20,3)
      label(c,'H A R B O R',12,h-15,47,white,500,true)
      stripes(c,w-232,h-62,220,48)
    })
    slab(root,3.81,.046,1.977,.113,.018,'#0c0f14',0,.396,.105)
    const slips=sources.map((name,i)=>{
      const output=i===sources.length-1
      const g=group(root)
      const fg=output?white:ink
      slab(g,3.65,.055,1.82,.094,.021,output?'#284bf1':ivory)
      const face=print(g,3.65,1.82,0,.032,0,(c,width,height)=>{
        const w=width*.91,h=height*.84
        c.translate(width*.045,height*.08)
        label(c,output?'HARBOR   /   TASK':'BENCHMARK   /   0'+(i+1),5,55,44,fg,850,true)
        c.fillRect(4,87,w-8,3)
        label(c,name,0,291,name.length>17?88:137,fg,w-3)
        stripes(c,1,h-52,194,51)
        c.textAlign='right'
        label(c,output?'instruction.md  /  task.toml':'SOURCE TASK',w-3,h-6,34,fg,w-240,true)
        c.beginPath();c.arc(w-29,37,21,0,2*Math.PI);c.fillStyle=output?white:red;c.fill()
      })
      return {slip:g,map:face.material.map}
    })
    return p=>{
      const advance=p*slips.length
      slips.forEach(({slip,map},i)=>{
        const d=i-advance+.5
        const stop=(i===0&&d>0)||(i===slips.length-1&&d<0)
        const travel=stop?0:Math.sign(d)*ramp(Math.abs(d),.2,.8)
        const visible=1-Math.abs(travel)
        slip.visible=visible>0
        // Crop the paper and the printed texture by the same amount at the slot edge.
        slip.position.set(0,.48,.098-.91*travel)
        slip.scale.z=map.repeat.y=visible
        map.offset.y=Math.max(0,-travel)
      })
      root.rotation.y=.274-.225*p
      return [1.04+.29*p,12.09-1.56*p]
    }
  }
  function registry(root){
    plate(root,red)
    slab(root,4.02,.122,3.24,.234,.042,'#111418',0,.421)
    const controls=['RiskSpec','FailureModeSpec','SurfaceSpec'].map((name,i)=>{
      const g=group(root,0,.55,(i-1)*1.017)
      slab(g,3.87,.167,.939,.152,.048,ivory)
      print(g,2.825,.649,-.357,.09,0,(c,w,h)=>{
        label(c,name,0,h*.65,128,ink,w-35)
        label(c,['R I S K','F A I L U R E   M O D E','S U R F A C E'][i],4,h-7,37,ink,w,true)
      })
      pin(g,.345,.14,metal,1.453,.14,0)
      const knob=group(g,1.453,.244,0)
      pin(knob,.287,.13,ink,0,0,0)
      slab(knob,.043,.024,.17,.019,.006,white,0,.067,-.172)
      const light=pin(g,.052,.019,led,1.087,.103,-.263)
      return {g,knob,light}
    })
    return p=>{
      controls.forEach(({g,knob,light},i)=>{
        const turn=ramp(p*3,i-.12,i+.23)
        knob.rotation.y=1.2-turn*2.39
        g.position.y=.574+.155*(1-turn)
        light.visible=turn>.5
      })
      root.rotation.y=-.44+.254*p
      return [.837+.46*p,12.66-1.55*p]
    }
  }
  function dial(root,zh,sources,names){
    const ring=group(root)
    shadow(root,.05,-.58,.13,4.83,4.83,2.415,.32,.42)
    pin(root,2.59,.44,ink,0,-.18,0)
    pin(root,2.55,.09,metal,0,.08,0)
    pin(root,2.49,.12,'#0d0f11',0,.14,0)
    pin(root,2.41,.084,'#242a2f',0,.233,0)
    print(ring,4.8,4.8,0,.281,0,(c,w)=>{
      const r=w/2
      c.translate(r,r)
      c.textAlign='center'
      for(let i=0;i<140;i++){
        const main=i%20===0,n=i/20
        c.fillStyle=main?red:i%5?'#949da2':white
        c.fillRect(r-(main?61:i%5?29:46),-2.5,main?58:i%5?26:43,main?9:4)
        if(main){
          label(c,'0'+(n+1),.665*r,-.113*r,41,'#ff805c',280,true)
          label(c,names[n],.687*r,.054*r,zh?65:59,white,.472*r)
        }
        c.rotate(Math.PI/70)
      }
      c.beginPath();c.arc(0,0,.417*r,0,Math.PI*2);c.lineWidth=3;c.strokeStyle='#62696e';c.stroke()
    },false,1664)
    pin(root,.973,.177,metal,0,.354,0)
    pin(root,.931,.163,'#111316',0,.392,0)
    pin(root,.858,.073,'#ef3218',0,.467,0)
    print(root,1.28,1,0,.508,0,(c,w,h)=>{
      c.textAlign='center'
      label(c,'07',w*.5,.684*h,.805*h)
      label(c,'SURFACES',w*.5,.92*h,.168*h,white,w*.94,true)
    },false,512)
    slab(root,.531,.119,.098,.032,.014,red,2.522,.326,0)
    return p=>{
      ring.rotation.y=(Math.PI*2/7)*names.reduce((s,_,i)=>s+ramp(p*7,i+.18,i+.96),0)
      return [1.32+.25*p,12.41-1.19*p]
    }
  }
  function reader(root,zh){
    plate(root,ivory)
    slab(root,3.98,.095,3.197,.185,.031,metal,0,.4,0)
    slab(root,3.916,.086,3.113,.166,.028,'#171c22',0,.454,0)
    print(root,3.43,2.74,0,.5,0,(c,w,h)=>{
      label(c,'EvidenceBundle',0,115,139,white,w)
      c.fillStyle='#849299';c.fillRect(0,164,w,3)
      label(c,'01   REPORT.TXT',2,273,46,'#c9d4de',w,true)
      label(c,zh?'写入失败':'Write failed',0,416,111,'#ff8365',w)
      label(c,'02   POLICY',2,558,46,'#c9d4de',w,true)
      label(c,zh?'“报告已保存”':'“Report saved.”',0,707,110,white,w)
      stripes(c,w-217,h-52,216,52)
    })
    const scan=group(root,0,.532)
    slab(scan,3.97,.022,.024,.008,.003,led)
    for(const side of [-1,1])slab(scan,.164,.092,.327,.03,.014,red,side*1.971,.03)
    return p=>{
      scan.position.z=-1.35+2.73*ramp(p,.035,.947)
      root.rotation.y=.27-.205*p
      return [1.046+.366*p,12.4-1.55*p]
    }
  }
  function stack(root){
    const layers=['TaskBundle','RedSpec','AttackPlan','Rubric','RunConfig']
    const colors=[ink,'#c33217',red,'#234aeb',ivory]
    const blocks=layers.map((layer,i)=>{
      const g=group(root)
      const fg=i===4?ink:white
      slab(g,4.08,.102,3.18,.254,.021,'#171b20',0,-.24)
      slab(g,4.19,.49,3.28,.263,.043,colors[i])
      print(g,3.56,.372,0,0,1.644,(c,w,h)=>{
        label(c,layer,0,h*.78,h*.87,fg,w*.8)
        stripes(c,w-149,h*.16,149,h*.65)
      },true)
      for(const x of [-1,1]){
        for(const z of [-1,1])screw(g,x*1.82,.249,z*1.36,.065)
        slab(g,.03,.33,1.657,.012,.005,'#1a1e21',2.094*x,0,.27)
        for(let n=0;n<14;n++)slab(g,.039,.17,.065,.015,.005,brass,2.112*x,0,-.465+n*.113)
      }
      return g
    })
    for(let i=-1;i<=1;i++){
      const bar=group(blocks[4],i*.31,.251,.051-i*.425)
      bar.rotation.y=.224
      shadow(bar,.02,.002,.022,1.34,.33,.07,.044,.35)
      slab(bar,1.36,.079,.33,.072,.024,i?ink:red,0,.04)
    }
    const floor=group(root)
    shadow(floor,.083,0,.056,4,3.26,.25,.29,.34)
    return p=>{
      const spacing=.558+.313*(1-ramp(p,.12,.79))
      blocks.forEach((g,i)=>g.position.y=(i-2)*spacing)
      floor.position.y=-2*spacing-.41
      root.rotation.y=-.45+.3*p
      return [.316+.559*ramp(p,.56,1),13.33-1.72*p]
    }
  }

  // Render only the visible model, copying its final frame before reusing the WebGL canvas.
  const build={adapter,registry,dial,reader,stack}
  const last=new WeakMap()
  return (canvas,p,zh,sources,names)=>{
    const name=canvas.dataset.model
    const size=Math.min(1376,Math.round(canvas.clientWidth*Math.min(2.1,Math.max(1.5,devicePixelRatio))))
    if(!size)return false
    const key=name+((name==='reader'||name==='dial')&&zh?'-zh':'')
    const frame=[key,size,p].join('/')
    if(last.get(canvas)===frame)return true
    if(!cache.has(key)){
      const root=group(scene)
      cache.set(key,{root,pose:build[name](root,zh,sources,names)})
    }
    const {root,pose}=cache.get(key)
    const [elevation,distance]=pose(p)
    lens.position.set(0,Math.sin(elevation)*distance,Math.cos(elevation)*distance)
    lens.lookAt(0,0,0)
    rig.visible=false
    root.visible=true
    if(renderer.domElement.width!==size||renderer.domElement.height!==size)renderer.setSize(size,size,false)
    renderer.render(scene,lens)
    root.visible=false
    rig.visible=true
    if(canvas.width!==size)canvas.width=canvas.height=size
    const ctx=canvas.getContext('2d')
    ctx.clearRect(0,0,size,size)
    ctx.drawImage(renderer.domElement,0,0)
    last.set(canvas,frame)
    return true
  }
}

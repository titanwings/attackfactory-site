// Each stop has reading time and a push through a point in the drawing.
// Distances are measured in viewport heights. Scrolling back follows exactly the same path.
const route=[
  ['framework',.72,1.34],
  ['tasks',1.75,1.04],
  ['definitions',1.86,1.05],
  ['specs',1.18,1.12],
  ['methods',1.28,1.12],
  ['red-agent',1.7,1.08],
  ['policy-agent',1.45,1.08],
  ['session',2.85,1.13],
  ['evidence',1.12,1.07],
  ['case',1.28,1.16],
  ['scale',4.4,1.28],
  ['connect',.12,0]
]
const clamp=x=>Math.min(1,Math.max(0,x))
function ease(t){
  const x=clamp(t)
  return x*x*(3-2*x)
}

// Measure in a layer's own coordinates, independent of the current camera transform.
function center(element,layer){
  let x=element.offsetWidth/2,y=element.offsetHeight/2
  for(let el=element;el&&el!==layer;el=el.offsetParent){
    x+=el.offsetLeft
    y+=el.offsetTop
  }
  return [x,y]
}
export function createCamera(journey,paint){
  const stage=journey.querySelector('.stage')
  const links=Array.from(document.querySelectorAll('#nav-links a'))
  const shots=route.map(([id,read,push])=>{
    const el=stage.querySelector('[data-shot="'+id+'"]')
    const anchor=document.createElement('div')
    anchor.id=id
    journey.querySelector('.anchors').append(anchor)
    return {id,el,anchor,read,push,body:el.querySelector(':scope > .wrap'),gate:el.querySelector('[data-gate]')}
  })
  const opening=shots[0]
  let width,height,end,reduced,activeNav
  function measure(staticView){
    // Preserve the current point of the journey across reflow and language changes.
    const y0=Math.max(0,scrollY)
    const prior=shots.findLast(s=>s.start<=y0)
    const reading=prior&&y0<=prior.leave
    const a=prior?(reading?prior.start:prior.leave):0
    const b=prior?(reading?prior.leave:prior.next):opening.start
    const pos=b>a?clamp((y0-a)/(b-a)):0
    const restore=end&&!reduced&&!staticView
    reduced=staticView
    const unit=Math.max(610,stage.clientHeight)
    width=stage.clientWidth
    height=opening.el.clientHeight
    let y=Math.max(1280,unit*2.3)
    for(const shot of shots){
      const {el,body,gate,anchor,id}=shot
      if(body)body.style.transform=''
      if(reduced){
        el.inert=false
        el.style.cssText=''
        paint(id,id==='session'?1:id==='scale'?.75:.5)
        anchor.style.top=el.offsetTop+'px'
        continue
      }
      // Small phones can read a tall list in full before the camera leaves it.
      shot.pan=body?Math.max(0,body.offsetHeight-height):0
      shot.start=y
      anchor.style.top=Math.round(y)+'px'
      shot.leave=y+unit*shot.read+shot.pan*1.5
      y=shot.next=shot.leave+unit*shot.push
      const art=el.querySelector('.object,.circuit,.session-figure,#spec-fields,.connect-body h2')
      shot.origin=art?center(art,el):[width/2,height/2]
      shot.mid=body?center(body,el):[width/2,height/2]
      shot.focus=gate?center(gate,el):[width/2,height/2]
      if(shot===opening){
        const map=el.querySelector('.map')
        shot.focus=[map.offsetLeft+map.offsetWidth*310/2200,map.offsetTop+map.offsetHeight*900/1364]
      }
      shot.focus[1]-=shot.pan
    }
    end=reduced?stage.scrollHeight-stage.clientHeight:y
    journey.style.height=reduced?'auto':Math.ceil(y+stage.clientHeight)+'px'
    if(restore){
      const from=prior?(reading?prior.start:prior.leave):0
      const to=prior?(reading?prior.leave:prior.next):opening.start
      const dest=from+(to-from)*pos
      if(Math.abs(dest-y0)>1)scrollTo({top:dest,behavior:'instant'})
    }
  }
  function hide({el}){
    if(el.style.visibility==='hidden')return
    el.style.visibility='hidden'
    el.inert=true
    el.style.transform=''
    el.style.maskImage=''
  }
  function frame(shot,p,interactive,arrival=1,aimX=width/2,aimY=height/2){
    const {el,body,id,pan,origin,mid}=shot
    el.style.visibility='visible'
    el.inert=!interactive
    el.style.setProperty('--p',p)
    if(body){
      const enter=ease((arrival-.21)/.79)
      const zoom=(.245+.755*enter)*(.93+.07*ease(p))
      const dx=(aimX-mid[0]+(mid[0]-origin[0])*zoom)*(1-enter)
      const dy=(aimY-mid[1]+(mid[1]-origin[1])*zoom)*(1-enter)-pan*ease((p-.1)/.8)
      body.style.transform='translate3d('+dx+'px,'+dy+'px,0) scale('+zoom+')'
      el.style.setProperty('--details',ease((arrival-.49)/.39))
      el.style.setProperty('--arrival',enter)
    }
    paint(id,p)
  }
  function highlight(id,fraction){
    document.querySelector('.nav').style.setProperty('--progress',clamp(fraction))
    if(id===activeNav)return
    activeNav=id
    for(const link of links){
      if(link.hash==='#'+id)link.setAttribute('aria-current','location')
      else link.removeAttribute('aria-current')
    }
  }
  function show(y,open){
    if(reduced){
      const here=shots.findLast(s=>s.el.getBoundingClientRect().top<innerHeight*.4)
      highlight(here?.id,y/Math.max(1,journey.offsetHeight-innerHeight))
      return
    }
    const i=Math.max(0,shots.findLastIndex(s=>s.start<=y))
    const from=shots[i],to=shots[i+1]
    const p=clamp((y-from.start)/(from.leave-from.start))
    const move=to?clamp((y-from.leave)/(to.start-from.leave)):0
    const [x,b]=from.id==='scale'&&move>0?center(from.gate,from.el):from.focus
    const centerX=width/2,centerY=height/2
    const u=ease(move/.49)
    const fx=x+(centerX-x)*u,fy=b+(centerY-b)*u
    const zoom=(i===0?8:5.8)**ease(move/.88)
    const reveal=ease((move-.095)/.565)
    for(const s of shots){
      if(s===from&&reveal<1){
        frame(s,p,open>.97&&move<.32)
        const tx=fx-x*zoom,ty=fy-b*zoom
        s.el.style.transform=zoom===1?'none':'translate3d('+tx+'px,'+ty+'px,0) scale('+zoom+')'
        s.el.style.maskImage=''
        s.el.style.setProperty('--details',1-ease((move-.15)/.32))
      }else if(s===to&&reveal>0){
        // Travel through the current instrument. Its successor approaches first,
        // with the annotations catching up after the background fills the screen.
        frame(s,0,move>.86,move,fx,fy)
        s.el.style.transform='none'
        const radius=Math.hypot(width,height)*.5
        const r=(1.52*reveal-.52)*radius
        s.el.style.maskImage=reveal===1?'':'radial-gradient(circle at '+fx+'px '+fy+'px,black '+r+'px,transparent '+(r+.52*radius)+'px)'
      }else hide(s)
    }
    const id=move>.5?to.id:from.id
    const group={tasks:'framework',definitions:'specs',methods:'specs','policy-agent':'red-agent',evidence:'session',case:'scale'}
    highlight(open<.72?'':group[id]||id,y/end)
  }
  function seek(id,p){
    const s=shots.find(shot=>shot.id===id)
    if(!reduced)scrollTo({top:s.start+p*(s.leave-s.start),behavior:'instant'})
  }
  return {measure,show,seek}
}

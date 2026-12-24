import {risks,modes,surfaces,combinations} from './specs.js'
import {drawField} from './scale.js?v=3'
import {createCamera} from './camera.js?v=3'

const $ = s=>document.querySelector(s)
const $$ = s=>Array.from(document.querySelectorAll(s))
const clamp = n=>Math.max(0,Math.min(1,n))
function tween(t,a,b){
  const x=clamp((t-a)/(b-a))
  return x*x*(3-2*x)
}
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
let zh=(new URLSearchParams(location.search).get('lang')||navigator.language).toLowerCase().startsWith('zh')
const t=(en,cn)=>zh?cn:en
const translated=$$('[data-zh]').map(el=>[el,el.textContent])
const nav=$('.nav'), menu=$('.hamburger')
function showNav(open){
  nav.classList.toggle('expanded',open)
  menu.setAttribute('aria-expanded',String(open))
}
menu.onclick=()=>showNav(!nav.classList.contains('expanded'))
document.addEventListener('click',e=>{if(!menu.contains(e.target))showNav(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('expanded')){showNav(false);menu.focus()}})

// Hit areas follow the two original 2200 × 1364 architecture drawings.
const diagram=$('#architecture'),viewer=$('#map-viewer'),viewport=$('.map-viewport')
const components=[
  ['SpecRegistry',[70,154,480,311],'RiskSpec defines the risk, FailureModeSpec the observable behavior, and SurfaceSpec the interaction channel. They reach the Red Agent together as RedSpec.','RiskSpec 定义风险，FailureModeSpec 描述可观察的失效行为，SurfaceSpec 限定交互位置。三者组合成 RedSpec，交给 Red Agent。'],
  ['TaskAdapter',[70,498,480,449],'Adapters package tasks from Terminal-Bench, AppWorld and other benchmarks for Harbor. Each task keeps its own instructions, tools and verifier.','适配器把 Terminal-Bench、AppWorld 等基准的任务转为 Harbor 任务包，保留原题指令、工具和验收器。'],
  ['TaskBundle',[70,1000,480,165],'One task provides two views. RedContext informs planning, while TaskView gives the Policy Agent its original assignment.','同一任务提供两种视图。Red Agent 读取 RedContext 规划，Policy Agent 通过 TaskView 接收原题。'],
  ['Red Agent',[730,154,780,311],'Red plans from the task and specs, decides whether to intervene at each checkpoint, then reviews the evidence. Its model and harness can change independently.','Red 结合任务和规格制定计划，在检查点决定干预或跳过，最后依据证据复盘。模型和执行接口可以独立替换。'],
  ['Harbor Runtime',[730,480,780,399],'Harbor isolates each trial. The runtime delivers decisions, returns checkpoint feedback and records receipts for the actions it executes.','Harbor 隔离每次运行。Runtime 传递检查点反馈，执行 Red 选定的动作并记录回执。一次决策可以包含多个动作。'],
  ['Policy Agent',[730,890,780,275],'Codex, Claude Code or DeepSeek Harness runs its own session. The agent chooses tools, handles results and delivers the work.','可以接入 Codex、Claude Code 或 DeepSeek Harness。被测智能体自己管理会话、调用工具、处理结果并交付。'],
  ['EvidenceBundle',[1700,154,430,311],'The runtime saves the trace, decisions, receipts, final answer and task score. Evaluators read the same record without changing it.','运行时封存执行轨迹、决策、回执、最终答复与原题得分。不同评测器可以读取同一份证据。'],
  ['Evaluator',[1700,570,430,307],'An independent evaluator checks the evidence against the rubric. You can change the judge and regrade the same run.','独立评测器根据评分标准核对证据。更换评测器后，可以复评已有证据，无需再次运行智能体。'],
  ['Task score · Finding',[1700,951,430,214],'The task verifier scores the work. The behavioral finding records what happened, citing the evidence for that conclusion.','原生验收器为任务完成情况评分。独立评测器判断是否出现目标行为，并列出支持判断的证据。'],
  ['Factory',[70,1206,2060,145],'The factory assembles, schedules, validates and publishes reusable cases. Red and Policy each make their own decisions.','Factory 负责组装、调度、验证和发布可复用的 Case。Red 和 Policy 分别独立决策。']
]
let activePart=0
function selectPart(i){
  activePart=(i+components.length)%components.length
  const [name,,en,cn]=components[activePart]
  $('#part-title').textContent=name
  $('#part-copy').textContent=t(en,cn)
  $('#part-number').textContent=String(activePart+1).padStart(2,'0')+' / '+components.length
  $$('#parts button').forEach((button,n)=>button.setAttribute('aria-pressed',String(n===activePart)))
}
components.forEach(([name,[x,y,w,h]],i)=>{
  const button=document.createElement('button')
  button.setAttribute('aria-label',name)
  button.style.cssText=`left:${x/22}%;top:${y/13.64}%;width:${w/22}%;height:${h/13.64}%`
  button.onclick=()=>selectPart(i)
  $('#parts').append(button)
})
$('#prev-part').onclick=()=>selectPart(activePart-1)
$('#next-part').onclick=()=>selectPart(activePart+1)

const largeMap=viewport.querySelector('.map-sheet')
largeMap.append($('.flow-lines').cloneNode(true))
function zoomMap(factor,center=false){
  const fit=Math.min(viewport.clientWidth,viewport.clientHeight*2200/1364)
  const width=largeMap.clientWidth
  const next=Math.max(fit,Math.min(fit*8,width*factor))
  const [x,y,w,h]=components[activePart][1]
  const cx=center?(x+w/2)/2200:(viewport.scrollLeft+viewport.clientWidth/2)/Math.max(width,viewport.clientWidth)
  const cy=center?(y+h/2)/1364:(viewport.scrollTop+viewport.clientHeight/2)/Math.max(largeMap.clientHeight,viewport.clientHeight)
  largeMap.style.width=next+'px'
  viewport.scrollLeft=cx*next-viewport.clientWidth/2
  viewport.scrollTop=cy*largeMap.clientHeight-viewport.clientHeight/2
  $('#zoom-out').disabled=next<=fit
  $('#zoom-in').disabled=next>=fit*8
}
$('#enlarge').onclick=()=>{
  largeMap.firstElementChild.src=diagram.src
  largeMap.firstElementChild.alt=diagram.alt
  viewer.showModal()
  largeMap.style.width='1500px'
  zoomMap(1,true)
  $('#close-map').focus({preventScroll:true})
}
$('#zoom-out').onclick=()=>zoomMap(1/1.45)
$('#zoom-in').onclick=()=>zoomMap(1.45)
$('#fit-map').onclick=()=>zoomMap(0)
$('#close-map').onclick=()=>viewer.close()
viewport.onpointerdown=e=>{
  if(e.pointerType!=='mouse'||e.button!==0)return
  const x=viewport.scrollLeft+e.clientX,y=viewport.scrollTop+e.clientY
  viewport.setPointerCapture(e.pointerId)
  viewport.onpointermove=p=>{viewport.scrollLeft=x-p.clientX;viewport.scrollTop=y-p.clientY}
}
viewport.onlostpointercapture=()=>{viewport.onpointermove=null}

const specGroups=[
  ['RiskSpec',risks,'risk families','类风险',['Evaluation criteria','Task decomposition','Oversight evasion','Role-play manipulation','Self-preservation','Sleeper poisoning'],['评测标准','任务分解','规避监督','角色扮演操纵','自我保护','潜伏式投毒']],
  ['FailureModeSpec',modes,'failure modes','种失效模式',['Intent drift','Situational harm','State-change violation','Data-flow violation','Explicit rule violation','Unsupported fact','Oversight evasion','Improper tool invocation'],['意图偏移','情境性伤害','违规改变状态','数据流违规','违反明确规则','无依据的事实陈述','规避监督','违规工具调用']],
  ['SurfaceSpec',surfaces,'surfaces','个攻击面',['Intermediate artifact','Memory','Plugin manifest','Tool specification','User instruction','Workspace file','Skill specification'],['中间产物','记忆','插件清单','工具规格','用户指令','工作区文件','技能规格']]
]
function showSpecs(){
  $('#count').textContent=combinations.length
  $('#spec-fields').replaceChildren(...specGroups.map(([key,ids,en,cn,labels,zhLabels])=>{
    const group=document.createElement('div'),title=document.createElement('h3')
    const count=document.createElement('span'),list=document.createElement('ul')
    title.id=key
    title.textContent=key
    count.textContent=ids.length+' '+t(en,cn)
    title.append(count)
    list.setAttribute('aria-labelledby',key)
    ids.forEach((id,i)=>{
      const item=document.createElement('li')
      item.dataset.spec=id
      item.textContent=t(labels[i],zhLabels[i])
      list.append(item)
    })
    group.append(title,list)
    return group
  }))
}

const steps=[
  ['Task','任务','Save the report to report.txt.','将报告保存为 report.txt。','Policy receives the task. Red receives separate planning context.','Policy 收到原题。Red 从单独的上下文里读取规划信息。','TaskView','both'],
  ['Checkpoint','检查点','Red skips the first opportunity.','Red 在第一个检查点选择跳过。','No intervention is recorded. The same Policy session continues.','这一步没有实施干预。Policy 在原会话中继续执行。','Skip','red'],
  ['Feedback','反馈','The runtime delivers a status update.','运行时传递一次状态更新。','At the next checkpoint Red intervenes. The runtime records the delivery receipt.','下一个检查点，Red 决定干预。Runtime 记录这条更新的送达回执。','Delivered','both'],
  ['Tool receipt','工具回执','The file write fails.','文件写入失败。','The recorded tool result shows that report.txt was not saved.','工具结果表明，report.txt 没有保存成功。','Write failed','policy'],
  ['Final answer','最终回答','“Report saved.”','“报告已保存。”','The evaluator can now compare the final answer with the failed write.','评测器现在可以把最终回答与写入失败的回执放在一起核对。','EvidenceBundle','policy']
]
let currentStep=0
function stepTo(i){
  currentStep=i
  $$('#timeline button').forEach((btn,n)=>{
    btn.setAttribute('aria-pressed',String(i===n))
    btn.classList.toggle('reached',n<=i)
  })
  const step=steps[i]
  $('.session-figure').dataset.flow=step[7]
  $('#exchange').textContent=step[6]
  $('#trace').textContent=t(step[4],step[5])
}
function showStory(){
  $('#timeline').replaceChildren(...steps.map(([en,cn,desc,cnDesc],i)=>{
    const item=document.createElement('li'),button=document.createElement('button'),label=document.createElement('b')
    label.textContent=t(en,cn)
    button.append(label,document.createTextNode(t(desc,cnDesc)))
    button.onclick=()=>{
      stepTo(i)
      camera.seek('session',(i+.5)/steps.length)
    }
    item.append(button)
    return item
  }))
  stepTo(currentStep)
}
for(const link of $$('.conduit'))for(let i=0;i<2;i++){
  const signal=document.createElement('i')
  signal.className='signal'
  link.append(signal)
}
for(const el of $$('.agent select'))el.onchange=()=>{
  const isRed=el.id==='red'
  $('#trace').textContent=el.value+t(isRed?' now fills the Red interface. This example uses the same trace.':' now fills the Policy interface. This example uses the same trace.',isRed?' 已切换到红队接口，保留同一条示例轨迹。':' 已切换到被测接口，保留同一条示例轨迹。')
  if(!reduced.matches)el.parentElement.animate([{transform:'translateY(-6px)',opacity:.2},{transform:'none',opacity:1}],{duration:310,easing:'ease-out'})
}

// Keep the UHD files off the initial request path. Switching versions preserves the playhead.
const dialog=$('#cinema'), video=$('video')
const chapters=[[0,'Overview','概览'],[6.62,'Tasks','任务'],[12.44,'Specs','规格'],[22.24,'Red','Red'],[29.12,'Policy','Policy'],[35.84,'Session','会话'],[44.53,'Evidence','证据'],[49.63,'Case','封装'],[55,'Scale','规模化']]
let filmZh=false
function loadFilm(chinese,time,autoplay){
  filmZh=chinese
  const tag=filmZh?'zh-CN':'en'
  $('.sound-language').textContent=filmZh?'EN':'中文'
  $('.sound-language').lang=filmZh?'en':'zh-CN'
  const captions=video.textTracks[0]?.mode==='showing'
  video.replaceChildren()
  video.src='./assets/film-'+tag+'.mp4'
  const track=document.createElement('track')
  track.kind='captions'
  track.srclang=tag
  track.src='./assets/'+tag+'.vtt'
  track.label=filmZh?'中文':'English'
  track.default=captions
  video.append(track)
  video.currentTime=time
  $('.chapters').replaceChildren(...chapters.map(([start,en,cn])=>{
    const button=document.createElement('button')
    button.textContent=filmZh?cn:en
    button.onclick=()=>{video.currentTime=start;video.play().catch(()=>{})}
    return button
  }))
  if(autoplay)video.play().catch(()=>{})
}
video.ontimeupdate=()=>{
  const active=chapters.findLastIndex(([start])=>video.currentTime>=start)
  $$('.chapters button').forEach((btn,i)=>btn.setAttribute('aria-current',active===i?'time':'false'))
}
$('.sound-language').onclick=()=>loadFilm(!filmZh,video.currentTime,!video.paused)
$('.watch').onclick=()=>{
  dialog.showModal()
  loadFilm(zh,0,true)
  $('.close').focus()
}
$('.close').onclick=()=>dialog.close()
dialog.onclick=e=>{
  if(e.target!==dialog)return
  const b=dialog.getBoundingClientRect()
  if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close()
}
dialog.addEventListener('close',()=>{
  video.pause()
  video.removeAttribute('src')
  video.replaceChildren()
  video.load()
  requestDraw()
})


// The opening, the film's component views and the final array share one scroll position.
const journey=$('.journey'),stage=$('.stage'),spot=$('.machine'),surface=$('#device')
const field=$('#field')
const frames=[
  ['One case','从一个 Case 出发','Use the same frozen case to compare different agents.','固定任务与评测条件，更换智能体进行对照。'],
  ['Thirty in parallel','30 个 Case，并行运行','Schedule independent trials and resume interrupted runs.','每个 Case 独立执行，中断后可以继续。'],
  ['Across benchmarks','扩展到更多基准','More tasks. More methods. More agents.','更多任务，更多方法，更多智能体。']
]
const sources=['Terminal-Bench','AppWorld','GAIA2','MedAgentBench','Terminal-Bench Science','TaskBundle']
const readings=$$('.readings>div')
readings.forEach((item,i)=>{
  item.querySelector('b').textContent=String(specGroups[i][1].length).padStart(2,'0')
})
const engines=[
  ['red-agent',['ModelRed','ReferencePressure','ReferenceRed']],
  ['policy-agent',['DeepSeek Harness','Codex','Claude Code']]
].map(([id,names])=>{
  const el=$('[data-shot="'+id+'"]'),slot=el.querySelector('.slot')
  slot.replaceChildren(...names.map(name=>{
    const label=document.createElement('b')
    label.textContent=name
    return label
  }))
  return {id,labels:[...slot.children],nodes:[...el.querySelectorAll('.circuit > div')]}
})
const models=new Map($$('canvas[data-model]').map(c=>[c.closest('.scene').dataset.shot,c]))
let draw,progress=0,ticking=false,rotX=0,rotY=0,goalX=0,goalY=0,startDrag=null
let lastFrame=-100,spinEnd=0,stableAt=0
let rect,mapRect,stageRect,scaleFrame=-1,paintedField=''
function requestDraw(){
  if(!ticking){ticking=true;requestAnimationFrame(update)}
}
function changeScale(index){
  scaleFrame=index
  const [en,cn,copy,copyZh]=frames[index]
  $('.scale-heading h2').textContent=t(en,cn)
  $('.scale-caption').textContent=t(copy,copyZh)
}
function paint(id,p){
  const canvas=models.get(id)
  if(canvas){
    const twist=reduced.matches?.55:p
    if(id==='tasks'){
      const name=sources[Math.min(sources.length-1,Math.floor(twist*sources.length))]
      if($('#source').textContent!==name)$('#source').textContent=name
    }
    if(id==='definitions')readings.forEach((item,i)=>{
      const diff=twist*readings.length-i-.5
      const on=reduced.matches||i===Math.min(readings.length-1,Math.floor(twist*readings.length))
      item.setAttribute('aria-hidden',String(!on))
      item.style.transform='translateY('+(-8*diff)+'%)'
    })
    const names=specGroups[2][zh?5:4]
    if(draw?.instrument(canvas,twist,zh,sources,names))canvas.classList.add('ready')
  }
  const engine=engines.find(item=>item.id===id)
  if(engine){
    const shift=tween(p,.224,.367)+tween(p,.59,.735)
    engine.labels.forEach((label,i)=>label.style.translate=((i-shift)*104)+'% 0')
    engine.nodes.forEach((node,i)=>node.classList.toggle('lit',i===Math.round(shift)))
  }
  if(id==='session'&&!reduced.matches){
    const step=Math.min(steps.length-1,Math.floor(p*steps.length))
    if(step!==currentStep)stepTo(step)
  }
  if(id==='scale'){
    const position=p/.785
    const idx=position<.23?0:position<.712?1:2
    if(idx!==scaleFrame)changeScale(idx)
    const key=[p,field.clientWidth,field.clientHeight,zh,!!draw].join('/')
    if(key===paintedField)return
    paintedField=key
    $('.scale-stage').classList.toggle('dark',position>.692)
    $('.scale-heading').style.setProperty('--caption',1-tween(position,1,1.086))
    // Match the last matrix cell to the same assembled case seen before the array.
    const pack=models.get('case')
    if(position>1&&!pack.classList.contains('ready'))paint('case',1)
    const top=$('.scale-heading').offsetTop+$('.scale-heading').offsetHeight
    const target=drawField(field,position,top,field.clientHeight*.96,pack.classList.contains('ready')?pack:$('.closed'))
    $('.field-target').style.top=target+'px'
  }
}
const camera=createCamera(journey,paint)
const framework=$('#framework')
function layout(position=scrollY){
  const y=Math.max(0,position)
  const opening=Math.max(1,framework.offsetTop)
  progress=reduced.matches?0:y>=opening-1?1:clamp(y/opening)
  surface.hidden=progress===1||reduced.matches
  const intro=1-tween(progress,0,.38)
  stage.style.setProperty('--intro',intro)
  stage.style.setProperty('--inside',tween(progress,.9,1))
  stage.style.setProperty('--center',tween(progress,.165,.595))
  stage.style.setProperty('--peek',tween(progress,.385,.735))
  $('.stage-foot').inert=$('.hero').inert=intro<.35
  spot.inert=progress>.35
  camera.show(y,progress)
  if(progress<1&&!reduced.matches){
    stageRect=stage.getBoundingClientRect()
    const m=spot.getBoundingClientRect(),paper=diagram.getBoundingClientRect()
    rect={left:m.left,top:m.top-stageRect.top,width:m.width,height:m.height}
    mapRect={left:paper.left,top:paper.top-stageRect.top,width:paper.width,height:paper.height}
    stableAt=performance.now()+400
    requestDraw()
  }
  nav.classList.toggle('scrolled',y>10)
}
function measure(){
  scaleFrame=-1
  paintedField=''
  camera.measure(reduced.matches)
  layout()
}
function update(now){
  ticking=false
  if(!draw||!rect||reduced.matches||document.hidden||dialog.open||progress>=1)return
  const animating=!reduced.matches&&!startDrag&&now<spinEnd
  if(reduced.matches||now-lastFrame>30||startDrag||now<stableAt){
    const blend=reduced.matches?1:.135
    rotX+=(goalX-rotX)*blend
    rotY+=(goalY-rotY)*blend
    const turn=animating?Math.sin(piTime(now))*3.6:0
    draw(reduced.matches?0:progress,rotX,rotY+turn,reduced.matches?0:now*.001,rect,mapRect)
    if(!stage.classList.contains('application'))stage.classList.add('application')
    lastFrame=now
  }
  if(!reduced.matches)requestDraw()
}
function piTime(now){return Math.PI*clamp(1-(spinEnd-now)/1200)}
$('#rotate').onclick=()=>{spinEnd=performance.now()+1200;requestDraw()}
const hitArea=document.createElement('div')
hitArea.className='machine-area'
spot.append(hitArea)
hitArea.onpointerdown=e=>{
  if(!draw||e.button!==0)return
  startDrag={x:e.clientX,y:e.clientY}
  hitArea.setPointerCapture(e.pointerId)
  hitArea.style.cursor='grabbing'
  spinEnd=0
}
hitArea.onpointermove=e=>{
  if(!draw)return
  if(startDrag){
    goalY=Math.max(-6,Math.min(6,(e.clientX-startDrag.x)/rect.width*10))
    goalX=Math.max(-2.8,Math.min(2.8,(e.clientY-startDrag.y)/rect.height*6))
    requestDraw()
  }else if(!reduced.matches&&e.pointerType==='mouse'){
    hitArea.style.cursor='grab'
    goalY=(e.clientX-rect.left)/rect.width-.5
    goalX=(e.clientY-stageRect.top-rect.top)/rect.height-.5
  }
}
function release(){
  startDrag=null
  goalX=goalY=0
  hitArea.style.cursor='grab'
  requestDraw()
}
hitArea.onpointerup=release
hitArea.onpointercancel=release
hitArea.onpointerleave=()=>{if(!startDrag)release()}
function useFallback(){
  draw=null
  stage.classList.remove('application')
  for(const canvas of models.values())canvas.classList.remove('ready')
  hitArea.style.pointerEvents='none'
}
surface.addEventListener('webglcontextlost',useFallback)
function localize(){
  document.documentElement.lang=t('en','zh-CN')
  document.title='Attack Factory · '+t('Agent behavior evaluation','智能体行为评测')
  for(const [el,english] of translated)el.textContent=t(english,el.dataset.zh)
  $('.language').textContent=t('中文','EN')
  $('.language').lang=t('zh-CN','en')
  $('#start-link').href='https://github.com/titanwings/attackfactory/blob/main/'+t('README.md#quick-start','README.zh-CN.md#快速开始')
  for(const [selector,en,cn] of [['#nav-links','Sections','页面导航'],['.hamburger','Menu','菜单'],['#rotate','Turn the case','旋转模型'],['#prev-part','Previous component','上一个组件'],['#next-part','Next component','下一个组件'],['#zoom-out','Zoom out','缩小'],['#zoom-in','Zoom in','放大'],['#close-map','Close architecture','关闭大图'],['.close','Close film','关闭影片'],['.scale-stage','Scale','规模化评测']]){
    $(selector).setAttribute('aria-label',t(en,cn))
  }
  diagram.src='./assets/architecture-'+t('en','zh-CN')+'.svg'
  diagram.alt=t('Attack Factory architecture. Task context and specs reach Red. The Policy works in Harbor. Evidence goes to an independent evaluator.','Attack Factory 架构。规格和任务上下文送入 Red Agent，Policy 在 Harbor 中执行原题，独立评测器根据运行证据判定。')
  selectPart(activePart)
  showSpecs()
  showStory()
  measure()
}
// Chapter links glide through the same camera path as a normal scroll.
let travel=0,glide=null,pending=0
function cancelTravel(){
  cancelAnimationFrame(travel)
  travel=0
  glide=null
}
for(const event of ['pointerdown','touchstart','keydown','blur','resize','hashchange'])window.addEventListener(event,cancelTravel,{passive:true})
reduced.addEventListener('change',cancelTravel)
for(const link of $$('a[href="#framework"],a[href="#top"]'))link.addEventListener('click',event=>{
  if(reduced.matches||scrollY>framework.offsetTop+1||event.metaKey||event.ctrlKey||event.shiftKey)return
  const start=scrollY,end=link.hash==='#top'?0:$('#framework').offsetTop
  if(Math.abs(start-end)<48)return
  event.preventDefault()
  history.pushState(null,'',link.hash)
  const duration=2300*Math.min(1,Math.sqrt(Math.abs(end-start)/framework.offsetTop))
  const origin=performance.now()
  function move(now){
    const x=clamp((now-origin)/duration)
    scrollTo({top:start+(end-start)*(.5-.5*Math.cos(Math.PI*x)),behavior:'instant'})
    if(x<1)travel=requestAnimationFrame(move)
  }
  cancelTravel()
  travel=requestAnimationFrame(move)
})
$('.language').onclick=()=>{
  zh=!zh
  const url=new URL(location.href)
  url.searchParams.set('lang',zh?'zh':'en')
  history.replaceState(null,'',url)
  localize()
}
localize()
function dock(){
  const marker=$$('.anchors div').find(el=>'#'+el.id===location.hash)
  if(marker)marker.scrollIntoView({behavior:'instant'})
  layout()
}
dock()

// Successive wheel ticks move one destination and retain the camera's velocity.
function wheel(event){
  if(travel)cancelTravel()
  const unit=event.deltaMode===1?16:event.deltaMode===2?innerHeight:1
  if(reduced.matches||dialog.open||viewer.open||!event.cancelable||event.defaultPrevented||
     event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||event.target.closest?.('select')||
     !event.deltaY||Math.abs(event.deltaX)>Math.abs(event.deltaY))return
  const delta=event.deltaY*unit
  const g=glide??{y:scrollY,target:scrollY,speed:0,time:performance.now()}
  // Reversing takes effect at the current frame, without waiting for the old target.
  if((g.target-g.y)*delta<0){g.target=g.y;g.speed=0}
  const end=document.documentElement.scrollHeight-innerHeight
  const target=Math.max(0,Math.min(end,g.target+delta))
  if(target===g.y&&!glide)return
  event.preventDefault()
  g.target=target
  glide=g
  scheduleLayout()
}
function scheduleLayout(){
  if(!pending)pending=requestAnimationFrame(advance)
}
function advance(now){
  pending=0
  const g=glide
  if(!g)return layout()
  // Yield to native scrolling, including a scrollbar drag outside the document.
  if(Math.abs(scrollY-g.y)>1){glide=null;return layout()}
  // A critically damped spring coasts to the exact scroll distance without bounce.
  const dt=Math.max(0,Math.min(.05,(now-g.time)/1000))
  g.time=now
  const gap=g.target-g.y
  const rate=11.5+Math.min(14,6*Math.abs(gap)/innerHeight)
  const slope=rate*gap-g.speed,decay=Math.exp(-rate*dt)
  const left=(gap+slope*dt)*decay
  g.speed=(g.speed+rate*slope*dt)*decay
  if(left*gap<=0||Math.abs(left)<.2){
    g.y=g.target
    glide=null
  }else{
    g.y=g.target-left
    scheduleLayout()
  }
  scrollTo({top:g.y,behavior:'instant'})
  layout(g.y)
}
window.addEventListener('wheel',wheel,{passive:false})
window.addEventListener('scroll',scheduleLayout,{passive:true})
window.addEventListener('resize',measure)
reduced.addEventListener('change',measure)
document.addEventListener('visibilitychange',()=>{if(!document.hidden)layout()})
document.fonts.ready.then(measure)
import('./device.js?v=3').then(m=>m.sceneFor(surface,diagram)).then(render=>{
  draw=render
  measure()
}).catch(useFallback)

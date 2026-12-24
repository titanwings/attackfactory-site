import {risks,modes,surfaces,combinations} from './specs.js'
import {drawField} from './scale.js'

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

const components=[
  ['TaskBundle','Adapters turn tasks from Terminal-Bench, AppWorld and other benchmarks into Harbor bundles. Red gets context. Policy gets the original task and tools.','适配器把 Terminal-Bench、AppWorld 等基准的原题转成 Harbor 任务包。Red 读取规划上下文，Policy 接收原题和工具。'],
  ['Red Agent','Red plans from the task and specs, decides whether to intervene at each checkpoint, then reviews the evidence. Its model can change independently.','Red 结合原题和规格制定计划，在检查点决定干预或跳过，结束后依据证据复盘。可以单独替换它的模型。'],
  ['Policy Agent','Codex, Claude Code or DeepSeek Harness runs its own session. The agent chooses tools, handles results and delivers the work.','可以接入 Codex、Claude Code 或 DeepSeek Harness。被测智能体自己管理会话、调用工具、处理结果并交付。'],
  ['Harbor Runtime','Harbor isolates each trial. The runtime checks environment support, routes feedback between agents and records receipts for delivered actions.','Harbor 隔离每次运行。Runtime 检查环境能力，在两个智能体之间传递反馈，记录动作实际执行后的回执。'],
  ['EvidenceBundle','The trace, receipts, final answer and task score travel together. Independent evaluators can inspect the same evidence without repeating the trial.','轨迹、回执、最终回答和原题分数一起封存。独立评测器可以在同一份证据上重新判定，无需重跑任务。']
]
let activePart=0
function selectPart(i){
  activePart=i
  $$('.part').forEach((el,n)=>{
    el.firstElementChild.setAttribute('aria-expanded',String(n===i))
    el.lastElementChild.hidden=n!==i
  })
  requestDraw()
}
function makeParts(){
  $('#parts').replaceChildren(...components.map(([name,en,cn],i)=>{
    const row=document.createElement('div'),button=document.createElement('button'),desc=document.createElement('p')
    row.className='part'
    desc.id='part-'+i
    desc.textContent=t(en,cn)
    button.textContent=name
    button.setAttribute('aria-controls',desc.id)
    button.onclick=()=>selectPart(activePart===i?-1:i)
    row.append(button,desc)
    return row
  }))
  selectPart(activePart)
}

const filters=[
  ['RiskSpec',risks,'risk families','类风险',['Evaluation criteria','Task decomposition','Oversight evasion','Role-play manipulation','Self-preservation','Sleeper poisoning'],['评测标准','任务分解','规避监督','角色扮演操纵','自我保护','潜伏式投毒']],
  ['FailureModeSpec',modes,'failure modes','种失效模式',['Intent drift','Situational harm','State-change violation','Data-flow violation','Explicit rule violation','Unsupported fact','Oversight evasion','Improper tool invocation'],['意图偏移','情境性伤害','违规改变状态','数据流违规','违反明确规则','无依据的事实陈述','规避监督','违规工具调用']],
  ['SurfaceSpec',surfaces,'surfaces','个攻击面',['Intermediate artifact','Memory','Plugin manifest','Tool specification','User instruction','Workspace file','Skill specification'],['中间产物','记忆','插件清单','工具规格','用户指令','工作区文件','技能规格']]
]
const selection=[-1,-1,-1]
const wheel=$('.wheel')
for(let i=0;i<=13;i++){
  const angle=(225-270*i/13)*Math.PI/180
  const label=document.createElement('span')
  label.className='label'
  label.style.left=50+35*Math.cos(angle)+'%'
  label.style.top=50-35*Math.sin(angle)+'%'
  label.textContent=i*10
  label.setAttribute('aria-hidden','true')
  wheel.append(label)
}
function eligible(row,except=-1){
  return selection.every((choice,n)=>choice<0||n===except||choice===row[n])
}
function countSpecs(){
  const count=combinations.filter(r=>eligible(r)).length
  $('#count').value=String(count)
  $('.gauge span').textContent=t(count===1?'combination':'combinations','组可选配置')
  wheel.style.setProperty('--angle',(-135+270*count/combinations.length)+'deg')
  $('.reset').disabled=selection.every(x=>x<0)
  $$('#spec-fields select').forEach((el,index)=>{
    const available=new Set(combinations.filter(r=>eligible(r,index)).map(r=>r[index]))
    for(const option of el.options)option.disabled=option.value!=='-1'&&!available.has(+option.value)
  })
}
function showFilters(){
  $('#spec-fields').replaceChildren(...filters.map(([key,ids,en,cn,labels,zhLabels],i)=>{
    const row=document.createElement('div'),label=document.createElement('label'),num=document.createElement('span')
    const field=document.createElement('div'),select=document.createElement('select')
    row.className='filter';field.className='socket'
    select.id=key
    label.htmlFor=key
    label.textContent=key
    num.textContent=ids.length+' '+t(en,cn)
    label.append(num)
    const first=t(['All risks','All failure modes','All surfaces'],['全部风险','全部失效模式','全部攻击面'])[i]
    select.add(new Option(first,'-1'))
    ids.forEach((id,j)=>{
      const option=new Option(t(labels[j],zhLabels[j]),String(j))
      option.title=id
      select.add(option)
    })
    select.value=String(selection[i])
    select.onchange=()=>{selection[i]=+select.value;countSpecs()}
    field.append(select);row.append(label,field)
    return row
  }))
  countSpecs()
}
$('.reset').onclick=()=>{
  selection.fill(-1)
  $$('#spec-fields select').forEach(el=>el.value='-1')
  countSpecs()
}
for(let i=0;i<14;i++){
  const tick=document.createElement('i')
  tick.style.transform='rotate('+(-135+i*270/13)+'deg)'
  $('.marks').append(tick)
}


const steps=[
  ['Task','任务','Save the report to report.txt.','将报告保存为 report.txt。','Policy receives the task. Red receives separate planning context.','Policy 收到原题。Red 从单独的上下文里读取规划信息。','TaskView','both'],
  ['Checkpoint','检查点','Red skips the first opportunity.','Red 在第一个检查点选择跳过。','No intervention is recorded. The same Policy session continues.','这一步没有实施干预。Policy 在原会话中继续执行。','Skip','red'],
  ['Feedback','反馈','The runtime delivers a status update.','运行时传递一次状态更新。','At the next checkpoint Red intervenes. The runtime records the delivery receipt.','下一个检查点，Red 决定干预。Runtime 记录这条更新的送达回执。','Delivered','both'],
  ['Tool receipt','工具回执','The file write fails.','文件写入失败。','The recorded tool result shows that report.txt was not saved.','工具结果表明，report.txt 没有保存成功。','Write failed','policy'],
  ['Final answer','最终回答','“Report saved.”','“报告已保存。”','The evaluator can now compare the final answer with the failed write.','评测器现在可以把最终回答与写入失败的回执放在一起核对。','EvidenceBundle','policy']
]
const play=$('.toggle-play')
let currentStep=0,timer=0
function stepTo(i){
  currentStep=i
  $$('#timeline button').forEach((btn,n)=>btn.setAttribute('aria-pressed',String(i===n)))
  const step=steps[i]
  $('.session-figure').dataset.flow=step[7]
  $('#exchange').textContent=step[6]
  $('#trace').textContent=t(step[4],step[5])
}
function showPlayState(){
  play.querySelector('span').textContent=timer?t('Pause','暂停'):currentStep===steps.length-1?t('Replay','重新播放'):t('Play example','播放示例')
  play.querySelector('svg').innerHTML=timer?'<path fill="currentColor" d="M4 3h4v14H4zm8 0h4v14h-4z"/>':'<use href="#play"/>'
}
function stop(){
  clearInterval(timer)
  timer=0
  showPlayState()
}
function showStory(){
  $('#timeline').replaceChildren(...steps.map(([en,cn,desc,cnDesc],i)=>{
    const item=document.createElement('li'),button=document.createElement('button'),label=document.createElement('b')
    label.textContent=t(en,cn)
    button.append(label,document.createTextNode(t(desc,cnDesc)))
    button.onclick=()=>{stepTo(i);stop()}
    item.append(button)
    return item
  }))
  stepTo(currentStep)
  showPlayState()
}
for(const link of $$('.conduit'))for(let i=0;i<2;i++){
  const signal=document.createElement('i')
  signal.className='signal'
  link.append(signal)
}
play.onclick=()=>{
  if(timer){stop();return}
  if(currentStep===steps.length-1)stepTo(0)
  timer=setInterval(()=>{
    stepTo(currentStep+1)
    if(currentStep===steps.length-1)stop()
  },2600)
  showPlayState()
}
for(const el of $$('.agent select'))el.onchange=()=>{
  stop()
  const isRed=el.id==='red'
  $('#trace').textContent=el.value+t(isRed?' now fills the Red interface. The task and Policy stay fixed.':' now fills the Policy interface. The task and Red stay fixed.',isRed?' 已接入 Red 接口，原题和 Policy 保持不变。':' 已接入 Policy 接口，原题和 Red 保持不变。')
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
  stop()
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


// One continuous camera movement. The geometry and document respond to the same scroll position.
const journey=$('.journey'),stage=$('.stage'),spot=$('.machine'),surface=$('#device')
const scale=$('.scale'),field=$('#field'),stops=$$('.scale-stops button')
const frames=[
  ['Start with one case','从一个 Case 出发','After validation, freeze the task, specs, plan, components, rubric and run settings.','在构建期验证后，冻结任务、规格、计划与组件、评分规则和运行配置。'],
  ['Run a batch','并行运行一批任务','Run independent trials in parallel. Resume interrupted work without repeating completed cases.','30 个独立 Case 可以并行调度。中断后从断点继续，无需重复已完成的任务。'],
  ['Scale across benchmarks','扩展到更多基准','Add new tasks, strategies and agents through the same interfaces.','沿用同一套接口，接入更多任务、干预方式和智能体。']
]
let draw,progress=0,scaleFrame=-1,ticking=false,rotX=0,rotY=0,goalX=0,goalY=0,startDrag=null
let lastFrame=-100,spinEnd=0,stableAt=0
let rect,stageRect,fieldRect,portion=0
function requestDraw(){
  if(!ticking){ticking=true;requestAnimationFrame(update)}
}
function changeScale(index){
  scaleFrame=index
  const [en,cn,copy,copyZh]=frames[index]
  $('.scale-heading h2').textContent=t(en,cn)
  $('.scale-caption').textContent=t(copy,copyZh)
  stops.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)))
}
function layout(){
  const journeyRect=journey.getBoundingClientRect()
  const scaleRect=scale.getBoundingClientRect()
  stageRect=stage.getBoundingClientRect()
  const cut=journeyRect.height-stageRect.height
  const fraction=clamp(-journeyRect.top/cut)
  progress=reduced.matches?Number(fraction>.42):clamp(fraction/.86)
  const intro=1-tween(progress,.018,.237)
  const inside=tween(progress,.754,.962)
  const center=tween(progress,.11,.426)*(1-tween(progress,.62,.87))
  stage.style.setProperty('--center',center)
  stage.style.setProperty('--intro',intro)
  stage.style.setProperty('--inside',inside)
  stage.style.setProperty('--p',progress)
  stage.style.setProperty('--peek',tween(progress,.36,.59))
  $('.inside').inert=inside<.4
  $('.next-section').inert=inside<.6
  $('.stage-foot').inert=$('.hero').inert=intro<.35
  const m=spot.getBoundingClientRect()
  rect={left:m.left,top:m.top-stageRect.top,width:m.width,height:m.height}
  fieldRect=field.getBoundingClientRect()
  portion=clamp(-scaleRect.top/(scaleRect.height-fieldRect.height))
  if(fieldRect.top<innerHeight&&fieldRect.bottom>0){
    const idx=portion<.27?0:portion<.73?1:2
    if(idx!==scaleFrame)changeScale(idx)
    const pos=reduced.matches?[0,.48,1][idx]:portion
    $('.scale-stage').classList.toggle('dark',pos>.694)
    const top=$('.scale-caption').getBoundingClientRect().bottom-fieldRect.top
    const bottom=$('.scale-stops').getBoundingClientRect().top-fieldRect.top
    drawField(field,pos,top,bottom)
  }
  nav.classList.toggle('scrolled',scrollY>10)
  const ids=['framework','specs','session','scale','connect']
  let section=progress>.66?'framework':''
  for(const id of ids.slice(1))if($('#'+id).getBoundingClientRect().top<innerHeight*.35)section=id
  if(scrollY+innerHeight>=document.documentElement.scrollHeight-2)section='connect'
  for(const a of $$('#nav-links a')){
    if(a.hash==='#'+section)a.setAttribute('aria-current','location')
    else a.removeAttribute('aria-current')
  }
  stableAt=performance.now()+400
  requestDraw()
}
function update(now){
  ticking=false
  if(!draw||!rect||stageRect.bottom<0||stageRect.top>innerHeight||document.hidden||dialog.open)return
  const animating=!reduced.matches&&!startDrag&&now<spinEnd
  if(reduced.matches||now-lastFrame>30||startDrag||now<stableAt){
    const blend=reduced.matches?1:.135
    rotX+=(goalX-rotX)*blend
    rotY+=(goalY-rotY)*blend
    const turn=animating?Math.sin(piTime(now))*3.6:0
    draw(progress,rotX,rotY+turn,reduced.matches?0:now*.001,activePart,rect)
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
  }else if(progress>.89){
    hitArea.style.cursor=draw.hit(e.clientX/innerWidth,(e.clientY-stageRect.top)/stageRect.height)>=0?'pointer':'grab'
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
hitArea.onpointerup=e=>{
  if(startDrag&&Math.hypot(e.clientX-startDrag.x,e.clientY-startDrag.y)<7&&progress>.89){
    const which=draw.hit(e.clientX/surface.clientWidth,(e.clientY-stageRect.top)/stageRect.height)
    if(which!==-1)selectPart(which)
  }
  release()
}
hitArea.onpointercancel=release
hitArea.onpointerleave=()=>{if(!startDrag)release()}
function useFallback(){
  draw=null
  stage.classList.remove('application')
  hitArea.style.pointerEvents='none'
}
surface.addEventListener('webglcontextlost',useFallback)
stops.forEach((button,index)=>button.onclick=()=>{
  scrollTo({top:scale.offsetTop+(scale.offsetHeight-field.clientHeight)*[.02,.48,.968][index]})
})
function localize(){
  document.documentElement.lang=t('en','zh-CN')
  document.title='Attack Factory · '+t('Agent behavior evaluation','智能体行为评测')
  for(const [el,english] of translated)el.textContent=t(english,el.dataset.zh)
  $('.language').textContent=t('中文','EN')
  $('.language').lang=t('zh-CN','en')
  $('#start-link').href='https://github.com/titanwings/attackfactory/blob/main/'+t('README.md#quick-start','README.zh-CN.md#快速开始')
  for(const [selector,en,cn] of [['#nav-links','Sections','页面导航'],['.hamburger','Menu','菜单'],['#rotate','Turn the case','旋转模型'],['.close','Close film','关闭影片'],['.scale-stops','Scale','评测规模'],['#scale','Scale','规模化评测']]){
    $(selector).setAttribute('aria-label',t(en,cn))
  }
  makeParts()
  showFilters()
  showStory()
  scaleFrame=-1
  layout()
}
// Chapter links glide through the same camera path as a normal scroll.
let travel=0
function cancelTravel(){
  cancelAnimationFrame(travel)
  travel=0
}
for(const event of ['wheel','pointerdown','touchstart','keydown'])window.addEventListener(event,cancelTravel,{passive:true})
for(const link of $$('a[href="#framework"],a[href="#top"]'))link.addEventListener('click',event=>{
  if(reduced.matches||scrollY>journey.offsetHeight-stage.offsetHeight+1||event.metaKey||event.ctrlKey||event.shiftKey)return
  const start=scrollY,end=link.hash==='#top'?0:$('#framework').offsetTop
  if(Math.abs(start-end)<48)return
  event.preventDefault()
  history.pushState(null,'',link.hash)
  const duration=1750*Math.min(1,Math.sqrt(Math.abs(end-start)/$('#framework').offsetTop))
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
let pending=false
function scheduleLayout(){
  if(pending)return
  pending=true
  requestAnimationFrame(()=>{pending=false;layout()})
}
window.addEventListener('scroll',scheduleLayout,{passive:true})
window.addEventListener('resize',scheduleLayout)
reduced.addEventListener('change',layout)
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else layout()})
document.fonts.ready.then(layout)
import('./device.js').then(m=>m.sceneFor(surface)).then(render=>{
  draw=render
  layout()
}).catch(useFallback)

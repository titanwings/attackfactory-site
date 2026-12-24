// Thirty equal cases become part of a wider field. Red represents scale, not a reported result.
const letters=[
  ['11111','10000','10000','11111','00001','00001','11111'],
  ['01111','10000','10000','10000','10000','10000','01111'],
  ['01110','10001','10001','11111','10001','10001','10001'],
  ['10000','10000','10000','10000','10000','10000','11111'],
  ['11111','10000','10000','11110','10000','10000','11111']
]
const clamp=x=>Math.max(0,Math.min(1,x))
function smooth(x){
  const q=clamp(x)
  return q*q*(3-2*q)
}
function rect(ctx,x,y,w,h,r,color){
  ctx.fillStyle=color
  ctx.beginPath()
  ctx.roundRect(x,y,w,h,r)
  ctx.fill()
}
function tile(){
  const image=document.createElement('canvas')
  image.width=image.height=840
  const g=image.getContext('2d')
  g.translate(407,379)
  g.shadowBlur=35;g.shadowColor='#17090047';g.shadowOffsetY=42;g.shadowOffsetX=20
  rect(g,-316,-247,632,583,54,'#a52915')
  g.shadowColor='transparent'
  for(let j=2;j>=0;j--){
    rect(g,-316,-304+j*22,632,555,50,'#8b2016')
    rect(g,-316,-322+j*22,632,563,50,'#d93d24')
  }
  const light=g.createLinearGradient(-180,-310,80,290)
  light.addColorStop(0,'#ff7059')
  light.addColorStop(1,'#fc4327')
  rect(g,-316,-334,632,561,50,light)
  for(const x of [-1,1])for(const y of [-1,1]){
    rect(g,x*271-12,y*235-63,24,24,12,'#9c3724')
    rect(g,x*271-11,y*235-65,22,22,12,'#e2dcce')
    rect(g,x*271-7,y*235-56,14,3,1,'#554844')
  }
  g.translate(0,-55)
  for(let i=-1;i<=1;i++){
    g.save()
    g.translate(i*44,-i*67);g.rotate(-.218)
    rect(g,-107,-23,214,51,9,'#ba2819')
    rect(g,-107,-27,214,51,9,'#e93722')
    g.restore()
  }
  return image
}
let sprite
export function drawField(canvas,position,top,bottom,packed){
  sprite??=tile()
  const w=canvas.clientWidth,h=canvas.clientHeight,k=Math.min(devicePixelRatio,2)
  if(canvas.width!==Math.round(w*k)||canvas.height!==Math.round(h*k)){
    canvas.width=Math.round(w*k);canvas.height=Math.round(h*k)
  }
  const g=canvas.getContext('2d')
  g.setTransform(k,0,0,k,0,0)
  const close=smooth((position-1)/.27)
  const night=smooth((position-.62)/.153)*(1-.85*close)
  g.fillStyle='rgb('+[238-217*night,237-214*night,231-205*night].map(Math.round).join(',')+')'
  g.fillRect(0,0,w,h)
  const H=Math.max(100,bottom-top-24),y0=(bottom+top)*(1-close)/2+h*close/2
  const first=smooth((position-.04)/.32),wide=smooth((position-.46)/.36)
  const start=Math.min(H*1.026,w*.76)
  const unit=Math.min(w*.91/6,H/4.92)
  const space=Math.min(w*.89/31,H*.90/9)
  const size=start*(1-first)+unit*1.105*first
  if(wide<1) {
    for(let j=4;j>=0;j--)for(let i=5;i>=0;i--){
      const x=i-2.5,y=j-2
      const main=i===2&&j===2
      const spread=smooth((position-.075-Math.hypot(x,y)*.03)/.23)
      if(!main&&spread<=0)continue
      const a=main?first:spread
      const offset=main?0:(1-a)*size*.07
      const displacement=1+wide*.036
      g.save()
      g.translate(w/2+unit*x*a*displacement,y0+unit*y*a*.944*displacement-offset)
      g.rotate((1-first)*.147+wide*.18)
      g.globalAlpha=(main?1:spread)*(1-wide)
      const s=(main?size:unit*1.105*spread)*(1-.42*wide)
      g.drawImage(sprite,-s/2,-s*.445,s,s)
      g.restore()
    }
  }
  if(wide>0){
    const pad=Math.min(4,Math.ceil((w/space-29)/2))
    const pitch=space*(1+.1*(1-wide))*(Math.min(w,h)*.69/space)**close
    const r0=Math.min(5,Math.max(3,Math.floor(H/space/2)-1))
    const solid=smooth(close*2.9)
    g.save()
    g.translate(w*.5,y0)
    g.rotate(close*.145)
    const sweep=smooth((position-.58)/.31)
    for(let y=-r0;y<=r0;y++)for(let x=-14-pad;x<=14+pad;x++){
      const px=x*pitch,py=y*pitch
      if(Math.abs(px)>w*.61+pitch||Math.abs(py)>h*.71+pitch)continue
      const c=x+14,char=Math.floor(c/6)
      const on=letters[char]?.[y+3]?.[c%6]==='1'&&c/30<sweep&&sweep>0
      const size=pitch*.855*wide
      g.globalAlpha=wide*(on?1:.88)*(1-solid)
      if(solid<1)rect(g,px-size/2,py-size/2,size,size,size*.105,on?'#ff5640':'#3e4245')
      if(solid>0){
        const center=x===0&&y===0
        const s=pitch*(center?1.23:1.105)
        g.globalAlpha=solid
        g.drawImage(center?packed:sprite,px-s/2,py-s*(center?.5:.444),s,s)
      }
    }
    g.restore()
  }
  return y0
}

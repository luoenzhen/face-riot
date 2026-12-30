import {Portrait,source} from './portrait.js?v=2'
import {icon} from './icons.js'
const $=selector=>document.querySelector(selector)
const canvas=$('#portrait'),stage=$('#stage'),panel=$('#controls')
const ancestry=['East Asian','Black','White','South Asian']
const features={
  Identity:{tone:'Skin brightness',warmth:'Warmth',jaw:'Jaw width'},
  Hair:{volume:'Volume',height:'Height',sweep:'Side sweep',fringe:'Hairline'},
  Brows:{lift:'Height',arch:'Arch',thick:'Thickness'},
  Eyes:{eyeSize:'Size',open:'Openness',spacing:'Spacing',tilt:'Tilt'},
  Nose:{noseWidth:'Width',length:'Length',bridge:'Bridge width'},
  Mouth:{width:'Width',fullness:'Fullness',smile:'Expression'}
}
const palettes={
  Identity:['background','Background',['#dddcd8','#1e40ec','#c1ff32','#ff478f','#ff6933','#a47bff','#282828']],
  Hair:['dye','Hair color',[null,'#3a2416','#ecbe75','#f12325','#fd28b0','#653aff','#54f6c1']],
  Brows:['brow','Brow color',[null,'#101011','#51291f','#ab672b','#e8bf9d','#e62c6b','#713699']],
  Eyes:['iris','Iris color',[null,'#674027','#cf973d','#73ad6a','#54baff','#bbbfc9','#a27af0']],
  Mouth:['lip','Lip color',[null,'#c98279','#b53153','#ee233e','#6f0925','#731288','#101011']]
}
const defaults={gender:0,age:0,group:0,photo:false,background:'#dddcd8',dye:null,brow:null,iris:null,lip:null}
for(const keys of Object.values(features))for(const k in keys)defaults[k]=0
let state={...defaults},tab='Identity',skin=false,customPhoto,model,revision=0,paint=true,shape=true,dirty=true
let live=!matchMedia('(prefers-reduced-motion: reduce)').matches,zoom=1
const undo=[],redo=[],cache=new Map()
const image=async src=>{const img=new Image();img.src=src;await img.decode();return img}
const message=txt=>$('#message').textContent=txt
function sheet(i){
  if(!cache.has(i))cache.set(i,Promise.all([image('assets/'+i+'.png?v=2'),fetch('assets/'+i+'.json?v=2').then(r=>r.json())]).catch(err=>{cache.delete(i);throw err}))
  return cache.get(i)
}
async function load(){
  const id=++revision
  $('#export').disabled=true
  message('Loading portrait…')
  try{
    const {photo,group,gender,age}=state
    let data=customPhoto
    if(!photo){
      const [sheetImage,faces]=await sheet(group)
      const n=gender*3+age
      data={...faces[n],canvas:source(sheetImage,n)}
    }
    const mask=await image(data.mask)
    if(id!==revision)return
    model=new Portrait(canvas,data.canvas,data.points,mask,!photo)
    paint=shape=dirty=true
    message('')
    $('#export').disabled=false
  }catch(err){
    if(id===revision)message('Portrait unavailable. Please reload or choose another face.')
    console.error(err)
  }
}
function remember(){
  undo.push({...state})
  if(undo.length>60)undo.shift()
  redo.length=0
  historyButtons()
}
function historyButtons(){
  $('#undo').disabled=!undo.length
  $('#redo').disabled=!redo.length
}
function replace(next){
  const swap=['gender','age','group','photo'].some(k=>state[k]!==next[k])
  state=next
  if(swap)load()
  paint=shape=dirty=true
  render()
}
function change(values){
  remember()
  replace({...state,...values})
}
function travel(from,to){
  if(!from.length)return
  to.push(state)
  replace(from.pop())
}
for(const e of document.querySelectorAll('[data-icon]'))e.insertAdjacentHTML('afterbegin',icon(e.dataset.icon))
for(const name in features){
  const b=document.createElement('button')
  b.innerHTML=icon(name)+name
  b.onclick=()=>{tab=name;skin=false;render()}
  $('nav').append(b)
}
function section(label,body){
  return '<div><div class="label">'+label+'</div>'+body+'</div>'
}
function choices(key,label,options,tiles=false){
  return section(label,'<div class="row">'+options.map((name,i)=>{
    const selected=state[key]===i
    const thumb=tiles?'<div style="background-image:url(assets/'+i+'.png?v=2);background-position:'+state.age*50+'% calc(50% + '+(state.gender?-.5:.5)+' * (100cqw - 4px))"></div>':''
    return '<button class="'+(tiles?'tile':'choice')+(selected?' active':'')+'" data-choice="'+key+'" value="'+i+'" aria-pressed="'+selected+'">'+thumb+name+'</button>'
  }).join('')+'</div>')
}
function colors(){
  const [key,name,values]=palettes[tab]
  const current=state[key]
  const options=values.map((v,i)=>{
    const label=v?name+' '+v:'Natural color'
    return '<button aria-label="'+label+'" title="'+label+'" class="swatch '+(!v?'original':v[1]>='b'?'light':'')+'" style="background-color:'+(v||'')+'" data-color="'+i+'" aria-pressed="'+(current===v)+'"></button>'
  })
  return section(name,'<div class="colors">'+options.join('')+'<label title="Custom color" class="custom '+(values.includes(current)?'':'active')+'">'+icon('plus')+'<input aria-label="Custom '+name.toLowerCase()+'" type="color" value="'+(current||'#dc294e')+'"></label></div>')
}
function sliders(){
  return Object.entries(features[tab]).map(([k,name])=>section('<label for="'+k+'">'+name+'</label><output>'+state[k]+'</output>','<input id="'+k+'" type="range" min="-100" max="100" value="'+state[k]+'" style="--p:'+(50+state[k]/2)+'%">')).join('')
}
function render(){
  historyButtons()
  for(const button of $('nav').children){
    const selected=button.textContent===tab
    button.classList.toggle('active',selected)
    button.setAttribute('aria-pressed',selected)
  }
  $('h2').textContent=skin?'Face shape':tab
  let html=''
  if(tab==='Identity'){
    if(skin||state.photo){
      html=sliders()+'<button class="choice" style="flex:none" id="back">'+(state.photo?'Return to studio portraits':'Back to identity')+'</button>'
    }else{
      html=choices('gender','Gender',['Woman','Man'])+
        choices('age','Age',['20s','40s','60s'])+
        choices('group','Ancestry',ancestry,true)+colors()+
        '<button id="skin" class="choice" style="flex:none">Skin tone &amp; face shape</button>'
    }
  }else{
    html=sliders()+(palettes[tab]?colors():'')
  }
  panel.innerHTML=html
  panel.querySelectorAll('[data-choice]').forEach(b=>b.onclick=()=>change({[b.dataset.choice]:+b.value}))
  panel.querySelectorAll('[data-color]').forEach(b=>b.onclick=()=>change({[palettes[tab][0]]:palettes[tab][2][+b.dataset.color]}))
  if($('#skin'))$('#skin').onclick=()=>{skin=true;render()}
  if($('#back'))$('#back').onclick=()=>{skin=false;if(state.photo)change({photo:false});else render()}
  panel.querySelectorAll('input').forEach(input=>{
    let started=false
    input.oninput=()=>{
      if(!started){remember();started=true}
      if(input.type==='range'){
        const k=input.id
        state[k]=+input.value
        input.previousElementSibling.querySelector('output').textContent=input.value
        input.style.setProperty('--p',50+state[k]/2+'%')
        if(k==='tone'||k==='warmth')paint=true
        else shape=true
      }else{
        state[palettes[tab][0]]=input.value
        paint=true
      }
      dirty=true
    }
    input.onchange=()=>{started=false;if(input.type==='color')render()}
  })
}
$('#undo').onclick=()=>travel(undo,redo)
$('#redo').onclick=()=>travel(redo,undo)
$('#reset').onclick=()=>{
  if(tab==='Identity'&&!skin&&!state.photo){change({...defaults});return}
  const keys=Object.keys(features[tab])
  if(tab!=='Identity'&&palettes[tab])keys.push(palettes[tab][0])
  change(Object.fromEntries(keys.map(k=>[k,defaults[k]])))
}
const pick=a=>a[Math.floor(Math.random()*a.length)]
$('#shuffle').onclick=()=>{
  const next={...defaults,gender:pick([0,1]),age:pick([0,1,2]),group:pick([0,1,2,3])}
  for(const [key,,choices] of Object.values(palettes))next[key]=pick(choices)
  for(const items of Object.values(features))for(const k in items)next[k]=Math.round(Math.random()*100-50)
  skin=false
  change(next)
}
$('#upload').onclick=()=>$('#file').click()
$('#file').onchange=async e=>{
  const file=e.target.files[0]
  if(!file)return
  e.target.value=''
  const url=URL.createObjectURL(file)
  const id=++revision
  message('Finding face on your device…')
  $('#upload').disabled=true
  try{
    const photo=source(await image(url),null)
    const {analyze}=await import('./detect.js')
    const data=await analyze(photo)
    if(id!==revision)return
    if(customPhoto){undo.length=redo.length=0}
    else remember()
    customPhoto={...data,canvas:photo}
    tab='Identity';skin=false
    state={...defaults,photo:true}
    render();load()
  }catch(error){
    if(id===revision){
      message(error.message.startsWith('No face')?error.message:'Could not load photo. Try a front-facing JPG or PNG.')
      setTimeout(()=>{if(id===revision)message('')},4500)
    }
  }finally{URL.revokeObjectURL(url);$('#upload').disabled=false}
}
let anchor,x=0,y=0,tx=0,ty=0,last=0
function toggleLive(){
  $('#live').classList.toggle('off',!live)
  $('#live span').textContent=live?'Live':'Paused'
  $('#live').setAttribute('aria-pressed',live)
  dirty=true
}
$('#live').onclick=()=>{live=!live;toggleLive()}
function setZoom(z){
  zoom=Math.min(2,Math.max(1,Math.round(z*10)/10))
  $('#level').value=Math.round(zoom*100)+'%'
  $('#minus').disabled=zoom===1
  $('#plus').disabled=zoom===2
  dirty=true
}
$('#plus').onclick=()=>setZoom(zoom+.1)
$('#minus').onclick=()=>setZoom(zoom-.1)
$('#center').onclick=()=>{tx=ty=x=y=0;setZoom(1)}
$('#expand').onclick=()=>{
  const full=stage.classList.toggle('full')
  $('#expand').title=full?'Close expanded view':'Expand portrait'
  $('#expand').setAttribute('aria-label',$('#expand').title)
  $('#expand').innerHTML=full?'<svg viewBox="0 0 24 24"><path d="m5 5 14 14M19 5 5 19"/></svg>':icon('expand')
  document.body.style.overflow=full?'hidden':''
}
const limit=n=>Math.max(-1,Math.min(1,n))
canvas.onpointerdown=e=>{
  anchor=[e.clientX,e.clientY,tx,ty]
  canvas.setPointerCapture(e.pointerId)
}
canvas.onpointermove=e=>{
  if(!anchor)return
  tx=limit(anchor[2]+(e.clientX-anchor[0])*4/canvas.clientWidth)
  ty=limit(anchor[3]+(e.clientY-anchor[1])*4/canvas.clientHeight)
  dirty=true
}
canvas.onlostpointercapture=()=>anchor=null
window.onkeydown=e=>{
  if(e.key==='Escape'&&stage.classList.contains('full'))$('#expand').click()
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'){
    e.preventDefault();$(e.shiftKey?'#redo':'#undo').click()
  }
  if(e.target===canvas&&e.key.startsWith('Arrow')){
    e.preventDefault()
    tx=limit(tx+({ArrowLeft:-.25,ArrowRight:.25}[e.key]||0))
    ty=limit(ty+({ArrowUp:-.25,ArrowDown:.25}[e.key]||0))
    dirty=true
  }
}
function draw(time,exporting=false){
  if(!model)return
  if(paint)model.paint(state)
  if(shape)model.pose(state)
  paint=shape=dirty=false
  const t=live?time/1000:0
  const phase=(t+.7)%4.37
  const blink=live&&!exporting?Math.max(0,Math.cos(Math.min(Math.PI/2,Math.abs(phase-3)*12))):0
  x+=(tx-x)*.4;y+=(ty-y)*.4
  if(Math.abs(tx-x)+Math.abs(ty-y)>.001)dirty=true
  model.draw(x*.142+.032*Math.sin(t*1.33),y*.10+.02*Math.sin(t*1.92),blink,zoom)
}
function animate(time){
  if(dirty||(live&&time-last>=38)){draw(time);last=time}
  requestAnimationFrame(animate)
}
$('#export').onclick=()=>{
  draw(performance.now(),true)
  canvas.toBlob(blob=>{
    const link=document.createElement('a')
    link.download='face-riot.png'
    link.href=URL.createObjectURL(blob)
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),5000)
  })
}
toggleLive()
setZoom(1)
render()
load()
requestAnimationFrame(animate)

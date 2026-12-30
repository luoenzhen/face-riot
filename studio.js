import {Head} from './head.js'
import {icon} from './icons.js'
const $=q=>document.querySelector(q)
const all=q=>[...document.querySelectorAll(q)]
const canvas=$('canvas'),panel=$('#panel'),stage=$('#stage')
const tabs={Presets:[],Face:['Sculpt','Shape','Nose','Mouth'],Eyes:['Shape','Iris'],Brows:[],Hair:[],Style:[],Expression:[]}
const names={width:'Face width',round:'Fullness',jaw:'Jaw width',chin:'Chin height',brow:'Brow height',arc:'Arch',eyeSize:'Eye size',spacing:'Spacing',tilt:'Corner lift',nose:'Nose width',length:'Length',depth:'Projection',tip:'Tip height',bridge:'Bridge width',lips:'Mouth width',upper:'Upper lip',lower:'Lower lip',mouthY:'Position',bow:'Cupid’s bow',smile:'Lip corners',joy:'Smile',lift:'Raised brows',tone:'Brightness',lipTint:'Lip tint',light:'Key light',age:'Age',blink:'Close eyes'}
const sections={Shape:['width','round','jaw','chin'],Nose:['nose','length','depth','tip','bridge'],Mouth:['lips','upper','lower','mouthY','bow'],Eyes:['eyeSize','spacing','tilt'],Brows:['brow','arc'],Expression:['joy','smile','lift','blink']}
const landmarks={
 nose:['Nose tip','nose','tip','depth'],wing:['Nostril','nose','length'],bridge:['Bridge','bridge','length'],
 brow:['Inner brow',null,'brow'],arc:['Brow arch',null,'arc'],eye:['Eye','spacing','eyeSize'],corner:['Eye corner','spacing','tilt'],
 lip:['Lip corner','lips','smile'],upper:['Upper lip','bow','upper'],lower:['Lower lip','lips','lower'],
 chin:['Chin','jaw','chin'],jaw:['Jaw','jaw','chin'],cheek:['Cheek','round','width'],temple:['Temple','width','brow']
}
const hair={long01:'Long',ponytail01:'Ponytail',bob01:'Side bob',bob02:'Short bob',short02:'Crop',short04:'Short',afro01:'Coils','':'None'}
const natural=['#211b1a','#392625','#633e2c','#9e5734','#bd9263','#e4c699','#d2ced0']
const makeDefault=()=>({...Object.fromEntries(Object.keys(names).map(k=>[k,0])),gender:'female',age:26,ancestry:'asian',iris:'brown',hair:'long01',brows:'eyebrow005',hairColor:natural[1],browColor:'#382620',skinColor:'#fffafa',lipColor:'#bf4458',lipTint:19,light:59})
let state=makeDefault(),section='Face',tab='Sculpt',selected='nose',head,loading=false,epoch=0
let live=!matchMedia('(prefers-reduced-motion: reduce)').matches,follow=true,gaze=[0,0]
let dirty=true,drag,last=0,history=[],future=[]
const limits=k=>k==='age'?[22,75]:k==='light'?[0,100]:['joy','lift','blink','lipTint'].includes(k)?[0,100]:[-100,100]
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const status=msg=>$('#status').textContent=msg
const button=(name,active,attr='')=>'<button '+attr+' class="'+(active?'selected':'')+'" aria-pressed="'+active+'">'+name+'</button>'
const group=(title,content)=>'<div class="group"><h3>'+title+'</h3>'+content+'</div>'
function slider(k){
 const [min,max]=limits(k)
 return '<div class="field"><label for="'+k+'">'+names[k]+'</label><div class="slider" style="--val:'+100*(state[k]-min)/(max-min)+'%"><input type="range" id="'+k+'" min="'+min+'" max="'+max+'" value="'+state[k]+'"><output>'+state[k]+'</output></div><button title="Reset '+names[k]+'" aria-label="Reset '+names[k]+'" data-reset="'+k+'">'+icon('reset')+'</button></div>'
}
const sliders=keys=>keys.map(slider).join('')
const choices=(key,items)=>'<div class="choice">'+Object.entries(items).map(([k,v])=>button(v,k===state[key],'data-key="'+key+'" value="'+k+'"')).join('')+'</div>'
function palette(key,label,colors,custom=true){
 return group(label,'<div class="colors">'+colors.map(c=>button('',state[key]===c,'data-key="'+key+'" value="'+c+'" aria-label="'+label+' '+c+'" style="background:'+c+'"')).join('')+
 (custom?'<input type="color" id="'+key+'" title="Custom color" aria-label="Custom '+label+'" value="'+state[key]+'">':'')+'</div>')
}
function render(){
 $('nav').innerHTML=Object.keys(tabs).map(k=>button(icon(k==='Face'?'Identity':k)+k,k===section,'data-section="'+k+'"')).join('')
 $('h2').innerHTML=icon(section==='Face'?'Identity':section)+section
 $('#clear').innerHTML=icon('reset')+'Reset '+section.toLowerCase()
 $('#tabs').innerHTML=tabs[section].map(k=>button(k,k===tab,'data-tab="'+k+'"')).join('')
 let html=''
 if(section==='Presets'){
   html=group('Gender',choices('gender',{female:'Woman',male:'Man'}))+group('Age',slider('age'))+
    group('Ancestry',choices('ancestry',{asian:'Asian',african:'African',caucasian:'European'}))+
    group('Starting shape','<p>Switch the underlying face and texture while keeping your feature edits.</p>')
 }else if(section==='Face'&&tab==='Sculpt'){
   const [name,x,y,z]=landmarks[selected]
   const options=Object.entries(landmarks).map(([k,[label]])=>'<option value="'+k+'" '+(selected===k?'selected':'')+'>'+label+'</option>').join('')
   html=group('Facial landmarks','<div class="field"><label for="landmark">Selection</label><select id="landmark">'+options+'</select></div><p>Drag a marker to shape both sides of the face. Drag elsewhere to rotate. Shift-drag the nose tip to change depth.</p>')+
     group(name,sliders([x,y,z].filter(Boolean)))+group('Face shape',sliders(sections.Shape.filter(k=>k!==x&&k!==y)))
 }else if(section==='Face')html=group(tab,sliders(sections[tab]))
 else if(section==='Eyes'){
   html=tab==='Shape'?group('Eye shape',sliders(sections.Eyes))+group('Movement','<label><input type="checkbox" id="follow" '+(follow?'checked':'')+'>Follow pointer</label><p>Turn on Live to animate the eyes and head.</p>'):
    group('Iris color',choices('iris',{brown:'Brown',brownlight:'Hazel',green:'Green',blue:'Blue',grey:'Gray',bluegreen:'Teal'}))
 }else if(section==='Brows'){
   html=group('Brow style',choices('brows',{eyebrow005:'Soft',eyebrow001:'Arched',eyebrow009:'Full'}))+group('Shape',sliders(sections.Brows))+palette('browColor','Brow color',['#382620',...natural.slice(2)])
 }else if(section==='Hair'){
   html=group('Hairstyle',choices('hair',hair))+palette('hairColor','Hair color',natural)+palette('hairColor','Creative colors',['#873146','#cc572c','#884c98','#2e446f','#297269','#cab5e7'],false)
 }else if(section==='Style'){
   html=palette('skinColor','Skin undertone',['#fffafa','#ffe8e1','#ffdfbb','#f3d3c5','#d3a691','#9e7364'])+group('Skin',slider('tone'))+
    palette('lipColor','Lip color',['#bf4458','#ef8a76','#bc2535','#902145','#622d40','#4a2746'])+
    group('Finish',slider('lipTint')+slider('light'))
 }else html=group('Expression',sliders(sections.Expression))+group('Quick poses','<div class="choice"><button data-pose="0">Neutral</button><button data-pose="1">Smile</button><button data-pose="2">Surprise</button></div>')
 panel.innerHTML=html
 $('#markers').checked=tab==='Sculpt'
 $('#dots').hidden=tab!=='Sculpt'
 dirty=true
}
function open(name,sub=tabs[name][0]){
 section=name;tab=sub
 render()
 panel.scrollTop=0
 $('nav .selected').scrollIntoView({block:'nearest',inline:'nearest'})
}
function buttons(){
 $('#undo').disabled=!history.length
 $('#redo').disabled=!future.length
 $('#live').classList.toggle('selected',live)
 $('#live').setAttribute('aria-pressed',live)
}
function remember(){
 history.push({...state});if(history.length>64)history.shift()
 future=[];buttons()
}
const resource=s=>[s.gender,s.ancestry,s.age>=55,s.hair,s.brows,s.iris].join('/')
async function load(){
 const id=++epoch
 loading=true
 $('#export').disabled=true
 status('Loading 3D head…')
 try{
   const requested=state
   await head.load(requested)
   if(id!==epoch)return
   if(requested!==state)head.update(state)
   status('');dirty=true;loading=false
   $('#export').disabled=false
 }catch(e){
   if(id!==epoch)return
   console.error(e)
   $('#status').innerHTML='Could not load the model. <button id="retry">Retry</button>'
   $('#retry').onclick=load
 }
}
function apply(next,rerender=true){
 const reload=resource(next)!==resource(state)
 state=next
 if(reload)load()
 else if(head&&!loading){head.update(state);dirty=true}
 if(rerender)render()
 buttons()
}
function change(patch){remember();apply({...state,...patch})}
function travel(from,to){
 if(!from.length)return
 to.push({...state})
 apply(from.pop())
}
function reset(keys){
 const d=makeDefault()
 change(Object.fromEntries(keys.map(k=>[k,d[k]])))
}
for(const e of all('[data-icon]'))e.insertAdjacentHTML('afterbegin',icon(e.dataset.icon))
$('nav').onclick=e=>{const b=e.target.closest('button');if(b)open(b.dataset.section)}
$('#tabs').onclick=e=>{const b=e.target.closest('button');if(b)open(section,b.dataset.tab)}
$('#undo').onclick=()=>travel(history,future)
$('#redo').onclick=()=>travel(future,history)
$('#reset').onclick=()=>{remember();apply(makeDefault());$('#focus').click();$('#show').checked=true;head.hideHair=false}
$('#clear').onclick=()=>reset({
 Presets:['gender','age','ancestry'],Face:[...sections.Shape,...sections.Nose,...sections.Mouth,'smile'],Eyes:['iris',...sections.Eyes],Brows:['brows','browColor',...sections.Brows],Hair:['hair','hairColor'],Style:['tone','light','skinColor','lipColor','lipTint'],Expression:sections.Expression
}[section])
panel.onclick=e=>{
 const b=e.target.closest('button')
 if(!b)return
 const {key,reset:k,pose}=b.dataset
 if(key){
   if(key==='hair'){head.hideHair=false;$('#show').checked=true}
   change({[key]:b.value})
 }
 if(k)reset([k])
 if(pose)change({joy:pose==='1'?48:0,smile:pose==='1'?24:0,lift:pose==='2'?85:0,blink:0})
}
function reflect(el){
 el.nextElementSibling.textContent=el.value
 el.parentNode.style.setProperty('--val',100*(el.value-el.min)/(el.max-el.min)+'%')
}
panel.oninput=e=>{
 const el=e.target
 if(!['range','color'].includes(el.type))return
 if(!el.dataset.started){remember();el.dataset.started='1'}
 if(el.type==='range')reflect(el)
 apply({...state,[el.id]:el.type==='color'?el.value:+el.value},false)
}
panel.onchange=e=>{
 const el=e.target
 delete el.dataset.started
 if(el.id==='landmark'){selected=el.value;render()}
 if(el.id==='follow'){follow=el.checked;dirty=true}
 if(el.type==='color')render()
}
function setZoom(value){
 head.zoom=clamp(value,.79,2.3)
 $('#level').value=Math.round(head.zoom*100)+'%'
 dirty=true
}
$('#minus').onclick=()=>setZoom(head.zoom-.1)
$('#plus').onclick=()=>setZoom(head.zoom+.1)
$('#focus').onclick=$('#center').onclick=()=>{head.pitch=0;head.yaw=0;setZoom(1);$('#view').value='Front'}
$('#axis').onclick=()=>$('#focus').click()
$('#view').onchange=e=>{
 head.yaw={Custom:-.25,Left:-Math.PI/2,Right:Math.PI/2,Front:0,Back:Math.PI}[e.target.value]
 head.pitch=0;dirty=true
}
$('#markers').onchange=e=>open('Face',e.target.checked?'Sculpt':'Shape')
$('#show').onchange=e=>{head.hideHair=!e.target.checked;dirty=true}
$('#live').onclick=()=>{live=!live;buttons();dirty=true}
$('#expand').onclick=()=>{stage.classList.toggle('full');dirty=true}
for(const b of all('[data-mode]'))b.onclick=()=>{
 head.mode=b.dataset.mode
 for(const other of all('[data-mode]'))other.classList.toggle('selected',b===other)
 dirty=true
}
function orbit(x,y){
 head.yaw=x;head.pitch=clamp(y,-.58,.58)
 $('#view').value='Custom';dirty=true
}
canvas.onwheel=e=>{e.preventDefault();setZoom(head.zoom*Math.exp(-e.deltaY*.001))}
window.onkeydown=e=>{
 if(e.key==='Escape')stage.classList.remove('full')
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'){e.preventDefault();$(e.shiftKey?'#redo':'#undo').click()}
 if(e.target===canvas&&e.key.startsWith('Arrow')){
   e.preventDefault()
   orbit(head.yaw+({ArrowLeft:-.12,ArrowRight:.12}[e.key]||0),head.pitch+({ArrowUp:-.1,ArrowDown:.1}[e.key]||0))
 }
}
const dots=[]
for(const [name,[label]] of Object.entries(landmarks)){
 for(const sign of (['chin','upper','lower','nose','bridge'].includes(name)?[1]:[-1,1])){
   const el=document.createElement('button')
   el.setAttribute('aria-label',label);el.title=label
   el.dataset.name=name;el.dataset.sign=sign
   el.onclick=()=>{selected=name;render()}
   $('#dots').append(el);dots.push(el)
 }
}
const area=$('#viewport')
area.onpointerdown=e=>{
 if(!head?.skin||e.target.closest('#axis')||loading)return
 const name=e.target.dataset.name
 if(name){selected=name;render()}
 drag={x:e.clientX,y:e.clientY,yaw:head.yaw,pitch:head.pitch,name,side:Number(e.target.dataset.sign),base:{...state}}
 area.setPointerCapture(e.pointerId)
 dirty=true
}
area.onpointermove=e=>{
 if(!head)return
 const r=area.getBoundingClientRect()
 gaze=[(e.clientX-r.left)/r.width*2-1,(e.clientY-r.top)/r.height*2-1]
 if(!drag)return
 const dx=e.clientX-drag.x,dy=e.clientY-drag.y
 if(!drag.name){orbit(drag.yaw+dx*.009,drag.pitch+dy*.008);return}
 if(!drag.edited){remember();drag.edited=true}
 const [,x,y,z]=landmarks[drag.name]
 const update={...drag.base}
 const adjust=(k,delta)=>{
   if(!k)return
   update[k]=clamp(Math.round(drag.base[k]+delta*2/head.zoom),...limits(k))
   const el=$('#'+k)
   if(el){el.value=update[k];reflect(el)}
 }
 if(e.shiftKey&&z)adjust(z,dx-dy)
 else{
   adjust(x,dx*drag.side)
   adjust(y,['length','chin','lower'].includes(y)?dy:-dy)
 }
 apply(update,false)
}
area.onlostpointercapture=()=>{drag=null;dirty=true}
area.onpointerleave=()=>{gaze=[0,0]}
function overlays(){
 const a=head.yaw,b=head.pitch
 const axes=[['X',Math.cos(a),Math.sin(a)*Math.sin(b),'#e46269'],['Y',0,-Math.cos(b),'#91bd4f'],['Z',Math.sin(a),Math.cos(a)*Math.sin(b),'#58a7eb']]
 $('#axis svg').innerHTML=axes.map(([label,x,y,c])=>'<path stroke="'+c+'" d="M0 0L'+x*30+' '+y*30+'"/><circle cx="'+x*30+'" cy="'+y*30+'" r="8" fill="'+c+'" stroke="none"/><text fill="white" stroke="none" text-anchor="middle" font-size="10" x="'+x*30+'" y="'+(y*30+3.5)+'">'+label+'</text>').join('')
 if($('#dots').hidden)return
 for(const el of dots){
   const {name,sign}=el.dataset
   const v=head.point(name,Number(sign))
   el.classList.toggle('selected',name===selected&&sign==='1')
   el.style.display=Math.cos(a)<.45||Math.sin(a)*Number(sign)>.54&&Math.abs(head.base[head.skin.anchors[name]*3])>.3?'none':''
   el.style.left=(v.x+1)*50+'%';el.style.top=(1-v.y)*50+'%'
 }
}
function frame(time){
 if(head?.skin&&!loading&&(dirty||(live&&time-last>33))){
   const t=live&&!drag?time/1000:0
   const blink=Math.max(state.blink/100,Math.max(0,1-Math.abs((t%4.8)-3.6)*8))
   const [x,y]=live&&follow&&!drag?gaze:[0,0]
   head.draw(Math.sin(t*1.36)*.028,blink,x,y)
   overlays()
   dirty=false;last=time
 }
 requestAnimationFrame(frame)
}
function menu(open){
 $('#formats').hidden=!open
 $('#export').setAttribute('aria-expanded',open)
}
$('#export').onclick=()=>menu($('#formats').hidden)
document.addEventListener('click',e=>{if(!e.target.closest('.exports'))menu(false)})
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)})
$('#obj').onclick=()=>{
 menu(false)
 head.draw(0,state.blink/100)
 const lines=['# Face Riot - geometry with UVs, in neutral orientation']
 let offset=1
 for(const [name,item] of Object.entries(head.items)){
   if(!item.visible)continue
   lines.push('o '+name)
   const {position,uv}=item.geometry.attributes
   const ids=item.geometry.index.array
   for(let i=0;i<position.count;i++){
     lines.push('v '+position.getX(i)+' '+position.getY(i)+' '+position.getZ(i))
     lines.push('vt '+uv.getX(i)+' '+uv.getY(i))
   }
   for(let i=0;i<ids.length;i+=3){
     const a=offset+ids[i],b=offset+ids[i+1],c=offset+ids[i+2]
     lines.push('f '+a+'/'+a+' '+b+'/'+b+' '+c+'/'+c)
   }
   offset+=position.count
 }
 const a=document.createElement('a')
 a.download='face-riot.obj'
 a.href=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/plain'}))
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),10000)
 dirty=true
}
$('#png').onclick=()=>{
 menu(false)
 head.draw(0,state.blink/100)
 const out=document.createElement('canvas')
 out.width=canvas.width;out.height=canvas.height
 const ctx=out.getContext('2d')
 const bg=ctx.createRadialGradient(out.width/2,out.height*.44,0,out.width/2,out.height*.44,out.width*.7)
 bg.addColorStop(0,'#343e4e');bg.addColorStop(1,'#111721')
 ctx.fillStyle=bg;ctx.fillRect(0,0,out.width,out.height)
 ctx.drawImage(canvas,0,0)
 const a=document.createElement('a')
 a.download='face-riot-3d.png';a.href=out.toDataURL();a.click()
 dirty=true
}
render();buttons()
try{
 head=new Head(canvas)
 new ResizeObserver(()=>{dirty=true}).observe(area)
 load()
 requestAnimationFrame(frame)
}catch(error){
 $('#status').innerHTML='The 3D editor needs WebGL 2. <a href="photo.html">Open the photo editor</a>'
}

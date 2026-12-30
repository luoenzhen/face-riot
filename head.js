import * as T from './lib/three.module.min.js'

const cache=new Map()
function asset(name){
  if(!cache.has(name)){
    const url='./model/'+name
    const job=name.endsWith('.json')?fetch(url).then(r=>r.json()):new T.TextureLoader().loadAsync(url).then(map=>{
      map.colorSpace=T.SRGBColorSpace
      map.anisotropy=4
      return map
    })
    cache.set(name,job.catch(e=>{cache.delete(name);throw e}))
  }
  return cache.get(name)
}
const mesh=n=>asset(n+'.json'),map=n=>asset(n+'.webp')
const clamp=n=>Math.min(1,Math.max(0,n))
function surface(data,kind){
  const geo=new T.BufferGeometry()
  geo.setIndex(data.index)
  geo.setAttribute('uv',new T.Float32BufferAttribute(data.uv,2))
  geo.setAttribute('position',new T.BufferAttribute(new Float32Array(data.points.length*3),3))
  const fibers=['hair','brows','lashes'].includes(kind)
  const mat=new T.MeshStandardMaterial({
    roughness:kind==='eyes'?.22:kind==='skin'?.68:.84,side:T.DoubleSide,
    alphaTest:kind==='eyes'?.6:kind==='hair'?.22:0,alphaToCoverage:kind==='hair',vertexColors:kind==='skin',
    transparent:kind==='lashes'||kind==='brows',opacity:kind==='lashes'?.53:kind==='brows'?.74:1
  })
  if(fibers)mat.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      vec4 strand=texture2D(map,vMapUv);
      float luma=dot(strand.rgb,vec3(.299,.587,.114));
      diffuseColor.rgb*=.12+4.8*pow(luma,.72);
      diffuseColor.a*=strand.a;
    `)
  }
  if(kind==='skin'){
    geo.setAttribute('color',new T.BufferAttribute(new Float32Array(data.points.length*3).fill(1),3))
    mat.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 localPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalPoint=position;')
      shader.fragmentShader='varying vec3 localPoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        float collar=localPoint.y+1.38-0.26*min(1.,localPoint.x*localPoint.x*2.7);
        diffuseColor.rgb=mix(vec3(.024,.031,.052),diffuseColor.rgb,smoothstep(-.002,.002,collar));
      `)
    }
  }
  const obj=new T.Mesh(geo,mat)
  obj.frustumCulled=false
  obj.userData={data,kind,mat}
  return obj
}
function affect(p,t,amount){
  if(!amount)return
  for(let k=0;k<t.length;k+=4){
    const a=t[k]*3
    for(let c=0;c<3;c++)p[a+c]+=t[k+c+1]*amount/10000
  }
}
export class Head{
  constructor(canvas){
    this.renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,preserveDrawingBuffer:true})
    this.renderer.setPixelRatio(Math.min(2,devicePixelRatio))
    this.camera=new T.PerspectiveCamera(26,1,.01,100)
    this.scene=new T.Scene()
    this.pivot=new T.Group()
    this.scene.add(this.pivot)
    this.items={}
    this.clay=new T.MeshStandardMaterial({color:0xd7bba8,roughness:.85,side:T.DoubleSide})
    this.wire=new T.MeshBasicMaterial({color:0x91b5cc,wireframe:true})
    this.scene.add(new T.HemisphereLight(0xfff8f3,0xe3d7e2,1.32))
    const light=(color,power,x,y,z)=>{
      const obj=new T.DirectionalLight(color,power)
      obj.position.set(x,y,z)
      this.scene.add(obj)
      return obj
    }
    this.key=light(0xfff5e9,2.05,-4,3,5)
    light(0xd8e8ff,.64,4,1,3)
    light(0xffe1c5,3.2,2,4,-3)
    this.yaw=-.18
    this.pitch=0
    this.zoom=1
    this.mode='Studio'
    this.version=0
  }
  async load(s){
    const version=++this.version
    const name=s.ancestry+'-'+s.gender+'-'
    const [young,old,skin,eyes,lashes,brows,hair,skinMap,eyeMap,lashMap,browMap,hairMap]=await Promise.all([
      mesh(name+'young'),mesh(name+'old'),mesh('face'),mesh('high-poly'),mesh('eyelashes01'),mesh(s.brows),s.hair&&mesh(s.hair),
      map(name+(s.age>=55?'old':'young')),map(s.iris),map('eyelashes01'),map(s.brows),s.hair&&map(s.hair)
    ])
    if(version!==this.version)return
    this.young=young;this.old=old;this.skin=skin
    for(const [key,data,tex] of [['skin',skin,skinMap],['eyes',eyes,eyeMap],['lashes',lashes,lashMap],['brows',brows,browMap],['hair',hair,hairMap]]){
      let obj=this.items[key]
      if(obj&&obj.userData.data!==data){
        this.pivot.remove(obj);obj.geometry.dispose();obj.userData.mat.dispose()
        delete this.items[key];obj=null
      }
      if(!data)continue
      if(!obj){
        obj=this.items[key]=surface(data,key)
        this.pivot.add(obj)
      }
      obj.userData.mat.map=tex
    }
    this.update(s)
  }
  update(s){
    if(!this.skin)return
    const {targets,top,bottom,front,back,anchors}=this.skin
    const age=clamp((s.age-22)/53)
    const p=Float32Array.from(this.young,(v,i)=>(v+(this.old[i]-v)*age)/10000)
    for(const k of Object.keys(targets)){
      if(!k.endsWith('0'))continue
      const v=s[k.slice(0,-1)]||0
      affect(p,targets[k.slice(0,-1)+(v>0?1:0)],Math.abs(v)*.008)
    }
    affect(p,targets['joy'+s.ancestry],s.joy*.007)
    affect(p,targets['lift'+s.ancestry],s.lift*.007)
    this.base=p
    this.pose=p.slice()
    this.blinkTarget=targets['blink'+s.ancestry]
    this.center=[0,(p[top*3+1]+p[bottom*3+1])/2,(p[front*3+2]+p[back*3+2])/2]
    this.unit=2.2/(p[top*3+1]-p[bottom*3+1])
    this.key.intensity=s.light/35
    this.items.skin.userData.mat.color.set(s.skinColor).multiplyScalar((1+s.tone/175)*(s.ancestry==='african'?1.32:1))
    this.items.brows.userData.mat.color.set(s.browColor)
    this.items.lashes.userData.mat.color.set('#231910')
    if(this.items.hair)this.items.hair.userData.mat.color.set(s.hairColor)
    const colors=this.items.skin.geometry.attributes.color
    const color=new T.Color(s.lipColor)
    const lo=anchors.lower*3,hi=anchors.upper*3,edge=anchors.lip*3
    for(let i=0;i<colors.count;i++){
      const j=this.skin.points[i]*3
      const u=p[j]/p[edge],v=(p[j+1]-(p[lo+1]+p[hi+1])*.5)/Math.abs(p[hi+1]-p[lo+1])
      const amount=clamp((1-u*u-3.2*v*v)*3)*clamp((p[j+2]-p[edge+2]+.015)*15)*s.lipTint*.01
      colors.setXYZ(i,1+(color.r*1.5-1)*amount,1+(color.g*1.5-1)*amount,1+(color.b*1.5-1)*amount)
    }
    colors.needsUpdate=true
    this.refresh(0,true)
  }
  refresh(blink,all=false){
    const p=this.pose
    p.set(this.base)
    affect(p,this.blinkTarget,blink)
    for(const [key,obj] of Object.entries(this.items)){
      if(!all&&key!=='skin'&&key!=='lashes')continue
      const {points,bind,scale}=obj.userData.data
      const attr=obj.geometry.attributes.position
      const a=attr.array
      const sizes=bind&&['x','y','z'].map((dim,c)=>{
        const [i,j,n]=scale[dim]
        return Math.abs(p[3*i+c]-p[3*j+c])/n
      })
      for(let i=0;i<points.length;i++){
        const id=points[i],b=bind&&bind[id]
        for(let c=0;c<3;c++){
          const value=b?p[b[0]*3+c]*b[3]+p[b[1]*3+c]*b[4]+p[b[2]*3+c]*b[5]+b[6+c]*sizes[c]:p[id*3+c]
          a[i*3+c]=(value-this.center[c])*this.unit
        }
      }
      attr.needsUpdate=true
      obj.geometry.computeVertexNormals()
    }
    this.blink=blink
  }
  point(name,side){
    const j=this.skin.anchors[name]*3
    const v=new T.Vector3(...this.center.map((center,i)=>(this.pose[j+i]-center)*this.unit))
    v.x*=side
    return v.applyMatrix4(this.pivot.matrixWorld).project(this.camera)
  }
  draw(motion=0,blink=0,gazeX=0,gazeY=0){
    if(!this.skin)return
    const {camera,renderer,pivot}=this
    const w=renderer.domElement.clientWidth,h=renderer.domElement.clientHeight
    if(!w||!h)return
    if(w!==this.w||h!==this.h){
      renderer.setSize(w,h,false);this.w=w;this.h=h
    }
    camera.aspect=w/h
    camera.position.set(0,-.13,6.8/this.zoom/Math.min(1,camera.aspect*1.22))
    camera.updateProjectionMatrix()
    pivot.rotation.set(this.pitch+motion*.36,this.yaw+motion,0,'YXZ')
    if(blink!==this.blink)this.refresh(blink)
    const eyes=this.items.eyes
    if(this.gazeX!==gazeX||this.gazeY!==gazeY){
      const uv=eyes.geometry.attributes.uv,base=eyes.userData.data.uv
      for(let i=0;i<uv.count;i++){
        const u=base[i*2],v=base[i*2+1]
        if(u>.84&&v<.16)continue
        uv.setXY(i,u-gazeX*.034,v+gazeY*.026)
      }
      uv.needsUpdate=true
      this.gazeX=gazeX;this.gazeY=gazeY
    }
    for(const obj of Object.values(this.items)){
      const {mat,kind}=obj.userData
      obj.material=this.mode==='Wire'?this.wire:this.mode==='Clay'&&['skin','eyes'].includes(kind)?this.clay:mat
      obj.visible=kind!=='hair'||!this.hideHair
    }
    renderer.render(this.scene,camera)
  }
}

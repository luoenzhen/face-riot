// Portrait coordinates are measured in image widths. MediaPipe Z increases away from the camera.
const clamp = n=>Math.min(1,Math.max(0,n))
const mix = (a,b,f)=>a+(b-a)*f
function falloff(x,y) {
  const d=clamp(1-x*x-y*y)
  return d*d*(3-2*d)
}
const lids=[
  [[246,161,160,159,158,157,173],[7,163,144,145,153,154,155]],
  [[398,384,385,386,387,388,466],[382,381,380,374,373,390,249]]
]
const lip=[61,185,40,39,37,0,267,269,270,409,291,375,321,405,314,17,84,181,91,146]
const brows=[[70,63,105,66,107,55,65,52,53,46],[336,296,334,293,300,276,283,282,295,285]]
const eyes=[[33,...lids[0][0],133,...lids[0][1].slice().reverse()],[362,...lids[1][0],263,...lids[1][1].slice().reverse()]]
const size=512
function surface(){
  const c=document.createElement('canvas')
  c.width=c.height=size
  return c.getContext('2d',{willReadFrequently:true})
}
export function source(image,id) {
  const ctx=surface()
  if(id===null){
    const w=Math.min(image.width,image.height)
    ctx.drawImage(image,(image.width-w)/2,(image.height-w)/2,w,w,0,0,size,size)
  }else ctx.drawImage(image,id%3*512+3,Math.floor(id/3)*512+3,506,506,0,0,size,size)
  return ctx.canvas
}
function polygonMask(points,polygons,blur){
  const ctx=surface()
  ctx.filter='blur('+blur+'px)'
  ctx.fillStyle='white'
  for(const polygon of polygons){
    ctx.beginPath()
    for(const i of polygon)ctx.lineTo(points[i][0]*size,points[i][1]*size)
    ctx.closePath()
    ctx.fill()
  }
  return ctx.getImageData(0,0,size,size).data
}
const rgb = hex=>hex&&[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))
export class Portrait {
  constructor(canvas,photo,points,mask,builtin){
    this.ctx=canvas.getContext('2d',{alpha:false})
    canvas.width=canvas.height=size
    this.frame=this.ctx.createImageData(size,size)
    this.builtin=builtin
    this.raw=photo.getContext('2d').getImageData(0,0,size,size).data
    const hair=surface()
    hair.drawImage(mask,0,0,size,size)
    this.hair=hair.getImageData(0,0,size,size).data
    this.lips=polygonMask(points,[lip],2)
    this.brows=polygonMask(points,brows,2)
    this.eyes=polygonMask(points,eyes,0.7)
    this.points=points
    const [l,r]=[points[468],points[473]]
    this.unit=(r[0]-l[0])/.21
    this.cx=(r[0]+l[0])/2
    this.cy=(r[1]+l[1])/2
    // Keep the iris texture within the eyelid rim. Extend the mesh over scalp, neck and shoulders.
    this.mesh=points.slice(0,468)
    for(let yi=0;yi<=30;yi++)for(let xi=0;xi<=30;xi++){
      const x=xi/30,y=yi/30
      const dx=(x-this.cx)/this.unit,dy=(y-this.cy)/this.unit
      const d=Math.hypot(dx/.255,(dy-.055)/.355)
      let distance=Infinity,nearZ=0
      for(let j=0;j<468;j++){
        const point=points[j],dist=(point[0]-x)**2+(point[1]-y)**2
        if(dist<distance){distance=dist;nearZ=point[2]}
      }
      distance=Math.sqrt(distance)/this.unit
      if((d<1||distance<.041)&&xi*yi!==0&&xi<30&&yi<30)continue
      const shell=(.17-.23*clamp(1-(dx/.26)**2))*this.unit
      const z=mix(nearZ,shell,clamp(distance*4))
      this.mesh.push([x,y,z])
    }
    // A portrait cannot expose the back of a cheek. Round the silhouette so
    // near-coincident contour vertices do not cross during small head turns.
    this.mesh=this.mesh.map(([x,y,z])=>{
      const dx=(x-this.cx)/this.unit,dy=(y-this.cy)/this.unit
      const r=Math.hypot(dx/.26,(dy-.06)/.37)
      const side=clamp((r-.48)*2.6)
      const depth=this.unit*(.145*Math.min(1,r*r)-.018)
      // Filter subpixel depth jumps along the lip and nostril seams.
      let total=0,weight=0
      if(side<1)for(const [px,py,pz] of points){
        const w=falloff((x-px)/(.065*this.unit),(y-py)/(.065*this.unit))
        total+=w*pz
        weight+=w
      }
      return [x,y,mix(weight?total/weight:z,depth,side*side*(3-2*side))]
    })
    this.tris=Delaunator.from(this.mesh).triangles
    this.dest=new Float32Array(this.mesh.length*2)
    this.depth=new Float32Array(this.mesh.length)
    this.zBuffer=new Float32Array(size*size)
    this.texture=new Uint8ClampedArray(this.raw.length)
    this.uv=this.mesh.map(([x,y])=>[x*size-.5,y*size-.5])
    this.areas=new Float32Array(this.tris.length/3)
    for(let k=0;k<this.tris.length;k+=3){
      const [x,y]=this.uv[this.tris[k]],[bx,by]=this.uv[this.tris[k+1]],[cx,cy]=this.uv[this.tris[k+2]]
      this.areas[k/3]=((by-y)*(cx-x)-(bx-x)*(cy-y))*.22
    }
  }
  paint(s){
    const {raw,texture,hair,lips,brows,eyes,points:p}=this
    const bg=rgb(s.background),dye=rgb(s.dye),iris=rgb(s.iris),lipstick=rgb(s.lip),brow=rgb(s.brow)
    for(let i=0;i<raw.length;i+=4){
      const x=(i/4%size+.5)/size,y=(Math.floor(i/4/size)+.5)/size
      const r=raw[i],g=raw[i+1],b=raw[i+2],v=.299*r+.587*g+.114*b
      const back=this.builtin?clamp((b-Math.max(r,g)-29)/120):0
      const dy=(y-this.cy)/this.unit
      const tips=this.builtin?clamp((-dy-.12)*9)*clamp((90-v)/55):0
      const h=Math.max(tips,clamp((hair[i]/255-.08)*1.23))*(1-back)*(this.builtin?clamp((.145-dy)*12):1)
      const skin=clamp((r-b+6)/35)*(1-h)*(1-eyes[i]/255)
      const eye=x<this.cx?468:473
      const radius=Math.abs(p[eye+1][0]-p[eye][0])
      const dist=Math.hypot(x-p[eye][0],y-p[eye][1])/radius
      const ring=eyes[i]/255*clamp((1-dist)*5)*clamp((dist-.33)*7)*clamp((170-v)/80)
      for(let c=0;c<3;c++){
        let t=raw[i+c]
        t+=skin*(s.tone*.48+s.warmth*[.27,.04,-.3][c])
        if(dye)t=mix(t,v*.62+dye[c]*(.35+v/280),h*.94)
        if(brow)t=mix(t,v*.46+brow[c]*.58,brows[i]/255*clamp((165-v)/95))
        if(lipstick)t=mix(t,lipstick[c]*(.24+v/240)+v*.2,lips[i]/255*.8*clamp((r-g+8)/54))
        if(iris)t=mix(t,iris[c]*(.31+v/300)+v*.32,ring*.85)
        if(bg){
          if(c===2&&back>0)t=Math.min(t,Math.max(r,g)+12)
          t=mix(t,bg[c],back)
        }
        texture[i+c]=t
      }
    }
  }
  pose(s){
    const {points:p,cx,cy,unit:u}=this
    const [nx,ny]=p[4],[mx,my]=p[13]
    this.base=this.mesh.map(([x,y,z])=>{
      const dx=(x-cx)/u,dy=(y-cy)/u
      const [ex,ey]=p[x<cx?468:473],side=x<cx?-1:1
      const a=(x-ex)/u,b=(y-ey)/u
      const eye=falloff(a/.103,b/.066)
      const brow=falloff(a/.128,(b+.052)/.055)
      const nose=falloff((x-nx)/(.117*u),(y-ny)/(.123*u))
      const mouth=falloff((x-mx)/(.16*u),(y-my)/(.085*u))
      const bridge=falloff((x-nx)/(.08*u),(y-ny+.075*u)/(.13*u))
      const scalp=clamp((-dy-.09)*6)*clamp((.5-Math.abs(dx))*7)*clamp((.54+dy)*8)
      const lipEdge=clamp(Math.abs(x-mx)/(.078*u))
      const jaw=falloff((Math.abs(dx)-.17)/.145,(dy-.21)/.18)
      const ox=eye*(a*s.eyeSize*.003+side*s.spacing*.00018)
        +nose*(x-nx)/u*s.noseWidth*.006+bridge*(x-nx)/u*s.bridge*.004
        +mouth*(x-mx)/u*s.width*.004+scalp*(dx*s.volume*.002+s.sweep*.00062)
        +side*jaw*s.jaw*.00034
      const oy=eye*(b*(s.eyeSize+s.open)*.003-side*a*s.tilt*.003)
        +brow*(-s.lift*.00024+(b+.052)*s.thick*.006-s.arch*.00022*falloff((a-side*.03)/.05,0))
        +nose*s.length*.00022+mouth*((y-my)/u*s.fullness*.004-s.smile*.00028*lipEdge*lipEdge)
        +scalp*(s.fringe*.00065*clamp((dy+.4)*8)-s.height*.00025)
      const weight=clamp((.49-Math.abs(dx))*6)*clamp((.51-dy)*6)*clamp(Math.min(x,y,1-x,1-y)*10)
      const edge=clamp(Math.min(x,y,1-x,1-y)*18)
      return [x+ox*u*edge,y+oy*u*edge,z,weight]
    })
    this.blink=new Float32Array(this.base.length)
    for(const [upper,lower] of lids)upper.forEach((id,j)=>{
      const d=this.base[lower[j]][1]-this.base[id][1]
      this.blink[id]=d*.76
      this.blink[lower[j]]=-d*.22
    })
  }
  draw(yaw,pitch,blink,zoom){
    const {cx,cy,unit:u,base,dest,blink:lid}=this
    const cos=Math.cos(yaw),sin=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch)
    for(let i=0;i<base.length;i++){
      const [x,y,z,w]=base[i]
      const depth=.117*u-z,dx=x-cx,dy=y-cy
      const tx=dx*cos+depth*sin
      const ty=dy*cp+(depth*cos-dx*sin)*sp
      this.depth[i]=(depth*cos-dx*sin)*cp-dy*sp
      dest[2*i]=((mix(x,cx+tx,w)-.5)*zoom+.5)*size
      dest[2*i+1]=((mix(y,cy+ty,w)+lid[i]*blink-.5)*zoom+.5)*size
    }
    this.constrain(zoom,blink)
    this.raster()
    this.ctx.putImageData(this.frame,0,0)
  }
  // Preserve a minimum projected area when several edits compress the same region.
  constrain(zoom,blink){
    const {dest:d,tris,areas}=this
    const scale=zoom*zoom*(1-.96*blink)
    for(let pass=0;pass<32;pass++){
      let settled=true
      for(let k=0;k<tris.length;k+=3){
        const a=2*tris[k],b=2*tris[k+1],c=2*tris[k+2]
        const bx=d[b]-d[a],by=d[b+1]-d[a+1],cx=d[c]-d[a],cy=d[c+1]-d[a+1]
        const gap=areas[k/3]*scale-(by*cx-bx*cy)
        if(gap<=.001)continue
        settled=false
        const f=gap/(bx*bx+by*by+cx*cx+cy*cy+(bx-cx)**2+(by-cy)**2+.0001)
        d[a]+=f*(cy-by);d[a+1]+=f*(bx-cx)
        d[b]-=f*cy;d[b+1]+=f*cx
        d[c]+=f*by;d[c+1]-=f*bx
      }
      if(settled)break
    }
  }
  // Affine texture interpolation over the projected triangular facets, including on devices without WebGL.
  raster(){
    const {dest:d,tris,uv,texture:t,zBuffer,depth}=this,out=this.frame.data
    out.set(t)
    zBuffer.fill(-Infinity)
    for(let k=0;k<tris.length;k+=3){
      const a=tris[k],b=tris[k+1],c=tris[k+2]
      const x=d[2*a],y=d[2*a+1],bx=d[2*b],by=d[2*b+1],cx=d[2*c],cy=d[2*c+1]
      const det=(bx-x)*(cy-y)-(cx-x)*(by-y)
      if(Math.abs(det)<.00001)continue
      const x0=Math.max(0,Math.floor(Math.min(x,bx,cx))),x1=Math.min(size,Math.ceil(Math.max(x,bx,cx)))
      const y0=Math.max(0,Math.floor(Math.min(y,by,cy))),y1=Math.min(size,Math.ceil(Math.max(y,by,cy)))
      const ax=(cy-y)/det,ay=(x-cx)/det,dx=(y-by)/det,dy=(bx-x)/det
      const [su,sv]=uv[a],du=uv[b][0]-su,dv=uv[b][1]-sv,eu=uv[c][0]-su,ev=uv[c][1]-sv
      for(let j=y0;j<y1;j++){
        let m=(x0+.5-x)*ax+(j+.5-y)*ay,n=(x0+.5-x)*dx+(j+.5-y)*dy
        for(let i=x0;i<x1;i++,m+=ax,n+=dx){
          if(m<-.00001||n<-.00001||m+n>1.00001)continue
          const index=j*size+i
          const z=depth[a]*(1-m-n)+depth[b]*m+depth[c]*n
          if(z<zBuffer[index])continue
          zBuffer[index]=z
          const px=Math.max(0,Math.min(size-1.001,su+m*du+n*eu))
          const py=Math.max(0,Math.min(size-1.001,sv+m*dv+n*ev))
          const fx=px-(px|0),fy=py-(py|0)
          let q=((py|0)*size+(px|0))*4,o=(j*size+i)*4
          for(let h=0;h<3;h++,q++,o++)out[o]=mix(mix(t[q],t[q+4],fx),mix(t[q+2048],t[q+2052],fx),fy)
          out[o]=255
        }
      }
    }
  }
}

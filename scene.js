import * as T from 'three'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'
export function setup(canvas){
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true})
 renderer.setPixelRatio(Math.min(devicePixelRatio,2))
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.01,100)
 const controls=new OrbitControls(cam,canvas)
 controls.enablePan=false;controls.maxPolarAngle=Math.PI*.49;controls.minZoom=.35;controls.maxZoom=6
 controls.touches.TWO=T.TOUCH.DOLLY_ROTATE
 function render(){renderer.render(scene,cam)}
 controls.addEventListener('change',render)
 scene.add(new T.HemisphereLight(0xfffaff,0xffe1cb,1.65))
 const sun=new T.DirectionalLight(0xfff8ec,2.05)
 sun.position.set(-3,7,4);scene.add(sun)
 const cube=new T.BoxGeometry()
 function texture(type){
  const c=document.createElement('canvas');c.width=c.height=512
  const ctx=c.getContext('2d')
  function rect(color,...a){ctx.fillStyle=color;ctx.fillRect(...a)}
  if(type==='shadow'){
   ctx.filter='blur(20px)';rect('#38414a65',60,60,392,392)
  }else{
   rect(type==='wood'?'#cc9258':'#e3af73',0,0,512,512)
   for(let i=0;i<21000;i++)rect(Math.random()>.5?'#fff2':'#76391217',Math.random()*512,Math.random()*512,type==='wood'?70:2,type==='wood'?.4:2)
   if(type==='top'||type==='front'){
    rect('#ffdea4ab',211,0,90,type==='top'?512:72)
    if(type==='top')rect('#85593488',254,0,4,512)
   }
   if(type==='front'||type==='side'){
    ctx.fillStyle='#614124';ctx.font='bold 64px sans-serif';ctx.fillText('↑↑',32,436);rect('#614124',34,448,83,6)
    if(type==='front'){
     rect('#fff9ed',326,281,145,172)
     for(let x=339;x<459;x+=5)rect('#423329',x,373,1+Math.random()*4,59)
     for(let y=300;y<352;y+=14)rect('#796653',339,y,Math.random()*60+51,6)
    }
   }
   for(let i=0;i<16;i++){ctx.strokeStyle='rgba(68,34,8,'+(.32/(1+i))+')';ctx.lineWidth=2;ctx.strokeRect(i,i,512-2*i,512-2*i)}
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return type==='shadow'?new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}):new T.MeshLambertMaterial({map})
 }
 const [front,side,top,wood,shadow]=['front','side','top','wood','shadow'].map(texture)
 const border=new T.LineBasicMaterial({color:0x947448})
 const outline=new T.EdgesGeometry(cube)
 let group,mesh,size=1
 function resize(){
  const W=canvas.clientWidth,H=canvas.clientHeight
  if(!W||!H)return
  renderer.setSize(W,H,false)
  const v=size*Math.max(1,H/W*1.1)
  Object.assign(cam,{left:-v*W/H,right:v*W/H,top:v,bottom:-v})
  cam.updateProjectionMatrix();render()
 }
 new ResizeObserver(resize).observe(canvas)
 function reset(){cam.position.set(4.5,4.1,7);cam.zoom=1;controls.update();resize()}
 reset()
 function build(q,plan,cells){
  if(group){scene.remove(group);mesh.dispose()}
  group=new T.Group();scene.add(group)
  const {W,D,h,p,t}=q,B=p?t:0,H=p?h*plan.layers:q.H
  const scale=1/Math.max(W,D,H+B)
  group.scale.setScalar(scale);group.position.set(-W/2,(B-H)/2,-D/2).multiplyScalar(scale)
  size=scale*Math.max((H+B)*.82+Math.hypot(W,D)*.54,Math.max(W,D)*1.02)*.56
  function block(x,y,z,w,l,d,mat=wood){
   const o=new T.Mesh(cube,mat);o.scale.set(w,l,d);o.position.set(x+w/2,y+l/2,z+d/2);group.add(o)
  }
  block(-W*.16,-B-1,-D*.16,W*1.32,.2,D*1.32,shadow)
  if(p&&B){
   for(let i=0;i<3;i++){
    block(W*.43*i,-B,0,W*.14,B*.18,D)
    for(let j=0;j<3;j++)block(W*.43*i,-B*.82,D*.43*j,W*.14,B*.64,D*.14)
    block(0,-B*.35,D*.43*i,W,B*.17,D*.14)
   }
   for(let i=0;i<8;i++)block(i*W*.127,-B*.18,0,W*.111,B*.18,D)
  }else{
   const lines=new T.LineSegments(outline,border);lines.scale.set(W,p?0:H,D);lines.position.set(W/2,p?0:H/2,D/2);group.add(lines)
   if(!p)block(0,-2,0,W,2,D)
  }
  mesh=new T.InstancedMesh(cube,[side,side,top,top,front,front],plan.total)
  const o=new T.Object3D()
  for(let i=0;i<plan.total;i++){
   const {x,z,w,d,r}=cells[i%cells.length]
   o.position.set(x+w/2,(Math.floor(i/cells.length)+.5)*h,z+d/2)
   o.rotation.y=r?Math.PI/2:0;o.scale.set(q.w*.996,h*.994,q.d*.996);o.updateMatrix();mesh.setMatrixAt(i,o.matrix)
  }
  mesh.frustumCulled=false;group.add(mesh);resize()
 }
 return {build,reset,zoom(f){cam.zoom=T.MathUtils.clamp(cam.zoom*f,.35,6);resize()},show(n){mesh.count=n;render()}}
}

import {readGlbAccessor} from './glb-accessor.js';
import * as THREE from './assets/three/three.module.js';

export async function renderAnatomyMesh({canvas,source,overlay,viewer,preview=false}){
 let renderer;
 try{
  renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true});
 }catch{return false;}
 try{
  const response=await fetch(source);
  if(!response.ok)throw Error('Model request failed');
  const bytes=await response.arrayBuffer();
  if(!viewer.isConnected){renderer.dispose();return false;}
  const scene=new THREE.Scene();
  const group=new THREE.Group(), content=new THREE.Group();
  group.add(content);scene.add(group);
  const isFbx=source.endsWith('.fbx');
  let mixer;
  if(isFbx){
   const {FBXLoader}=await import('./assets/three/FBXLoader.js');
   const model=new FBXLoader().parse(bytes,new URL('.',new URL(source,location.href)).href);
   content.add(model);
   if(model.animations.length){
    mixer=new THREE.AnimationMixer(model);
    mixer.clipAction(model.animations[0]).play();
   }
  }else{
  const length=new DataView(bytes).getUint32(12,true);
  const meta=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,20,length)));
  const start=28+length;
  const read=(index,Type,width)=>readGlbAccessor(bytes,meta,start,index,Type,width);
  const meshes=meta.meshes.flatMap(mesh=>mesh.primitives.map(primitive=>({primitive,name:mesh.name})));
  for(const {primitive,name} of meshes){
   const geometry=new THREE.BufferGeometry();
   geometry.setAttribute('position',new THREE.BufferAttribute(read(primitive.attributes.POSITION,Float32Array,3),3));
   const IndexArray=meta.accessors[primitive.indices].componentType===5125?Uint32Array:Uint16Array;
   geometry.setIndex(new THREE.BufferAttribute(read(primitive.indices,IndexArray,1),1));
   if(primitive.attributes.NORMAL!==undefined)geometry.setAttribute('normal',new THREE.BufferAttribute(read(primitive.attributes.NORMAL,Float32Array,3),3));
   else geometry.computeVertexNormals();
   const [r,g,b]=meta.materials[primitive.material].pbrMetallicRoughness.baseColorFactor;
   const mat=new THREE.MeshStandardMaterial({color:new THREE.Color(r,g,b),roughness:.48,metalness:0,side:THREE.DoubleSide});
   const mesh=new THREE.Mesh(geometry,mat);
   mesh.name=name??'';
   content.add(mesh);
  }
  }
  const box=new THREE.Box3().setFromObject(content);
  const center=box.getCenter(new THREE.Vector3());
  const span=box.getSize(new THREE.Vector3());
  const fit=1.65/Math.max(span.x,span.y,span.z);
  content.position.copy(center).multiplyScalar(-fit);
  content.scale.setScalar(fit);
  scene.add(new THREE.HemisphereLight(0xffeee5,0x717b8a,1.65));
  const key=new THREE.DirectionalLight(0xfff3eb,2.35);
  key.position.set(-2,3,4);scene.add(key);
  const fill=new THREE.DirectionalLight(0xb2d7ff,.8);
  fill.position.set(2,0,2);scene.add(fill);
  const rim=new THREE.DirectionalLight(0xc2edff,1.15);
  rim.position.set(1,2,-3);scene.add(rim);
  const camera=new THREE.OrthographicCamera(-1,1,1,-1,.01,30);
  camera.position.z=4;
  renderer.setClearColor(0x000000,0);
  renderer.setPixelRatio(Math.min(devicePixelRatio,overlay?1.5:2));
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=.9;
  const mode=source.match(/\/(heart|lungs|stomach|pancreas)(?:-(?:lite|detail))?\.glb/)?.[1];
  let playing=Boolean(!preview&&(mode||isFbx)&&mode!=="pancreas"&&!matchMedia('(prefers-reduced-motion: reduce)').matches),startTime=performance.now();
  let zoom=1,yaw=overlay?0:.3,pitch=overlay?0:.06,pending=0;
  const draw=time=>{
   pending=0;
   const width=canvas.clientWidth,height=canvas.clientHeight;
   if(!width||!height)return;
   const ratio=width/height;
   camera.left=-Math.max(1,ratio);camera.right=-camera.left;
   camera.top=Math.max(1,1/ratio);camera.bottom=-camera.top;
   camera.zoom=zoom;camera.updateProjectionMatrix();
   renderer.setSize(width,height,false);
   group.rotation.set(pitch,yaw+(playing&&isFbx&&!mixer ? .19*Math.sin((time-startTime)/900) : 0),0);
   const t=(time-startTime)/1000;
   const beat=Math.exp(-(((t%1)-.16)**2)/.008);
   const breath=.5-.5*Math.cos(2*Math.PI*t/4.5);
   if(playing&&mode==='heart')group.scale.set(1-.12*beat,1-.075*beat,1-.10*beat);
   else if(playing&&mode==='lungs')group.scale.set(1+.12*breath,1+.075*breath,1+.10*breath);
   else if(playing&&mode==='stomach')group.scale.set(1+.07*Math.sin(t*2.5),1,1+.045*Math.cos(t*2.5));
   else group.scale.set(1,1,1);
   if(playing&&mixer)mixer.setTime(Math.max(0,t));
   if(viewer.dataset.heartLayer)for(const mesh of content.children){
    mesh.visible=globalThis.heartPartVisible(mesh.name,Number(viewer.dataset.heartLayer));
   }
   if(mode==="pancreas"){
    const duct=content.getObjectByName("pancreatic-duct");
    if(duct)duct.material.emissive.setScalar(playing ? .18+.14*Math.sin(t*5) : 0);
   }
   renderer.render(scene,camera);
   canvas.dataset.drawn="true";
   if(playing)refresh();
  };
  function refresh(){if(!pending)pending=requestAnimationFrame(draw);}
  viewer.atlasFallback={refresh,reset(){yaw=overlay?0:.3;pitch=overlay?0:.06;zoom=1;refresh();},animate(active){playing=active&&Boolean(mode||isFbx);startTime=performance.now();refresh();}};
  if(!overlay){
   const fingers=new Map();
   let distance=0;
   canvas.addEventListener('pointerdown',e=>{fingers.set(e.pointerId,[e.clientX,e.clientY]);distance=0;canvas.setPointerCapture(e.pointerId);});
   canvas.addEventListener('pointermove',e=>{
    const previous=fingers.get(e.pointerId);
    if(!previous)return;
    fingers.set(e.pointerId,[e.clientX,e.clientY]);
    if(fingers.size===2){
     const [a,b]=fingers.values();
     const gap=Math.hypot(a[0]-b[0],a[1]-b[1]);
     if(gap>0&&distance)zoom=THREE.MathUtils.clamp(zoom*gap/distance,.6,2.5);
     distance=gap;
    }else{
     yaw+=(e.clientX-previous[0])*.013;
     pitch=THREE.MathUtils.clamp(pitch+(e.clientY-previous[1])*.01,-1.2,1.2);
    }
    refresh();
   });
   for(const event of ['pointerup','pointercancel'])canvas.addEventListener(event,e=>{fingers.delete(e.pointerId);distance=0;});
   canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=THREE.MathUtils.clamp(zoom-e.deltaY*.001,.6,2.5);refresh();},{passive:false});
   canvas.addEventListener('keydown',e=>{
    const actions={ArrowLeft:()=>yaw-=.14,ArrowRight:()=>yaw+=.14,ArrowUp:()=>pitch-=.14,ArrowDown:()=>pitch+=.14,'+':()=>zoom=Math.min(2.5,zoom+.1),'-':()=>zoom=Math.max(.6,zoom-.1)};
    if(actions[e.key]){e.preventDefault();actions[e.key]();refresh();}
   });
  }
  viewer.before(canvas);
  try{draw(performance.now());}catch(error){canvas.remove();throw error;}
  if(viewer.dataset.pancreasFlow==="true")viewer.atlasFallback.animate(true);
  const resize=new ResizeObserver(refresh);resize.observe(canvas);
  const cleanup=new MutationObserver(()=>{
   if(canvas.isConnected)return;
   cancelAnimationFrame(pending);
   resize.disconnect();cleanup.disconnect();
   mixer?.stopAllAction();
   content.traverse(mesh=>{if(!mesh.isMesh)return;mesh.geometry.dispose();for(const mat of [mesh.material].flat())mat.dispose();});
   renderer.dispose();renderer.forceContextLoss();
  });
  cleanup.observe(document.querySelector('#app'),{childList:true});
  if(playing)viewer.closest('.split')?.querySelector('[data-animate]')?.setAttribute('aria-pressed','true');
  return true;
 }catch{
  renderer.dispose();renderer.forceContextLoss();return false;
 }
}


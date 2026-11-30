// Software rendering keeps the atlas usable in browsers with unavailable WebGL.
async function activateAtlasFallback(viewer, status, {overlay=false,preview=false}={}) {
 const stage = viewer.parentElement;
 if (!stage.isConnected || stage.querySelector('canvas.fallback')) return;
 const makeCanvas=()=>{
  const canvas=document.createElement('canvas');
  canvas.className='fallback';
  canvas.tabIndex=overlay?-1:0;
  canvas.setAttribute('aria-label',viewer.getAttribute('alt'));
  return canvas;
 };
 const source=viewer.getAttribute('src');
 if(source.includes('/anatomy/')){
  try{
   const {renderAnatomyMesh}=await import('./anatomy-webgl.js?v=separate-views');
   if(await renderAnatomyMesh({canvas:makeCanvas(),source,overlay,viewer,preview})){
    if(status&&!overlay)status.textContent='';
    return;
   }
  }catch{}
 }
 if(!stage.isConnected)return;
 const canvas=makeCanvas();
 const context=canvas.getContext('2d');
 if(!context){if(status)status.textContent=t('3D модельді көрсету мүмкін болмады.','Не удалось показать 3D-модель.','Unable to display the 3D model.');return;}
 try {
  const simulation=source.endsWith('.fbx')?'brain':source.match(/\/(heart|lungs|stomach|pancreas)(?:-(?:lite|detail))?\.glb$/)?.[1];
  const response = await fetch(source.endsWith('.fbx')?'assets/anatomy/brain-nih3d-fallback.glb':source);
  if (!response.ok) throw new Error('Model request failed');
  const buffer = await response.arrayBuffer();
  if (!stage.isConnected || stage.querySelector('canvas.fallback')) return;
  const header = new DataView(buffer);
  const length = header.getUint32(12, true);
  const meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,length)));
  const start = 28 + length;
  const {readGlbAccessor}=await import('./glb-accessor.js');
  if(!stage.isConnected||stage.querySelector('canvas.fallback'))return;
  const array=(index,Type,count)=>readGlbAccessor(buffer,meta,start,index,Type,count);
  const bounds = [Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
  const surfaces = meta.meshes.flatMap(mesh=>mesh.primitives.map(p=>({p,name:mesh.name}))).map(({p,name}) => {
   const colors = meta.materials[p.material].pbrMetallicRoughness.baseColorFactor;
   const points = array(p.attributes.POSITION, Float32Array, 3);
   const normals = p.attributes.NORMAL===undefined?null:array(p.attributes.NORMAL,Float32Array,3);
   const IndexArray = meta.accessors[p.indices].componentType===5125?Uint32Array:Uint16Array;
   const segments = array(p.indices, IndexArray, 1);
   const a = meta.accessors[p.attributes.POSITION];
   for (let i=0;i<3;i++) {
    bounds[i]=Math.min(bounds[i],a.min[i]);
    bounds[i+3]=Math.max(bounds[i+3],a.max[i]);
   }
   return {points,segments,colors,normals,name};
  });
  const center = bounds.slice(0,3).map((v,i)=>(v+bounds[3+i])/2);
  const extent = Math.max(...bounds.slice(0,3).map((v,i)=>bounds[i+3]-v));
  const initialYaw=overlay?0:.3;
  let yaw=initialYaw, pitch=overlay?0:.06, zoom=1, playing=false, started=0;
  let queued=false,lastDraw=-Infinity;
  function draw(now) {
   queued=false;
   if(!canvas.isConnected) return;
   if(overlay&&playing&&now-lastDraw<40){queued=true;requestAnimationFrame(draw);return;}
   lastDraw=now;
   const width=canvas.clientWidth;
   const height=canvas.clientHeight;
   if(!width||!height)return;
   canvas.width=width;
   canvas.height=height;
   const scale=Math.min(width,height)*(overlay?.96:.8)*zoom/extent;
   const time=(now-started)/1000;
   const cycle=time%1;
   const pulse=Math.exp(-((cycle-.16)**2)/.008);
   const breath=.5-.5*Math.cos(2*Math.PI*time/4.5);
   const deformation=playing?{
    heart:[1-.12*pulse,1-.075*pulse,1-.10*pulse],
    lungs:[1+.12*breath,1+.075*breath,1+.10*breath],
    stomach:[1+.07*Math.sin(time*2.5),1,1+.045*Math.cos(time*2.5)]
   }[simulation]??[1,1,1]:[1,1,1];
   const angle=yaw+(playing&&simulation==='brain'?.19*Math.sin(time/.9):0); const cy=Math.cos(angle), sy=Math.sin(angle), cp=Math.cos(pitch), sp=Math.sin(pitch);
   const triangles=[];
   for(const {points,segments,colors,normals,name} of surfaces){
    if(viewer.dataset.heartLayer&&!heartPartVisible(name??'',Number(viewer.dataset.heartLayer)))continue;
    const projected=[];
    for(let i=0;i<points.length;i+=3){
     const x=(points[i]-center[0])*deformation[0], y=(points[i+1]-center[1])*deformation[1], z=(points[i+2]-center[2])*deformation[2];
     const h=x*cy+z*sy, depth=z*cy-x*sy;
     projected.push([h, y*cp-depth*sp, y*sp+depth*cp]);
    }
    for(let i=0;i<segments.length;i+=3){
     const a=projected[segments[i]],b=projected[segments[i+1]],c=projected[segments[i+2]];
     const u=b.map((v,j)=>v-a[j]),v=c.map((w,j)=>w-a[j]);
     const nx=u[1]*v[2]-u[2]*v[1], ny=u[2]*v[0]-u[0]*v[2], nz=u[0]*v[1]-u[1]*v[0];
     if(nz<=0) continue;
     let light=(nz+.35*ny-.27*nx)/Math.hypot(nx,ny,nz);
     if(normals){
      const k=segments[i]*3,l=segments[i+1]*3,m=segments[i+2]*3;
      const nx=normals[k]+normals[l]+normals[m],ny=normals[k+1]+normals[l+1]+normals[m+1],nz=normals[k+2]+normals[l+2]+normals[m+2];
      const horizontal=nx*cy+nz*sy, depth=nz*cy-nx*sy;
      const vertical=ny*cp-depth*sp, front=ny*sp+depth*cp;
      const length=Math.hypot(horizontal,vertical,front);
      if(length)light=(front+.35*vertical-.27*horizontal)/length;
     }
     const bright=.38+.70*Math.max(0,light);
     const ductPulse=playing&&simulation==="pancreas"&&name==="pancreatic-duct" ? .18+.12*Math.sin(time*5) : 0;
     triangles.push({a,b,c,z:(a[2]+b[2]+c[2])/3,color:'rgb('+colors.slice(0,3).map(x=>Math.round(255*Math.pow(Math.min(1,x*bright+ductPulse),.65))).join(',')+')'});
    }
   }
   triangles.sort((a,b)=>a.z-b.z);
   for(const face of triangles){
    context.beginPath();
    [face.a,face.b,face.c].forEach(([x,y],i)=>context[i?'lineTo':'moveTo'](width/2+x*scale,height/2-y*scale));
    context.closePath();
    context.fillStyle=face.color;
    context.strokeStyle=face.color;
    context.lineWidth=.65;
    context.fill();context.stroke();
   }
   if(triangles.length)canvas.dataset.drawn="true";
   if(playing){queued=true;requestAnimationFrame(draw);}
  }
  const refresh=()=>{if(!queued){queued=true;requestAnimationFrame(draw);}};
  let previous=null;
  const touches=new Map();
  canvas.addEventListener('pointerdown',e=>{
   touches.set(e.pointerId,[e.clientX,e.clientY]);previous=null;
   canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove',e=>{
   if(!touches.has(e.pointerId))return;
   const last=touches.get(e.pointerId);
   touches.set(e.pointerId,[e.clientX,e.clientY]);
   if(touches.size===2){
    const [a,b]=touches.values();
    const gap=Math.hypot(a[0]-b[0],a[1]-b[1]);
    if(previous&&gap>0)zoom=Math.max(.6,Math.min(2.5,zoom*gap/previous));
    previous=gap;
   }else{
    yaw+=(e.clientX-last[0])*.013;
    pitch=Math.max(-1.1,Math.min(1.1,pitch+(e.clientY-last[1])*.01));
   }
   refresh();
  });
  for(const end of ['pointerup','pointercancel'])canvas.addEventListener(end,e=>{touches.delete(e.pointerId);previous=null;});
  canvas.addEventListener('wheel',e=>{e.preventDefault();zoom=Math.max(.6,Math.min(2.5,zoom-e.deltaY*.001));refresh();},{passive:false});
  canvas.addEventListener('keydown',e=>{
   const keys={ArrowLeft:()=>yaw-=.14,ArrowRight:()=>yaw+=.14,ArrowUp:()=>pitch-=.14,ArrowDown:()=>pitch+=.14,'+':()=>zoom=Math.min(2.5,zoom+.1),'-':()=>zoom=Math.max(.6,zoom-.1)};
   if(keys[e.key]){e.preventDefault();keys[e.key]();refresh();}
  });
  viewer.atlasFallback={refresh,reset(){yaw=initialYaw;pitch=overlay?0:.06;zoom=1;refresh();},animate(active){playing=active;started=performance.now();refresh();}};
  viewer.style.visibility='hidden';
  viewer.before(canvas);
  if(viewer.dataset.pancreasFlow==="true")viewer.atlasFallback.animate(true);
  if(status)status.textContent='';
  const observer=new ResizeObserver(()=>{if(!canvas.isConnected)observer.disconnect();else refresh();});
  observer.observe(canvas);
  if(simulation && simulation!=="pancreas" && !preview && !matchMedia('(prefers-reduced-motion: reduce)').matches){
   viewer.atlasFallback.animate(true);
   stage.closest('.split')?.querySelector('[data-animate]')?.setAttribute('aria-pressed','true');
  }
  refresh();
 }catch{
  if(status&&stage.isConnected)status.textContent=t('3D модель жүктелмеді.','3D-модель не загрузилась.','The 3D model could not load.');
 }
}




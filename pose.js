// Pose landmarks are processed in the browser. Camera frames stay on the device.
const poseLibrary = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21';
const poseModel = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
let poseSession;
const abdomenOrgans=['liver','stomach','kidneys','pancreas','spleen'];
function positionPoseMarker(overlay,id,x,y){
 const marker=overlay.querySelector('[data-pose-organ="'+id+'"]');
 marker.style.left=Math.min(94,Math.max(6,x))+'%';
 marker.style.top=Math.min(92,Math.max(8,y))+'%';
}
function showTargetOrgan(overlay,id,point){
 overlay.hidden=!id;
 for(const marker of overlay.querySelectorAll('[data-pose-organ]')){
  marker.hidden=marker.dataset.poseOrgan!==id;
 }
 if(id)positionPoseMarker(overlay,id,point.x*100,point.y*100);
 if(id){
  const marker=overlay.querySelector('[data-pose-organ="'+id+'"]');
  marker.style.setProperty('--organ-width',Math.min(id==='brain'?42:52,point.width*100)+'%');
  marker.style.setProperty('--organ-roll',Math.min(28,Math.max(-28,point.roll??0))+'deg');
  marker.style.setProperty(id==='brain'?'--brain-yaw':'--torso-yaw',(point.yaw??0)+'deg');
  const model=marker.querySelector('[data-organ-model]');
  if(model&&!model.dataset.loading){
   model.dataset.loading='true';
   activateAtlasFallback(model,document.querySelector('#pose-status'),{overlay:true});
  }
 }
}
function chooseCameraOrgan(candidates,activeId){
 const distance=([id,p])=>Math.hypot(p.x-.5,p.y-.5)-(id===activeId ? .025 : 0);
 const ranked=Object.entries(candidates).sort((a,b)=>distance(a)-distance(b));
 const target=ranked.find(item=>item[0]==='brain'||distance(item)<.4);
 return target?{id:target[0],point:target[1]}:null;
}
function organsFromTorso(shoulderA,shoulderB,hips,width,height,nose){
 // The feed is unmirrored. In the front view, the person's left is screen-right.
 const [left,right]=shoulderA.x<=shoulderB.x?[shoulderA,shoulderB]:[shoulderB,shoulderA];
 const x=(left.x+right.x)*.5,y=(left.y+right.y)*.5;
 const dx=right.x-left.x,dy=right.y-left.y;
 const span=Math.hypot(dx,dy*height/width);
 const depth=hips?Math.max(span*.65*width/height,hips.y-y):span*.88*width/height;
 const lean=hips?hips.x-x:0;
 // Convert vertical distances to the same units as shoulder width.
 const torsoLength=hips?Math.hypot(lean,(hips.y-y)*height/width):span*.88;
 const fit=(shoulders,torso)=>Math.min(span*shoulders,torsoLength*torso);
 const roll=Math.atan2(dy*height,dx*width)*180/Math.PI;
 const shoulderDepth=left.z-right.z;
 const turn=Number.isFinite(shoulderDepth)
  ?Math.atan2(shoulderDepth,Math.max(span,.05))*180/Math.PI
  :nose?(nose.x-x)/Math.max(span,.1)*90:0;
 const yaw=Math.max(-50,Math.min(50,turn));
 return {
  heart:{x:x+lean*.43+dx*.11,y:y+depth*.43+dy*.11,width:fit(.27,.30),roll,yaw},
  lungs:{x:x+lean*.32,y:y+depth*.34,width:fit(.64,.65),roll,yaw},
  liver:{x:x+lean*.56-dx*.16,y:y+depth*.56-dy*.16,width:fit(.46,.52),roll,yaw},
  stomach:{x:x+lean*.61+dx*.14,y:y+depth*.61+dy*.14,width:fit(.37,.39),roll,yaw},
  kidneys:{x:x+lean*.66+dx*.15,y:y+depth*.66+dy*.15,width:fit(.34,.37),roll,yaw},
  pancreas:{x:x+lean*.65+dx*.045,y:y+depth*.65,width:fit(.29,.30),roll,yaw},
  spleen:{x:x+lean*.56+dx*.25,y:y+depth*.56+dy*.25,width:fit(.25,.28),roll,yaw}
 };
}
function deadline(promise,ms){
 let timeout;
 return Promise.race([promise,new Promise((_,reject)=>{timeout=setTimeout(()=>reject(new Error('tracking-timeout')),ms);})]).finally(()=>clearTimeout(timeout));
}
let cpuFaceReady;
function loadCpuFace(){
 if(!cpuFaceReady)cpuFaceReady=(async()=>{
  await faceapi.tf.setBackend('cpu');
  await Promise.all([
   faceapi.nets.tinyFaceDetector.loadFromUri('assets/face'),
   faceapi.nets.faceLandmark68TinyNet.loadFromUri('assets/face')
  ]);
  return new faceapi.TinyFaceDetectorOptions({inputSize:320,scoreThreshold:.30});
 })().catch(()=>{cpuFaceReady=null;return null;});
 return cpuFaceReady;
}
function foreheadAnchor(landmarks,width,height){
 const average=points=>({x:points.reduce((total,p)=>total+p.x,0)/points.length,y:points.reduce((total,p)=>total+p.y,0)/points.length});
 const left=average(landmarks.getLeftEye()),right=average(landmarks.getRightEye());
 const dx=right.x-left.x,dy=right.y-left.y;
 const eyes={x:(left.x+right.x)*.5,y:(left.y+right.y)*.5};
 const eyeSpan=Math.hypot(dx,dy);
 if(!Number.isFinite(eyeSpan)||eyeSpan<width*.014||eyes.x<0||eyes.x>width||eyes.y<0||eyes.y>height)return null;
 return {
  x:eyes.x/width,
  y:(eyes.y-eyeSpan*.78)/height,
  width:eyeSpan*1.65/width,
  roll:Math.atan(dy/(dx||.001))*180/Math.PI,
  yaw:Math.max(-32,Math.min(32,((landmarks.getNose?.()?.[3]?.x??eyes.x)-eyes.x)/eyeSpan*52))
 };
}
function stableBrainPoint(previous,current){
 if(!previous)return current;
 const movement=Math.hypot(current.x-previous.x,current.y-previous.y);
 return movement>.022?current:{
  x:previous.x+(current.x-previous.x)*.87,
  y:previous.y+(current.y-previous.y)*.87,
  width:previous.width+(current.width-previous.width)*.65,
  roll:(previous.roll??0)+((current.roll??0)-(previous.roll??0))*.82,
  yaw:current.yaw??0
 };
}
function stablePosePoint(previous,current){
 if(!previous)return current;
 const separation=Math.hypot(current.x-previous.x,current.y-previous.y);
 const weight=Math.min(.92,.46+separation*6);
 const point={x:previous.x+(current.x-previous.x)*weight,y:previous.y+(current.y-previous.y)*weight};
 if(current.width!==undefined)point.width=previous.width===undefined?current.width:previous.width+(current.width-previous.width)*.36;
 point.yaw=(previous.yaw??0)+((current.yaw??0)-(previous.yaw??0))*.65;
 if(current.roll!==undefined)point.roll=previous.roll===undefined?current.roll:previous.roll+(current.roll-previous.roll)*.23;
 return point;
}

function stopPoseCamera() {
 const session = poseSession;
 poseSession = null;
 if (!session) return;
 cancelAnimationFrame(session.frame);
 session.stream?.getTracks().forEach(track => track.stop());
 session.detector?.close();
}

function kidneyArRender(){
 return `<svg class="pose-organ-render pose-kidney-render" viewBox="0 0 810 1080" aria-hidden="true">
 <image href="assets/kidneys-ar.webp" width="810" height="1080"/>
 <g class="pose-kidney-flow">
  <circle r="17" fill="#fff2ae"><animateMotion dur="3.4s" repeatCount="indefinite" path="M624 454 C540 483 545 539 480 560 S382 565 341 614 S193 668 181 879"/></circle>
  <circle r="12" fill="#ffcd73"><animateMotion begin="-1.7s" dur="3.4s" repeatCount="indefinite" path="M624 454 C540 483 545 539 480 560 S382 565 341 614 S193 668 181 879"/></circle>
 </g>
 </svg>`;
}
function stomachArRender(){
 const outline='M733 70 Q736 55 766 55 C798 95 886 106 920 90 Q936 73 951 89 C955 289 977 441 1062 568 Q1140 672 1182 615 C1247 515 1348 469 1471 499 C1681 524 1785 669 1771 877 C1758 1149 1635 1448 1436 1581 C1263 1710 1052 1730 915 1668 C815 1627 753 1570 735 1471 Q729 1433 695 1450 C567 1472 477 1397 449 1428 Q421 1494 430 1584 L548 1725 Q566 1745 531 1765 L421 1880 Q400 1912 380 1891 C309 1837 236 1738 217 1653 C145 1563 182 1412 211 1353 C238 1281 291 1269 321 1238 C390 1150 475 1135 548 1150 C660 1158 761 1204 792 1257 Q797 1279 823 1268 C872 1254 882 1299 949 1274 C1082 1239 1156 1149 1160 982 C1166 865 1132 805 1072 777 C956 721 898 706 861 604 C795 451 769 284 733 70 Z';
 const flow='M840 130 C860 460 975 655 1150 706 C1380 760 1500 1010 1390 1250 C1240 1530 1000 1530 826 1370 C720 1310 524 1250 409 1338 C283 1420 258 1570 401 1750';
 return `<svg class="pose-organ-render pose-stomach-render" viewBox="170 48 1615 1860" aria-hidden="true">
 <defs><clipPath id="pose-stomach-clip"><path d="${outline}"/></clipPath></defs>
 <g clip-path="url(#pose-stomach-clip)">
  <image href="assets/stomach-ar.jpg" width="2000" height="2000"/>
  <g class="pose-stomach-flow">${[0,1,2,3,4].map(i=>`<circle r="${i%2?15:20}" fill="#ffc17d"><animateMotion dur="6s" begin="-${i*1.2}s" repeatCount="indefinite" path="${flow}"/></circle>`).join('')}</g>
 </g></svg>`;
}

function pancreasArRender(){
 const duct='M1049 553 C1018 526 1001 481 1003 451 S1028 437 1023 416 S1009 388 1009 351 C1001 289 960 235 934 180 Q904 130 925 32';
 return `<svg class="pose-organ-render pose-pancreas-render" viewBox="584 10 735 1050" aria-hidden="true">
  <image href="assets/pancreas-ar.webp" width="1920" height="1080"/>
  <g class="pose-pancreas-flow">${[0,1,2,3].map(i=>`<circle r="${i%2?8:11}" fill="#ffe7a0"><animateMotion dur="3.6s" begin="-${i*.9}s" repeatCount="indefinite" path="${duct}"/></circle>`).join('')}</g>
 </svg>`;
}

function spleenArRender(){
 const outline='M354 194 C360 108 454 65 532 39 C629 5 765 47 835 87 C930 139 968 263 997 355 C1034 459 1054 550 1046 665 C1042 849 1025 970 973 1056 C915 1154 802 1180 658 1177 C483 1187 396 1119 378 963 C361 871 373 789 399 701 C344 703 313 722 272 727 C211 735 176 694 132 695 Q126 692 130 668 C167 652 217 706 271 699 C315 697 357 664 410 666 Q418 651 409 640 C355 645 331 616 284 611 C231 604 209 645 125 640 Q120 625 126 611 C204 616 235 571 297 583 C351 590 365 613 425 611 C417 560 405 505 414 474 C438 413 415 381 383 327 C351 282 355 240 354 194 Z';
 const vessels=[
  ['M133 624 C218 631 237 571 323 605 S394 628 425 626 C492 586 549 554 524 467 Q501 393 520 358','#ffd2ae'],
  ['M500 775 C475 745 426 741 417 685 C350 670 304 724 250 714 S173 673 139 680','#bde8ff']
 ];
 return `<svg class="pose-organ-render pose-spleen-render" viewBox="117 23 939 1159" aria-hidden="true">
 <defs><clipPath id="pose-spleen-clip"><path d="${outline}"/></clipPath></defs>
 <g clip-path="url(#pose-spleen-clip)">
  <image href="assets/spleen-ar.jpg" width="1200" height="1200"/>
  <g class="pose-spleen-flow">${vessels.map(([path,color])=>[0,1,2].map(i=>`<circle r="6" fill="${color}"><animateMotion dur="3.6s" begin="-${i*1.2}s" repeatCount="indefinite" path="${path}"/></circle>`).join('')).join('')}</g>
 </g></svg>`;
}

function posePage(initialOrgan) {
 const skeletonOption=initialOrgan==='skeleton'?'selected':'';
 return `<section class="section">${title(t('Адамға бағытталған AR камера','AR-камера с отслеживанием тела','Body-tracking AR camera'),t('Ағзаларды немесе толық дене қаңқасын камера арқылы көріңіз.','Посмотрите органы или скелет всего тела через камеру.','Use the camera to explore organs or the full body skeleton.'))}
 <div class="split"><div class="pose-stage">
 <div class="pose-feed" hidden><video autoplay muted playsinline></video><canvas class="pose-skeleton" aria-hidden="true" hidden></canvas><div class="pose-overlay" hidden>${organs.map(([id,glyph,name])=>`<button type="button" class="pose-marker ${id}" data-pose-organ="${id}" aria-label="${t(...name)}">${id==='kidneys'?kidneyArRender():id==='stomach'?stomachArRender():id==='pancreas'?pancreasArRender():id==='spleen'?spleenArRender():['brain','lungs','heart','liver'].includes(id)?`<img class="pose-organ-render" alt="" src="assets/${id}-card.webp">`:`<span class="pose-organ-mesh"><span data-organ-model src="assets/anatomy/${id}-lite.glb" alt="" hidden></span></span>`}<strong>${t(...name)}</strong></button>`).join('')}</div><div class="pose-detail" hidden><strong></strong><p></p></div></div>
  <div class="pose-intro"><h3>${t('Камераны адамға бағыттаңыз','Наведите камеру на человека','Point your camera at a person')}</h3><button class="button" data-pose-start>${t('Камераны қосу','Включить камеру','Enable camera')}</button></div>
 </div><aside class="panel"><h3 id="pose-title">${poseModeName(initialOrgan)}</h3>
 <p id="pose-description">${poseModeDescription(initialOrgan)}</p>
 <p class="muted">${t('Жүрек соғысы, тыныс алу және асқазан қозғалысы оқу симуляциясы ретінде көрсетіледі. Камера ішкі ағзалардың жұмысын өлшемейді.','Сердцебиение, дыхание и движение желудка показаны в учебной симуляции.','Heartbeat, breathing and stomach movement are educational simulations.')}</p>
 <label class="pose-choice">${t('Камерадағы көрініс','Вид в камере','Camera view')} <select data-pose-choice><option value="">${t('Автоматты','Автоматически','Automatic')}</option><option value="skeleton" ${skeletonOption}>${poseModeName('skeleton')}</option>${organs.map(([id,,name])=>`<option value="${id}" ${id===initialOrgan?'selected':''}>${t(...name)}</option>`).join('')}</select></label>
 <p class="status" id="pose-status" aria-live="polite"></p><div class="actions"><button class="chip" data-pose-stop hidden>${t('Камераны өшіру','Выключить камеру','Turn camera off')}</button>${button('body',label('body'),true)}</div></aside></div></section>`;
}

function poseModeName(mode) {
 return mode==='skeleton'?t('Қаңқа','Скелет','Skeleton'):t('Ағзаны таңдаңыз','Выберите орган','Choose an organ');
}
function poseModeDescription(mode) {
 return mode==='skeleton'
  ?t('Камерада көрінген дене бөліктеріне қаңқа қабаттасады. Тұтас қаңқаны көру үшін бас, қол және аяқ түгел кадрға сыйсын.','Скелет накладывается на видимые части тела. Чтобы увидеть его целиком, держите голову, руки и ноги в кадре.','The skeleton overlays visible body parts. For the full skeleton, keep your head, hands and feet in frame.')
  :t('Камераны бетке немесе денеге бағыттаңыз. Экран ортасына жақын бір ағза көрінеді. Белгіні басып, оның қызметін оқыңыз.','Наведите камеру на лицо или тело. Появится одна метка у центра экрана. Нажмите на неё, чтобы узнать функцию.','Aim at a face or the body. One marker appears near the center. Tap to read about its function.');
}

async function startPoseCamera() {
 if(poseSession) return;
 const video=app.querySelector('video');
 const feed=app.querySelector('.pose-feed');
 const overlay=app.querySelector('.pose-overlay');
 const skeleton=app.querySelector('.pose-skeleton');
 const intro=app.querySelector('.pose-intro');
 const status=app.querySelector('#pose-status');
 const start=app.querySelector('[data-pose-start]');
 const stop=app.querySelector('[data-pose-stop]');
 const session={manual:app.querySelector('[data-pose-choice]').value};
 poseSession=session;
 start.disabled=true;
 stop.hidden=false;
 status.textContent=t('Камера мен денені анықтау моделі іске қосылуда…','Запуск камеры и модели распознавания…','Starting camera and pose detection…');
 try{
  if(!navigator.mediaDevices?.getUserMedia) throw new Error('unavailable');
  const stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:960},height:{ideal:720}}});
  if(poseSession!==session){stream.getTracks().forEach(track=>track.stop());return;}
  session.stream=stream;
  video.srcObject=stream;
  feed.hidden=false;
  intro.hidden=true;
  const fitFeed=()=>{
   if(video.videoWidth&&video.videoHeight)feed.style.aspectRatio=video.videoWidth+'/'+video.videoHeight;
  };
  video.addEventListener('resize',fitFeed);
  await video.play();
  fitFeed();
  if(poseSession!==session)return;
  status.textContent=t('Бет пен денені анықтау іске қосылуда…','Запускается распознавание лица и тела…','Starting face and body tracking…');
  const loadDetector=async()=>{
   const vision=await import(poseLibrary+'/vision_bundle.mjs');
   const files=await vision.FilesetResolver.forVisionTasks(poseLibrary+'/wasm');
   const detector=await vision.PoseLandmarker.createFromOptions(files,{
    baseOptions:{modelAssetPath:poseModel,delegate:'CPU'},
    runningMode:'VIDEO',numPoses:1,minPoseDetectionConfidence:.35,
    minPosePresenceConfidence:.35,minTrackingConfidence:.4
   });
   if(poseSession!==session||session.trackingExpired){detector.close();return null;}
   return detector;
  };
  let cpuOptions=null;
  let portableLoading=typeof loadPortablePose==='function';
  if(portableLoading)deadline(loadPortablePose(),15000).then(detector=>{
   if(poseSession===session)session.cpuPose=detector;
  }).catch(()=>{}).finally(()=>{portableLoading=false;});
  let trackingLoading=true;
  loadCpuFace().then(options=>{cpuOptions=options;});
  deadline(loadDetector(),15000).then(detector=>{
   if(poseSession===session&&detector)session.detector=detector;
  }).catch(()=>{session.trackingExpired=true;}).finally(()=>{trackingLoading=false;});
  const surface=document.createElement('canvas');
  const frame=surface.getContext('2d');
  let lastVideo=-1,lastRun=0,active=null,smooth=null,cpuFailed=false,lastSeen=0,pending=null;
  const visible=p=>skeletonLandmark(p,.43);
  const inside=p=>p && p.x>.04 && p.x<.96 && p.y>.045 && p.y<.96;
  const hasShoulders=points=>skeletonLandmark(points?.[11])&&skeletonLandmark(points?.[12])&&
   Math.hypot(points[11].x-points[12].x,points[11].y-points[12].y)>.08;
  const hasHips=points=>visible(points?.[23])&&visible(points?.[24]);
  const lerp=(a,b,s)=>({x:a.x+(b.x-a.x)*s,y:a.y+(b.y-a.y)*s});
  const guidance=()=>session.manual==='skeleton'
   ?t('Сәл шегініңіз. Бас, қол және аяқ түгел көрінуі керек.','Отойдите немного назад. В кадр должны попасть голова, руки и ноги.','Step back until your whole body is visible.')
   :t('Камераны бетке, кеудеге немесе іштің жоғарғы бөлігіне бағыттаңыз.','Наведите камеру на лицо, грудь или верхнюю часть живота.','Aim at the face, chest, or upper abdomen.');
  const report=text=>{if(status.textContent!==text)status.textContent=text;};
  const trackingMessage=()=>trackingLoading||portableLoading
   ?t('Денені тану моделі жүктелуде…','Загружается модель распознавания тела…','Loading the body tracking model…')
   :t('Денені тану іске қосылмады. Камераны өшіріп, қайта қосыңыз.','Распознавание тела не запустилось. Выключите и снова включите камеру.','Body tracking did not start. Turn the camera off and back on.');
  function detectPose(now){
   const detector=session.detector;
   if(!detector)return null;
   try{return detector.detectForVideo(video,now)?.landmarks?.[0];}
   catch{
    try{
     surface.width=video.videoWidth;surface.height=video.videoHeight;
     frame.drawImage(video,0,0);
     return detector.detectForVideo(frame.getImageData(0,0,surface.width,surface.height),now+.001)?.landmarks?.[0];
    }catch{detector.close();session.detector=null;return null;}
   }
  }
  async function tick(now){
   if(poseSession!==session)return;
   if(video.videoWidth&&video.currentTime!==lastVideo&&now-lastRun>(session.manual==='brain'||active?.id==='brain'?32:85)){
    lastRun=now;lastVideo=video.currentTime;
    const mode=session.manual;
    if(mode==='skeleton'){
     showTargetOrgan(overlay);
     session.candidates={};
     active=null;smooth=null;pending=null;
     let points=detectPose(now);
     if(!fullSkeletonInFrame(points)&&session.cpuPose){
      try{
       const fallback=await session.cpuPose(video,true);
       if(fullSkeletonInFrame(fallback)||!skeletonInFrame(points))points=fallback;
      }catch{session.cpuPose=null;}
      if(poseSession!==session)return;
     }
     if(session.manual==='skeleton'){
      if(skeletonInFrame(points)){
       session.skeletonPose=stabilizeSkeleton(points,session.skeletonPose);
       skeleton.hidden=false;
       if(drawPoseSkeleton(skeleton,session.skeletonPose))report(fullSkeletonInFrame(points)
        ?t('Қаңқа дене қимылына ілеседі.','Скелет повторяет движения тела.','The skeleton is following your movements.')
        :t('Кадрдағы сүйектер көрсетіліп тұр. Толық қаңқа үшін сәл артқа шегініңіз.','Показаны кости в кадре. Отойдите назад, чтобы увидеть скелет целиком.','Visible bones are shown. Step back to see the full skeleton.'));
      }else{
       skeleton.hidden=true;
       session.skeletonPose=null;
       report(!session.detector&&!session.cpuPose?trackingMessage():guidance());
      }
     }
     session.frame=requestAnimationFrame(tick);
     return;
    }
    const candidates={};
    if(!session.manual||session.manual==='brain'){
    if(cpuOptions&&!cpuFailed){
     try{
      const options=active?.id==='brain'&&active.point.width>.15?new faceapi.TinyFaceDetectorOptions({inputSize:224,scoreThreshold:.30}):cpuOptions;
      const hit=await faceapi.detectSingleFace(video,options).withFaceLandmarks(true);
      if(poseSession!==session)return;
      if(hit){
       candidates.brain=foreheadAnchor(hit.landmarks,video.videoWidth,video.videoHeight);
      }
     }catch{cpuFailed=true;}
    }
    }
    const face=candidates.brain;
    if(inside(face)&&mode==='brain'&&session.manual===mode){
     session.candidates={brain:face};
     if(active?.id!=='brain')app.querySelector('.pose-detail').hidden=true;
     smooth=stableBrainPoint(active?.id==='brain'?smooth:null,face);
     active={id:'brain',point:face};
     pending=null;
     lastSeen=now;
     showTargetOrgan(overlay,'brain',smooth);
     const message=t('Ми анықталды. Қызметін көру үшін суретті басыңыз.','Мозг отображается. Нажмите на него для описания.','Brain overlay active. Tap it for details.');
     if(status.textContent!==message)status.textContent=message;
     session.frame=requestAnimationFrame(tick);
     return;
    }
    let p=detectPose(now);
    const needsHips=abdomenOrgans.includes(mode);
    if(session.cpuPose&&(!hasShoulders(p)||(needsHips&&!hasHips(p)))){
     try{
      const fallback=await session.cpuPose(video);
      if(hasShoulders(fallback)||!p)p=fallback;
     }catch{session.cpuPose=null;}
     if(poseSession!==session)return;
    }
    if(session.manual!==mode){
     session.frame=requestAnimationFrame(tick);
     return;
    }
    const hips=hasHips(p);
    if(hasShoulders(p)){
     const hipCenter=hips?lerp(p[23],p[24],.5):null;
     const torso=organsFromTorso(p[11],p[12],hipCenter,video.videoWidth,video.videoHeight,visible(p[0])?p[0]:null);
     candidates.heart=torso.heart;
     candidates.lungs=torso.lungs;
     if(hips||needsHips)for(const id of abdomenOrgans)candidates[id]=torso[id];
    }
    if(!candidates.brain&&p&&visible(p[0])&&visible(p[2])&&visible(p[5])){
     const pixel=point=>({x:point.x*video.videoWidth,y:point.y*video.videoHeight});
     candidates.brain=foreheadAnchor({getLeftEye:()=>[pixel(p[2])],getRightEye:()=>[pixel(p[5])],getNose:()=>Array(4).fill(pixel(p[0]))},video.videoWidth,video.videoHeight);
    }
    session.candidates=Object.fromEntries(Object.entries(candidates).filter(([,point])=>inside(point)));
    if(session.manual){
     const id=session.manual;
     const position=session.candidates[id];
     if(position){
      smooth=(id==='brain'?stableBrainPoint:stablePosePoint)(active?.id===id?smooth:null,position);
      active={id,point:position};
      showTargetOrgan(overlay,id,smooth);
      report(needsHips&&!hips
       ?t('Ағзаның орны шамамен белгіленді. Дәлірек көрсету үшін жамбас тұсын да кадрға сыйғызыңыз.','Положение органа приблизительное. Для точного совмещения держите в кадре и таз.','The organ position is approximate. Include the hips for better alignment.')
       :t('Ағза көрініп тұр. Қызметін оқу үшін оны басыңыз.','Орган отображается. Нажмите на него, чтобы узнать его функцию.','Organ visible. Tap it to learn its function.'));
     }else{
      active=null;smooth=null;
      showTargetOrgan(overlay);
      app.querySelector('.pose-detail').hidden=true;
      report(!session.detector&&!session.cpuPose&&id!=='brain'?trackingMessage():guidance());
     }
     session.frame=requestAnimationFrame(tick);
     return;
    }
    let target=chooseCameraOrgan(session.candidates,active?.id);
    if(active?.id==='brain'&&!session.candidates.brain){
     active=null;smooth=null;pending=null;
     showTargetOrgan(overlay);
     app.querySelector('.pose-detail').hidden=true;
    }
    if(target&&active&&target.id!=='brain'){
     const offset=Math.hypot(target.point.x-active.point.x,target.point.y-active.point.y);
     if(active.id!==target.id||offset>.13){
      const confirmed=pending?.id===target.id&&Math.hypot(pending.point.x-target.point.x,pending.point.y-target.point.y)<.075;
      pending=target;
      if(!confirmed)target=null;
     }else pending=null;
    }
    if(target){
     smooth=(target.id==='brain'?stableBrainPoint:stablePosePoint)(active?.id===target.id?smooth:null,target.point);
     if(active?.id!==target.id)app.querySelector('.pose-detail').hidden=true;
     active=target;
     lastSeen=now;
     showTargetOrgan(overlay,target.id,smooth);
     const message=t('Ағза анықталды. Қызметін көру үшін белгісін басыңыз.','Орган найден. Нажмите на метку, чтобы узнать его функцию.','Organ located. Tap its marker to learn its function.');
     if(status.textContent!==message)status.textContent=message;
    }else if(now-lastSeen>420){
     active=null;smooth=null;
     pending=null;
     showTargetOrgan(overlay);
     app.querySelector('.pose-detail').hidden=true;
     status.textContent=guidance();
    }
    if(!session.detector&&!session.cpuPose&&(!cpuOptions||cpuFailed)){
     report(trackingMessage());
    }
   }
   session.frame=requestAnimationFrame(tick);
  }
  status.textContent=guidance();
  session.frame=requestAnimationFrame(tick);

 }catch(error){
  if(poseSession!==session)return;
  if(session.stream&&!feed.hidden){
   session.trackingExpired=true;
   showTargetOrgan(overlay);
   status.textContent=t('Автоматты қадағалау жүктелмеді. Сайтты телефонның Chrome немесе Safari браузерінде ашып көріңіз.','Не удалось загрузить отслеживание. Откройте сайт в Chrome или Safari на телефоне.','Tracking could not load. Try Chrome or Safari on your phone.');
   return;
  }
  stopPoseCamera();
  video.srcObject=null;
  feed.hidden=true;intro.hidden=false;start.disabled=false;stop.hidden=true;
  status.textContent=error.name==='NotAllowedError'?t('Камераға рұқсат беріңіз немесе 3D бөлімін ашыңыз.','Разрешите доступ к камере или откройте 3D-раздел.','Allow camera access or open the 3D view.'):t('Камера немесе денені анықтау моделі іске қосылмады. 3D режимін қолданыңыз.','Камера или модель распознавания недоступна. Используйте 3D.','Camera or pose detection could not start. Use the 3D view.');
 }
}

app.addEventListener('click',event=>{
 const button=event.target.closest('button');
 if(!button)return;
 if(button.hasAttribute('data-pose-start'))startPoseCamera();
 if(button.hasAttribute('data-pose-stop')){stopPoseCamera();render();}
 if(button.dataset.poseOrgan){
  const organ=organs.find(item=>item[0]===button.dataset.poseOrgan);
  app.querySelector('#pose-title').textContent=t(...organ[2]);
  app.querySelector('#pose-description').textContent=t(...organ[4]);
  const detail=app.querySelector('.pose-detail');
  detail.querySelector('strong').textContent=t(...organ[2]);
  detail.querySelector('p').textContent=t(...organ[4]);
  detail.hidden=false;
  app.querySelectorAll('.pose-marker').forEach(marker=>marker.setAttribute('aria-pressed',String(marker===button)));
 }
});
app.addEventListener('change',event=>{
 if(!event.target.matches('[data-pose-choice]'))return;
 const mode=event.target.value;
 app.querySelector('#pose-title').textContent=poseModeName(mode);
 app.querySelector('#pose-description').textContent=poseModeDescription(mode);
 if(!poseSession)return;
 poseSession.manual=event.target.value;
 const id=poseSession.manual;
 poseSession.skeletonPose=null;
 app.querySelector('.pose-skeleton').hidden=true;
 const point=poseSession.candidates?.[id];
 showTargetOrgan(app.querySelector('.pose-overlay'),point?id:null,point);
 app.querySelector('.pose-detail').hidden=true;
 app.querySelector('#pose-status').textContent=id==='skeleton'?poseModeDescription(id):point
  ?t('Ағзаның қызметін көру үшін 3D модельді басыңыз.','Нажмите на 3D-модель для описания.','Tap the 3D model to learn about the organ.')
  :t('Бас немесе кеуде кадрға анық кірсін.','Держите голову или грудную клетку в кадре.','Keep the head or chest visible in the camera view.');
});
window.addEventListener('pagehide',stopPoseCamera);


render();










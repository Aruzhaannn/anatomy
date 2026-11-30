// MoveNet CPU fallback for browsers without a usable MediaPipe rendering context.
let portablePose;
function loadPortablePose(){
 if(portablePose)return portablePose;
 portablePose=(async()=>{
  await tf.setBackend('cpu');
  await tf.ready();
  const model=await tf.loadGraphModel('assets/vision/model.json');
  const canvas=document.createElement('canvas');
  const size=192;
  canvas.width=size;canvas.height=size;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  // Map MoveNet's 17 keypoints to the matching MediaPipe indices.
  const map=[0,2,5,7,8,11,12,13,14,15,16,23,24,25,26,27,28];
  let last=-Infinity, previous=null, previousFullBody=false;
  const shoulderScore=points=>Math.min(points?.[11]?.visibility??0,points?.[12]?.visibility??0);
  return async (video,fullBody=false)=>{
   const now=performance.now();
   if(previousFullBody===fullBody&&now-last<(fullBody?160:250))return previous;
   last=now;
   previousFullBody=fullBody;
   const factor=Math.min(size/video.videoWidth,size/video.videoHeight);
   const w=video.videoWidth*factor,h=video.videoHeight*factor;
   const x=(size-w)/2,y=(size-h)/2;
   ctx.fillStyle='#000';
   ctx.fillRect(0,0,size,size);
   const infer=async (x,y,w,h)=>{
    ctx.drawImage(video,x,y,w,h);
    const input=tf.tidy(()=>tf.browser.fromPixels(canvas).expandDims(0).cast(model.inputs[0].dtype||'int32'));
    let output;
    try{
     output=model.execute(input);
     const tensor=Array.isArray(output)?output[0]:output;
     const values=await tensor.data();
     const points=[];
     for(const [index,part] of map.entries()){
      points[part]={x:(values[index*3+1]*size-x)/w,y:(values[index*3]*size-y)/h,visibility:values[index*3+2]};
     }
     return points;
    }finally{input.dispose();if(Array.isArray(output))output.forEach(x=>x.dispose());else output?.dispose();}
   };
   previous=await infer(x,y,w,h);
   if(fullBody?!fullSkeletonInFrame(previous):shoulderScore(previous)<.43){
    const fullFrame=await infer(0,0,size,size);
    if(fullBody?fullSkeletonInFrame(fullFrame):shoulderScore(fullFrame)>shoulderScore(previous))previous=fullFrame;
   }
   return previous;
  };
 })().catch(()=>{portablePose=null;return null;});
 return portablePose;
}


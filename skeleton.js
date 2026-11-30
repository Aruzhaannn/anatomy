// The drawing uses the same normalized frame coordinates as the camera tracker.
const skeletonJoints = [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];

function skeletonLandmark(point, confidence = .3) {
 return point && point.visibility >= confidence &&
  point.x >= 0 && point.x <= 1 && point.y >= 0 && point.y <= 1;
}

function fullSkeletonInFrame(points) {
 if (!points || !skeletonJoints.every(index => skeletonLandmark(points[index]))) return false;
 const ankles = (points[27].y + points[28].y) / 2;
 return points[0].y > .035 && ankles - points[0].y > .24 &&
  Math.max(points[27].y, points[28].y) < .985;
}

function skeletonInFrame(points) {
 return Boolean(points && (
  (skeletonLandmark(points[11]) && skeletonLandmark(points[12])) ||
  [0, 2, 5].every(index => skeletonLandmark(points[index]))
 ));
}

function stabilizeSkeleton(points, previous) {
 return points.map((point, index) => {
  if (!skeletonLandmark(point)) return null;
  const last = previous?.[index];
  if (!last) return point;
  const weight = Math.min(.94, .49 + Math.hypot(point.x - last.x, point.y - last.y) * 8);
  return {x: last.x + (point.x - last.x) * weight, y: last.y + (point.y - last.y) * weight};
 });
}

function drawPoseSkeleton(canvas, pose) {
 const {clientWidth: width, clientHeight: height} = canvas;
 const ctx = canvas.getContext('2d');
 if (!ctx || !width || !height) return false;
 const ratio = Math.min(window.devicePixelRatio || 1, 2);
 const pixelWidth = Math.round(width * ratio), pixelHeight = Math.round(height * ratio);
 if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
 if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
 ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
 ctx.clearRect(0, 0, width, height);
 ctx.lineCap = 'round';
 ctx.lineJoin = 'round';
 const point = index => pose[index] && {x: pose[index].x * width, y: pose[index].y * height};
 const between = (a, b, amount = .5) => ({x: a.x + (b.x - a.x) * amount, y: a.y + (b.y - a.y) * amount});
 const shift = (a, axis, length) => ({x: a.x + axis.x * length, y: a.y + axis.y * length});
 const distance = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
 const direction = (a, b) => {
  const length = distance(a, b);
  return length > .01 ? {x: (b.x - a.x) / length, y: (b.y - a.y) / length} : {x: 0, y: 1};
 };
 const normal = axis => ({x: -axis.y, y: axis.x});
 const move = ({x, y}) => ctx.moveTo(x, y);
 const line = ({x, y}) => ctx.lineTo(x, y);
 const curve = (control, end) => ctx.quadraticCurveTo(control.x, control.y, end.x, end.y);
 const shoulders = [point(11), point(12)], hips = [point(23), point(24)];
 const nose = point(0), eyes = [point(2), point(5)];
 const hasShoulders = shoulders.every(Boolean), hasHips = hips.every(Boolean);
 const shoulderCenter = hasShoulders ? between(...shoulders) : null;
 const eyeSpan = eyes.every(Boolean) ? distance(...eyes) : 0;
 const shoulderSpan = hasShoulders ? distance(...shoulders) : eyeSpan * 3.4;
 const hipCenter = hasHips ? between(...hips) : null;
 const torsoEnd = hasShoulders ? hipCenter ?? shift(shoulderCenter,
  normal(direction(...[...shoulders].sort((a, b) => a.x - b.x))), shoulderSpan * .88) : null;
 const trunk = torsoEnd ? direction(shoulderCenter, torsoEnd) : {x: 0, y: 1};
 const trunkLength = torsoEnd ? distance(shoulderCenter, torsoEnd) : shoulderSpan * .88;
 const unit = Math.max(1.2, trunkLength * .023);
 const edge = 'rgba(24, 85, 119, .94)';
 const paint = (fill = 'rgba(221, 247, 255, .88)') => {
  ctx.fillStyle = fill;
  ctx.strokeStyle = edge;
  ctx.lineWidth = Math.max(.7, unit * .22);
  ctx.fill();
  ctx.stroke();
 };
 function bone(start, end, breadth, head = 1.7) {
  const length = distance(start, end);
  if (length < 1) return;
  const cap = Math.min(length * .28, breadth * head);
  ctx.save();
  ctx.translate(start.x, start.y);
  ctx.rotate(Math.atan2(end.y - start.y, end.x - start.x));
  ctx.beginPath();
  ctx.moveTo(-cap * .42, 0);
  ctx.bezierCurveTo(-cap * .42, -cap, cap * .55, -cap, cap, -breadth);
  ctx.quadraticCurveTo(length / 2, -breadth * .63, length - cap, -breadth);
  ctx.bezierCurveTo(length - cap * .5, -cap, length + cap * .38, -cap, length + cap * .38, 0);
  ctx.bezierCurveTo(length + cap * .38, cap, length - cap * .5, cap, length - cap, breadth);
  ctx.quadraticCurveTo(length / 2, breadth * .63, cap, breadth);
  ctx.bezierCurveTo(cap * .55, cap, -cap * .42, cap, -cap * .42, 0);
  ctx.closePath();
  const shading = ctx.createLinearGradient(0, -cap, 0, cap);
  shading.addColorStop(0, 'rgba(111, 181, 211, .84)');
  shading.addColorStop(.42, 'rgba(247, 253, 255, .96)');
  shading.addColorStop(1, 'rgba(150, 206, 226, .85)');
  paint(shading);
  ctx.restore();
 }
 function joint(center, xRadius, yRadius = xRadius) {
  ctx.beginPath();
  ctx.ellipse(center.x, center.y, xRadius, yRadius, 0, 0, Math.PI * 2);
  paint();
 }
 function doubleBone(start, end, main, secondary) {
  const across = normal(direction(start, end));
  const gap = main + secondary;
  bone(shift(start, across, -gap * .4), shift(end, across, -gap * .64), main);
  bone(shift(start, across, gap * .45), shift(end, across, gap * .57), secondary);
 }

 // Caps and phalanges are estimated when the tracking model supplies only wrists and ankles.
 function extremity(base, tip, spread, isHand, lateral, thumb) {
  const axis = direction(base, tip), across = normal(axis);
  const length = distance(base, tip);
  const digits = isHand ? 4 : 5;
  for (let finger = 0; finger < digits; finger++) {
   const offset = finger - (digits - 1) / 2;
   const separation = offset * spread;
   const knuckle = shift(between(base, tip, .56), across, separation * .76);
   const end = shift(between(base, tip, 1 - Math.abs(offset) * .105), across, separation);
   const pivot = between(knuckle, end, .54);
   bone(base, knuckle, unit * .23);
   bone(knuckle, pivot, unit * .19);
   bone(pivot, end, unit * .16);
  }
  if (isHand) {
   const thumbRoot = shift(between(base, tip, .23), across, spread * lateral);
   const thumbTip = thumb ?? shift(shift(thumbRoot, axis, length * .29), across, spread * 1.85 * lateral);
   bone(thumbRoot, between(thumbRoot, thumbTip), unit * .25);
   bone(between(thumbRoot, thumbTip), thumbTip, unit * .2);
  }
 }

 // The rib cage widens and narrows with the projected shoulder and hip axes.
 const neck = hasShoulders ? shift(shoulderCenter, trunk, -trunkLength * .13) : null;
 if (hasShoulders) {
 for (let vertebra = 0; vertebra < (hasHips ? 17 : 12); vertebra++) {
  const center = between(neck, torsoEnd, vertebra / 17);
  joint(center, unit * (1.02 + vertebra * .017), Math.max(.85, trunkLength * .022));
 }
 for (let side = 0; side < 2; side++) {
  bone(shift(shoulderCenter, trunk, trunkLength * .035), shoulders[side], unit * .55);
  for (let rib = 0; rib < 12; rib++) {
   const level = .08 + rib * .045;
   const back = between(shoulderCenter, torsoEnd, level);
   const outerHip = hasHips ? hips[side] : between(torsoEnd,
    shift(shoulders[side], trunk, trunkLength), .67);
   const outside = between(shoulders[side], outerHip, level);
   const flare = .56 + Math.sin((rib + 1) / 13 * Math.PI) * .44;
   const arch = between(back, outside, flare * .94);
   const end = shift(back, trunk, trunkLength * (.10 + rib * .009));
   ctx.beginPath();
   move(back);
   curve(shift(arch, trunk, -unit * 1.2), shift(arch, trunk, unit * 2));
   curve(shift(arch, trunk, unit * 5), rib < 8 ? end : between(end, arch, (rib - 7) * .15));
   ctx.strokeStyle = edge;
   ctx.lineWidth = unit * 1.3;
   ctx.stroke();
   ctx.strokeStyle = 'rgba(223, 246, 252, .87)';
   ctx.lineWidth = unit * .78;
   ctx.stroke();
  }
 }
 bone(between(shoulderCenter, torsoEnd, .14), between(shoulderCenter, torsoEnd, .53), unit * .73);
 }

 for (let side = 0; side < 2; side++) {
  const shoulder = shoulders[side], hip = hips[side];
  const elbow = point(13 + side), wrist = point(15 + side);
  const knee = point(25 + side), ankle = point(27 + side);
  if (hasShoulders && hasHips) {
  const outward = direction(hipCenter, hip);
  const ilium = shift(shift(hip, trunk, -trunkLength * .15), outward, unit * .9);
  const pubis = shift(hipCenter, trunk, trunkLength * .1);
  ctx.beginPath();
  move(between(shoulderCenter, hipCenter, .78));
  curve(shift(ilium, trunk, -unit * 2), ilium);
  curve(shift(hip, outward, unit * 2), hip);
  curve(shift(pubis, trunk, unit * 2.5), pubis);
  curve(shift(hipCenter, trunk, -unit * 2), between(shoulderCenter, hipCenter, .78));
  ctx.closePath();
  paint('rgba(196, 235, 249, .83)');
  }
  if (shoulder && elbow) bone(shoulder, elbow, unit * .88);
  if (hip && knee) bone(hip, knee, unit * 1.14);
  if (knee && ankle) {
   doubleBone(knee, ankle, unit * .72, unit * .38);
   joint(knee, unit * 1.25, unit * 1.5);
   const outward = hipCenter && hip ? direction(hipCenter, hip) : normal(trunk);
   const foot = point(31 + side) ?? shift(shift(ankle, trunk, trunkLength * .11), outward, trunkLength * .06);
   const heel = point(29 + side) ?? ankle;
   bone(heel, ankle, unit * .72);
   extremity(ankle, foot, unit * 1.05, false, 0);
  }
  if (!elbow || !wrist) continue;
  doubleBone(elbow, wrist, unit * .54, unit * .36);
  joint(wrist, unit * .72);
  const handAxis = direction(elbow, wrist);
  const handTip = point(19 + side) ?? shift(wrist, handAxis, trunkLength * .18);
  const thumb = point(21 + side);
  const handNormal = normal(direction(wrist, handTip));
  const lateral = thumb && (thumb.x - wrist.x) * handNormal.x + (thumb.y - wrist.y) * handNormal.y < 0 ? -1 : 1;
  extremity(wrist, handTip, unit * .83, true, thumb ? lateral : (side === 0 ? -1 : 1), thumb);
 }

 // The nose and eye line orient the skull independently of the torso.
 if (!nose || (!eyeSpan && !shoulderCenter)) return true;
 const headSize = eyeSpan ? eyeSpan * 2.1 :
  Math.max(unit * 6, Math.min(trunkLength * .36, distance(nose, shoulderCenter) * .87));
 const radius = headSize * Math.max(.32, Math.min(.53, .27 + (eyeSpan || headSize * .43) / headSize * .45));
 const down = shoulderCenter ? direction(nose, shoulderCenter) : trunk;
 const headCenter = shift(nose, down, -headSize * .27);
 const skullRoll = eyes.every(Boolean) ? Math.atan((eyes[1].y - eyes[0].y) / (eyes[1].x - eyes[0].x || .01)) : -Math.atan2(down.x, down.y);
 const jaw = shift(headCenter, down, headSize * .54);
 for (let segment = 1; neck && segment <= 7; segment++) {
  joint(between(jaw, neck, segment / 8), unit * .79, unit * .48);
 }
 ctx.save();
 ctx.translate(headCenter.x, headCenter.y);
 ctx.rotate(skullRoll);
 ctx.scale(radius, headSize * .62);
 ctx.beginPath();
 ctx.moveTo(0, -1);
 ctx.bezierCurveTo(-1.05, -1, -1.27, -.13, -.83, .36);
 ctx.bezierCurveTo(-.63, .64, -.63, .98, 0, 1.11);
 ctx.bezierCurveTo(.63, .98, .63, .64, .83, .36);
 ctx.bezierCurveTo(1.27, -.13, 1.05, -1, 0, -1);
 ctx.closePath();
 ctx.fillStyle = 'rgba(232, 250, 255, .92)';
 ctx.strokeStyle = edge;
 ctx.lineWidth = .055;
 ctx.fill();ctx.stroke();
 ctx.fillStyle = 'rgba(45, 101, 128, .90)';
 for (const side of [-1, 1]) {
  ctx.beginPath();
  ctx.ellipse(side * .44, .17, .21, .17, side * .12, 0, 2 * Math.PI);
  ctx.fill();
 }
 ctx.beginPath();
 ctx.moveTo(0, .3);ctx.lineTo(-.14, .56);ctx.lineTo(.14, .56);ctx.closePath();ctx.fill();
 ctx.beginPath();
 ctx.moveTo(-.42, .7);ctx.quadraticCurveTo(0, .83, .42, .7);ctx.stroke();
 ctx.beginPath();
 for (let tooth = -2; tooth <= 2; tooth++) {
  const x = tooth * .135, gum = .78 - Math.abs(tooth) * .022;
  ctx.moveTo(x, gum - .07);ctx.lineTo(x, gum + .065);
 }
 ctx.stroke();
 ctx.restore();
 return true;
}

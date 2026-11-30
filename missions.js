const oxygenPath=['lungs','heart','brain'];
const oxygenNotes=[
 ['Оттегі өкпедегі ауа көпіршіктерінен қанға өтеді.','Кислород переходит из альвеол лёгких в кровь.','Oxygen passes from the air sacs in the lungs into the blood.'],
 ['Оттегіге бай қан жүректің сол жағына келіп, одан миға қарай айдалады.','Кровь с кислородом поступает в левую половину сердца и направляется к мозгу.','Oxygen-rich blood reaches the left side of the heart and is pumped toward the brain.'],
 ['Қан ми жасушаларына оттегі жеткізеді.','Кровь доставляет кислород клеткам мозга.','Blood delivers oxygen to brain cells.']
];
const waterPath=[
 ['Асқазан','Желудок','Stomach','Су асқазаннан аш ішекке өтеді.','Вода проходит из желудка в тонкий кишечник.','Water passes from the stomach to the small intestine.'],
 ['Аш ішек','Тонкий кишечник','Small intestine','Судың бір бөлігі аш ішектен қанға сіңеді.','Часть воды всасывается из тонкого кишечника в кровь.','Water is absorbed from the small intestine into the bloodstream.'],
 ['Қан','Кровь','Bloodstream','Қан суды дене тіндеріне тасымалдайды.','Кровь переносит воду к тканям.','The bloodstream carries water to the tissues.'],
 ['Бүйрек','Почки','Kidneys','Бүйрек ағзаға қажет суды сақтап, артық мөлшерін зәрмен шығарады.','Почки сохраняют нужное количество воды и выводят избыток с мочой.','The kidneys conserve needed water and excrete excess water in urine.']
];
const missionLinks=[
 ['reflex','Жүйке сигналының жолы','Путь нервного сигнала','The nerve signal pathway'],
 ['oxygen','Оттегі миға қалай жетеді?','Как кислород доходит до мозга?','How does oxygen reach the brain?'],
 ['water','Бір жұтым судың саяхаты','Путь глотка воды','Journey of a sip of water'],
 ['layers','Жүректің 3D қабаттары','Слои сердца в 3D','3D layers of the heart'],
 ['breathing','Тыныс алу және қанайналым','Дыхание и кровообращение','Breathing and circulation']
];
const heartLayers=[
 ['Жүрек түгел','Всё сердце','Whole heart'],
 ['Жүрек қуыстары','Камеры сердца','Heart chambers'],
 ['Ірі және тәждік тамырлар','Крупные и коронарные сосуды','Major and coronary vessels']
];
function heartPartVisible(name,layer){
 const chamber=/atrium|ventricle/.test(name);
 return layer===1?chamber:layer===2?!chamber && name!=='ventricular-wall':true;
}
const missionImages={reflex:'atlas/1258.png',oxygen:'brain-card.webp',water:'kidneys-ar.webp',layers:'heart-card.webp',breathing:'lungs-card.webp'};
const missionNav=()=>`<nav class="mission-nav" aria-label="${label('missions')}">${missionLinks.map(([id,...names])=>`<a class="chip" href="#missions/${id}">${t(...names)}</a>`).join('')}</nav>`;
function missionPage(id){
 const heading=missionLinks.find(item=>item[0]===id);
 if(!heading)return `<section class="section">${title(label('missions'))}<div class="mission-grid">${missionLinks.map(([key,...names])=>`<a class="panel mission-card" href="#missions/${key}"><img src="assets/${missionImages[key]}" alt=""><div class="mission-card-caption">${t(...names)} <span aria-hidden="true">↗</span></div></a>`).join('')}</div></section>`;
 const intro=`<section class="section mission-page">${title(t(...heading.slice(1)))}${missionNav()}`;
 switch(id){
 case 'reflex': return intro+reflexMission()+'</section>';
 case 'oxygen':
  return `${intro}<div class="panel oxygen-mission" data-oxygen-step="0"><h3>${organName('lungs')}</h3><p>${t('Бағытты орындау үшін камерадағы ағзаны басыңыз.','Чтобы пройти маршрут, нажмите на орган в кадре.','Tap the organ in the camera view to follow the route.')}</p><ol class="oxygen-route">${oxygenPath.map((organ,i)=>`<li aria-current="${i===0?'step':'false'}">${organName(organ)}</li>`).join('')}</ol><p data-oxygen-note aria-live="polite"></p><button class="chip" data-oxygen-next hidden>${t('Келесі қадам','Следующий шаг','Next step')}</button></div>${posePage('lungs')}</section>`;
 case 'water':
  return `${intro}<div class="panel water-mission"><div class="water-track" role="group" aria-label="${t(...heading.slice(1))}">${waterPath.map((step,i)=>`<button class="chip" data-water-step="${i}" aria-pressed="${i===0}"><span aria-hidden="true">●</span> ${t(...step.slice(0,3))}</button>`).join('')}</div><p data-water-note aria-live="polite">${t(...waterPath[0].slice(3))}</p><button class="button" data-water-next>${t('Келесі қадам','Следующий шаг','Next step')}</button></div></section>`;
 case 'layers':
  return `${intro}<div class="split mission-layers">${viewer('heart')}<aside class="panel"><h3><label for="heart-layer">${t('Құрылымдарды таңдаңыз','Выберите структуры','Choose structures')}</label></h3><input id="heart-layer" type="range" min="0" max="2" step="1" value="0" data-heart-layer aria-valuetext="${t(...heartLayers[0])}"><p data-layer-name aria-live="polite">${t(...heartLayers[0])}</p><p>${t('Модельді сүйреп айналдырыңыз. Қуыстарды таңдағанда жүрек қабырғасы жасырылып, жүрекшелер мен қарыншалар көрінеді.','Перетащите модель для поворота. В режиме камер стенка скрывается, открывая предсердия и желудочки.','Drag to rotate the model. In chamber view, the wall is hidden to reveal the atria and ventricles.')}</p><p class="status" aria-live="polite"></p></aside></div></section>`;
 case 'breathing':
  return `${intro}<div class="split breath-mission" style="--cycle:5s"><div class="breath-visual" aria-hidden="true"><img src="assets/lungs-card.webp" alt=""><div class="breath-flow"></div><img src="assets/heart-card.webp" alt=""></div><div class="panel"><label for="breath-rate">${t('Тыныс алу жиілігі','Частота дыхания','Breathing rate')}</label><input id="breath-rate" type="range" min="6" max="24" value="12" data-breath-rate><output for="breath-rate" data-breath-value>12</output> ${t('рет/мин','в минуту','breaths/min')}<p data-breath-note aria-live="polite"></p><p>${t('Өкпе қанға оттегі өткізеді, жүрек сол қанды денеге айдайды. Бұл модель өкпенің қозғалысын көрсетеді, қандағы оттегіні есептемейді.','Лёгкие передают кислород крови, а сердце перекачивает её по телу. Модель показывает движение лёгких и не рассчитывает кислород в крови.','Lungs pass oxygen into the blood, and the heart pumps it around the body. The model illustrates lung movement without calculating blood oxygen.')}</p></div></div></section>`;
 }
}
function setOxygenStep(mission,index){
 mission.dataset.oxygenStep=String(index);
 mission.querySelectorAll('.oxygen-route li').forEach((step,i)=>{
  step.setAttribute('aria-current',i===index?'step':'false');
  step.classList.toggle('passed',i<index);
 });
 const organ=oxygenPath[index];
 mission.querySelector('h3').textContent=organ?organName(organ):oxygenPath.map(organName).join(' → ');
 mission.querySelector('[data-oxygen-note]').textContent=organ?'':t('Миссия аяқталды!','Маршрут пройден!','Mission complete!');
 mission.querySelector('[data-oxygen-next]').hidden=true;
 const choice=app.querySelector('[data-pose-choice]');
 choice.value=organ??'lungs';
 if(organ)choice.dispatchEvent(new Event('change',{bubbles:true}));
 else {
  stopPoseCamera();
  app.querySelector('.pose-feed').hidden=true;
  app.querySelector('[data-pose-stop]').hidden=true;
 }
}
app.addEventListener('click',event=>{
 const target=event.target.closest('button');
 if(!target)return;
 const mission=app.querySelector('.oxygen-mission');
 if(mission){
  const index=Number(mission.dataset.oxygenStep);
  if(target.dataset.poseOrgan===oxygenPath[index] && target.dataset.poseOrgan){
   mission.querySelector('[data-oxygen-note]').textContent=t(...oxygenNotes[index]);
   mission.querySelector('[data-oxygen-next]').hidden=false;
  }
  if(target.hasAttribute('data-oxygen-next'))setOxygenStep(mission,index+1);
 }
 const water=target.closest('.water-mission');
 if(!water)return;
 const steps=[...water.querySelectorAll('[data-water-step]')];
 const current=steps.findIndex(step=>step.getAttribute('aria-pressed')==='true');
 const index=target.hasAttribute('data-water-next')?(current+1)%steps.length:Number(target.dataset.waterStep);
 steps.forEach((step,i)=>step.setAttribute('aria-pressed',String(i===index)));
 water.querySelector('[data-water-note]').textContent=t(...waterPath[index].slice(3));
});
app.addEventListener('input',event=>{
 const control=event.target;
 if(control.hasAttribute('data-heart-layer')){
  const layer=Number(control.value), name=t(...heartLayers[layer]);
  control.setAttribute('aria-valuetext',name);
  app.querySelector('[data-layer-name]').textContent=name;
  const viewer=app.querySelector('#viewer');
  viewer.dataset.heartLayer=String(layer);
  viewer.atlasFallback?.refresh();
 }
 if(control.hasAttribute('data-breath-rate')){
  const rate=Number(control.value);
  const mission=control.closest('.breath-mission');
  mission.style.setProperty('--cycle',60/rate+'s');
  mission.querySelector('output').value=rate;
  mission.querySelector('[data-breath-note]').textContent=rate<12
   ?t('Баяу тыныстағанда дем алу циклдері сирейді.','При замедлении дыхания циклы становятся реже.','Slower breathing means fewer cycles per minute.')
   :t('Жиілік артқан сайын дем алу циклдері жиілейді.','При повышении частоты дыхательные циклы учащаются.','A higher rate means more breathing cycles per minute.');
 }
});

const reflexPath=[
 ['Тері рецепторы','Рецептор кожи','Skin receptor'],
 ['Сезгіш нейрон','Чувствительный нейрон','Sensory neuron'],
 ['Жұлын','Спинной мозг','Spinal cord'],
 ['Қозғалтқыш нейрон','Двигательный нейрон','Motor neuron'],
 ['Бұлшықет','Мышца','Muscle']
];
function reflexMission(){
 return `<div class="panel reflex-mission" data-progress="0">
 <img src="assets/atlas/1258.png" alt="">
 <div><p>${t('Ыстық затқа қол тиіп кеткенін елестетіңіз. Қолды тартып алу үшін сигнал қандай жолмен өтеді? Қадамдарды ретімен таңдаңыз.','Представьте, что рука коснулась горячего предмета. Как проходит сигнал, чтобы отдёрнуть руку? Выберите шаги по порядку.','Imagine touching something hot. Which route does the signal take as your hand pulls away? Select the steps in order.')}</p>
 <div class="reflex-options">${[2,4,1,0,3].map(i=>`<button class="chip" data-reflex-step="${i}">${t(...reflexPath[i])}</button>`).join('')}</div>
 <ol class="reflex-route"></ol><p class="status" data-reflex-status aria-live="polite">0 / 5</p>
 <button class="chip" data-reflex-reset>${t('Қайта бастау','Начать заново','Restart')}</button></div></div>`;
}
app.addEventListener('click',event=>{
 const button=event.target.closest('[data-reflex-step],[data-reflex-reset]');
 if(!button)return;
 const mission=button.closest('.reflex-mission');
 const route=mission.querySelector('.reflex-route');
 const status=mission.querySelector('[data-reflex-status]');
 if(button.hasAttribute('data-reflex-reset')){
  mission.dataset.progress='0';
  route.replaceChildren();
  mission.querySelectorAll('[data-reflex-step]').forEach(step=>step.disabled=false);
  status.textContent='0 / 5';
  mission.querySelector('[data-reflex-step]').focus();
  return;
 }
 const index=Number(mission.dataset.progress);
 if(Number(button.dataset.reflexStep)!==index){
  status.textContent=t('Сигнал бұл қадамға әлі жеткен жоқ. Басқа нұсқаны таңдаңыз.','Сигнал пока не дошёл до этого шага. Выберите другой вариант.','The signal has not reached this step yet. Try another option.');
  return;
 }
 button.disabled=true;
 const item=document.createElement('li');
 item.textContent=t(...reflexPath[index]);
 route.append(item);
 mission.dataset.progress=String(index+1);
 status.textContent=index+1===reflexPath.length
  ?t('5 / 5 · Бұлшықет жиырылып, қол тартылады.','5 / 5 · Мышца сокращается, рука отдёргивается.','5 / 5 · The muscle contracts and the hand pulls away.')
  :`${index+1} / ${reflexPath.length}`;
 (mission.querySelector('[data-reflex-step]:not(:disabled)')??mission.querySelector('[data-reflex-reset]')).focus();
});
